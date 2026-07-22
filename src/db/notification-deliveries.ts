import "server-only";

import { and, asc, eq, lt, lte, or, sql } from "drizzle-orm";

import { getDatabase, type MatchaMonDatabase } from "@/db/client";
import { notificationDeliveries } from "@/db/schema";
import {
  getPushoverConfiguration,
  PushoverDeliveryError,
  sendPushoverRestockNotification,
  type PushoverConfiguration,
} from "@/lib/notifications/pushover";

const DEFAULT_DELIVERY_LIMIT = 5;
const MAX_DELIVERY_ATTEMPTS = 5;
const RETRY_DELAY_MS = 15 * 60 * 1_000;
const STALE_CLAIM_MS = 10 * 60 * 1_000;

type ClaimedDelivery = NonNullable<
  Awaited<ReturnType<typeof claimNextPushoverDelivery>>
>;

export type PushoverDispatchSummary = Readonly<{
  status: "not_configured" | "idle" | "sent" | "failed";
  attempted: number;
  sent: number;
  failed: number;
}>;

type DispatchOptions = Readonly<{
  database?: MatchaMonDatabase;
  configuration?: PushoverConfiguration | null;
  deliveryLimit?: number;
  now?: () => Date;
  send?: typeof sendPushoverRestockNotification;
}>;

async function claimNextPushoverDelivery(
  database: MatchaMonDatabase,
  now: Date,
) {
  const staleBefore = new Date(now.getTime() - STALE_CLAIM_MS);

  return database.transaction(async (transaction) => {
    const [delivery] = await transaction
      .select()
      .from(notificationDeliveries)
      .where(
        and(
          eq(notificationDeliveries.channel, "pushover"),
          lt(notificationDeliveries.attemptCount, MAX_DELIVERY_ATTEMPTS),
          or(
            eq(notificationDeliveries.status, "pending"),
            and(
              eq(notificationDeliveries.status, "failed"),
              lte(notificationDeliveries.nextAttemptAt, now),
            ),
            and(
              eq(notificationDeliveries.status, "processing"),
              lte(notificationDeliveries.lastAttemptedAt, staleBefore),
            ),
          ),
        ),
      )
      .orderBy(asc(notificationDeliveries.createdAt))
      .limit(1)
      .for("update", { skipLocked: true });

    if (!delivery) {
      return null;
    }

    const [claimed] = await transaction
      .update(notificationDeliveries)
      .set({
        status: "processing",
        attemptCount: sql`${notificationDeliveries.attemptCount} + 1`,
        lastAttemptedAt: now,
        nextAttemptAt: null,
        lastErrorCode: null,
        lastErrorMessage: null,
        updatedAt: now,
      })
      .where(eq(notificationDeliveries.id, delivery.id))
      .returning();

    if (!claimed?.payload) {
      throw new Error("The claimed notification delivery has no payload.");
    }

    return { ...claimed, payload: claimed.payload };
  });
}

async function markDeliverySent(
  database: MatchaMonDatabase,
  delivery: ClaimedDelivery,
  providerRequestId: string,
  sentAt: Date,
) {
  const [saved] = await database
    .update(notificationDeliveries)
    .set({
      status: "sent",
      sentAt,
      providerRequestId,
      nextAttemptAt: null,
      lastErrorCode: null,
      lastErrorMessage: null,
      updatedAt: sentAt,
    })
    .where(
      and(
        eq(notificationDeliveries.id, delivery.id),
        eq(notificationDeliveries.status, "processing"),
      ),
    )
    .returning({ id: notificationDeliveries.id });

  if (!saved) {
    throw new Error("The successful notification delivery was not saved.");
  }
}

async function markDeliveryFailed(
  database: MatchaMonDatabase,
  delivery: ClaimedDelivery,
  error: unknown,
  failedAt: Date,
) {
  const deliveryError =
    error instanceof PushoverDeliveryError
      ? error
      : new PushoverDeliveryError(
          "The notification failed unexpectedly.",
          {
            code: "request_failed",
            retryable: true,
            cause: error,
          },
        );
  const retryable =
    deliveryError.retryable && delivery.attemptCount < MAX_DELIVERY_ATTEMPTS;

  const [saved] = await database
    .update(notificationDeliveries)
    .set({
      status: "failed",
      nextAttemptAt: retryable
        ? new Date(failedAt.getTime() + RETRY_DELAY_MS)
        : null,
      lastErrorCode: deliveryError.code,
      lastErrorMessage: deliveryError.message.slice(0, 500),
      updatedAt: failedAt,
    })
    .where(
      and(
        eq(notificationDeliveries.id, delivery.id),
        eq(notificationDeliveries.status, "processing"),
      ),
    )
    .returning({ id: notificationDeliveries.id });

  if (!saved) {
    throw new Error("The failed notification delivery was not saved.");
  }
}

export async function dispatchPendingPushoverNotifications(
  options: DispatchOptions = {},
): Promise<PushoverDispatchSummary> {
  const configuration =
    options.configuration === undefined
      ? getPushoverConfiguration()
      : options.configuration;

  if (!configuration) {
    return {
      status: "not_configured",
      attempted: 0,
      sent: 0,
      failed: 0,
    };
  }

  const database = options.database ?? getDatabase();
  const deliveryLimit = options.deliveryLimit ?? DEFAULT_DELIVERY_LIMIT;
  const now = options.now ?? (() => new Date());
  const send = options.send ?? sendPushoverRestockNotification;
  let attempted = 0;
  let sent = 0;
  let failed = 0;

  while (attempted < deliveryLimit) {
    const delivery = await claimNextPushoverDelivery(database, now());

    if (!delivery) {
      break;
    }

    attempted += 1;

    try {
      const result = await send(delivery.payload, configuration);

      await markDeliverySent(
        database,
        delivery,
        result.providerRequestId,
        now(),
      );
      sent += 1;
    } catch (error) {
      await markDeliveryFailed(database, delivery, error, now());
      failed += 1;
    }
  }

  return {
    status: failed > 0 ? "failed" : sent > 0 ? "sent" : "idle",
    attempted,
    sent,
    failed,
  };
}
