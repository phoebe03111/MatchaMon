import "server-only";

import { eq, inArray, sql } from "drizzle-orm";

import { getDatabase, type MatchaMonDatabase } from "@/db/client";
import {
  catalogCheckRuns,
  catalogProductStates,
  catalogState,
  notificationDeliveries,
  stockEventProducts,
  stockEvents,
} from "@/db/schema";
import type { MarukyuKoyamaenCatalogCheck } from "@/lib/catalog/marukyu-koyamaen-catalog";
import {
  getCatalogAvailabilityStatus,
  getCatalogStockEventType,
  type CatalogStockEventType,
} from "@/lib/monitor/catalog-state";
import {
  getRestockedCatalogProducts,
  type RestockedCatalogProduct,
} from "@/lib/monitor/product-state";
import { prepareRestockNotification } from "@/lib/notifications/restock-notification";

const CATALOG_STATE_ADVISORY_LOCK_KEY = 77_642_001;

export type CatalogCheckFailure = Readonly<{
  checkedAt: Date;
  errorCode: string;
  errorMessage?: string;
}>;

export type PersistedCatalogCheck = Readonly<{
  checkRunId: string;
  eventId: string | null;
  eventType: CatalogStockEventType | null;
  restockedProducts: readonly RestockedCatalogProduct[];
  notificationDelivery: Readonly<{
    id: string;
    status: "pending" | "skipped";
  }> | null;
}>;

function assertValidDate(value: Date) {
  if (Number.isNaN(value.getTime())) {
    throw new TypeError("A valid catalog check timestamp is required.");
  }

  return value;
}

function assertErrorCode(value: string) {
  const errorCode = value.trim();

  if (!errorCode) {
    throw new TypeError("A catalog check failure requires an error code.");
  }

  return errorCode;
}

async function lockCatalogState(
  transaction: Parameters<
    Parameters<MatchaMonDatabase["transaction"]>[0]
  >[0],
) {
  await transaction.execute(
    sql`select pg_advisory_xact_lock(${CATALOG_STATE_ADVISORY_LOCK_KEY}::bigint)`,
  );
}

export async function persistCatalogCheckSuccess(
  check: MarukyuKoyamaenCatalogCheck,
  database = getDatabase(),
): Promise<PersistedCatalogCheck> {
  const status = getCatalogAvailabilityStatus(check);
  const checkedAt = assertValidDate(new Date(check.checkedAt));

  return database.transaction(async (transaction) => {
    await lockCatalogState(transaction);

    const [previousState] = await transaction
      .select({ lastKnownStatus: catalogState.lastKnownStatus })
      .from(catalogState)
      .where(eq(catalogState.id, 1))
      .limit(1);
    const previousProductStates = await transaction
      .select({
        productId: catalogProductStates.productId,
        latestStatus: catalogProductStates.latestStatus,
      })
      .from(catalogProductStates)
      .where(
        inArray(
          catalogProductStates.productId,
          check.products.map((product) => product.id),
        ),
      );
    const restockedProducts = getRestockedCatalogProducts(
      previousProductStates,
      check.products,
    );
    const [checkRun] = await transaction
      .insert(catalogCheckRuns)
      .values({
        checkedAt,
        status,
        productCount: check.productCount,
        availableCount: check.availableCount,
        soldOutCount: check.soldOutCount,
      })
      .returning({ id: catalogCheckRuns.id });

    if (!checkRun) {
      throw new Error("The successful catalog check was not persisted.");
    }

    await transaction
      .insert(catalogProductStates)
      .values(
        check.products.map((product) => ({
          productId: product.id,
          name: product.name,
          sourceUrl: product.sourceUrl,
          latestStatus: product.status,
          latestCheckRunId: checkRun.id,
          firstSeenAt: checkedAt,
          lastSeenAt: checkedAt,
          statusChangedAt: checkedAt,
        })),
      )
      .onConflictDoUpdate({
        target: catalogProductStates.productId,
        set: {
          name: sql`excluded.name`,
          sourceUrl: sql`excluded.source_url`,
          latestStatus: sql`excluded.latest_status`,
          latestCheckRunId: sql`excluded.latest_check_run_id`,
          lastSeenAt: sql`excluded.last_seen_at`,
          statusChangedAt: sql`
            case
              when ${catalogProductStates.latestStatus} is distinct from excluded.latest_status
                then excluded.last_seen_at
              else ${catalogProductStates.statusChangedAt}
            end
          `,
        },
      });

    const aggregateEventType = getCatalogStockEventType(
      previousState?.lastKnownStatus ?? null,
      status,
    );
    const eventType =
      restockedProducts.length > 0
        ? "restock"
        : aggregateEventType === "sold_out"
          ? "sold_out"
          : null;
    let eventId: string | null = null;
    let notificationDelivery: PersistedCatalogCheck["notificationDelivery"] =
      null;

    if (eventType) {
      const [event] = await transaction
        .insert(stockEvents)
        .values({
          checkRunId: checkRun.id,
          eventType,
          detectedAt: checkedAt,
        })
        .returning({ id: stockEvents.id });

      if (!event) {
        throw new Error("The catalog stock event was not persisted.");
      }

      eventId = event.id;

      if (eventType === "restock") {
        await transaction.insert(stockEventProducts).values(
          restockedProducts.map((product) => ({
            stockEventId: event.id,
            productId: product.id,
            productName: product.name,
            sourceUrl: product.sourceUrl,
          })),
        );

        const notification = prepareRestockNotification(
          restockedProducts,
          check.catalogUrl,
        );
        const [delivery] = await transaction
          .insert(notificationDeliveries)
          .values(
            notification.status === "pending"
              ? {
                  stockEventId: event.id,
                  channel: "pushover",
                  status: "pending",
                  payload: notification.payload,
                  createdAt: checkedAt,
                  updatedAt: checkedAt,
                }
              : {
                  stockEventId: event.id,
                  channel: "pushover",
                  status: "skipped",
                  skipReason: notification.reason,
                  createdAt: checkedAt,
                  updatedAt: checkedAt,
                },
          )
          .returning({
            id: notificationDeliveries.id,
          });

        if (!delivery) {
          throw new Error("The restock notification was not queued.");
        }

        notificationDelivery = {
          id: delivery.id,
          status: notification.status,
        };
      }
    }

    await transaction
      .insert(catalogState)
      .values({
        id: 1,
        latestObservation: status,
        lastKnownStatus: status,
        latestCheckRunId: checkRun.id,
        lastCheckedAt: checkedAt,
        lastSuccessfulCheckAt: checkedAt,
        updatedAt: checkedAt,
      })
      .onConflictDoUpdate({
        target: catalogState.id,
        set: {
          latestObservation: status,
          lastKnownStatus: status,
          latestCheckRunId: checkRun.id,
          lastCheckedAt: checkedAt,
          lastSuccessfulCheckAt: checkedAt,
          updatedAt: checkedAt,
        },
      });

    return {
      checkRunId: checkRun.id,
      eventId,
      eventType,
      restockedProducts,
      notificationDelivery,
    };
  });
}

export async function persistCatalogCheckFailure(
  failure: CatalogCheckFailure,
  database = getDatabase(),
) {
  const checkedAt = assertValidDate(failure.checkedAt);
  const errorCode = assertErrorCode(failure.errorCode);

  return database.transaction(async (transaction) => {
    await lockCatalogState(transaction);

    const [checkRun] = await transaction
      .insert(catalogCheckRuns)
      .values({
        checkedAt,
        status: "unknown",
        errorCode,
        errorMessage: failure.errorMessage,
      })
      .returning({ id: catalogCheckRuns.id });

    if (!checkRun) {
      throw new Error("The failed catalog check was not persisted.");
    }

    await transaction
      .insert(catalogState)
      .values({
        id: 1,
        latestObservation: "unknown",
        latestCheckRunId: checkRun.id,
        lastCheckedAt: checkedAt,
        updatedAt: checkedAt,
      })
      .onConflictDoUpdate({
        target: catalogState.id,
        set: {
          latestObservation: "unknown",
          latestCheckRunId: checkRun.id,
          lastCheckedAt: checkedAt,
          updatedAt: checkedAt,
        },
      });

    return { checkRunId: checkRun.id };
  });
}
