import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  persistCatalogCheckFailure,
  persistCatalogCheckSuccess,
} from "@/db/catalog-monitor";
import type { MatchaMonDatabase } from "@/db/client";
import {
  catalogCheckRuns,
  catalogProductStates,
  catalogState,
  notificationDeliveries,
  stockEventProducts,
  stockEvents,
} from "@/db/schema";
import type { PreviousCatalogProductState } from "@/lib/monitor/product-state";

const checkedAt = new Date("2026-07-21T18:30:00.000Z");
const successfulCheck = {
  catalogUrl: "https://example.com/catalog",
  checkedAt: checkedAt.toISOString(),
  productCount: 2,
  availableCount: 1,
  soldOutCount: 1,
  anythingAvailable: true,
  products: [
    {
      id: "tenju",
      name: "Tenju",
      sourceUrl: "https://example.com/products/tenju",
      status: "sold_out" as const,
    },
    {
      id: "kinrin",
      name: "Kinrin",
      sourceUrl: "https://example.com/products/kinrin",
      status: "available" as const,
    },
  ],
} as const;

type DatabaseDoubleOptions = Readonly<{
  previousCatalogStatus?: "available" | "sold_out" | null;
  previousProductStates?: readonly PreviousCatalogProductState[];
}>;

function createDatabaseDouble(options: DatabaseDoubleOptions = {}) {
  const previousCatalogStatus = options.previousCatalogStatus ?? null;
  const previousProductStates = options.previousProductStates ?? [];
  const checkRunValues = vi.fn(() => ({
    returning: vi.fn(async () => [{ id: "check-run-id" }]),
  }));
  const productUpsert = vi.fn(async () => undefined);
  const productValues = vi.fn(() => ({
    onConflictDoUpdate: productUpsert,
  }));
  const stateUpsert = vi.fn(async () => undefined);
  const stateValues = vi.fn(() => ({
    onConflictDoUpdate: stateUpsert,
  }));
  const eventReturning = vi.fn(async () => [{ id: "stock-event-id" }]);
  const eventValues = vi.fn(() => ({ returning: eventReturning }));
  const eventProductValues = vi.fn(async () => undefined);
  const notificationReturning = vi.fn(async () => [
    { id: "notification-delivery-id" },
  ]);
  const notificationValues = vi.fn(() => ({
    returning: notificationReturning,
  }));
  const insert = vi.fn((table) => {
    if (table === catalogCheckRuns) {
      return { values: checkRunValues };
    }

    if (table === catalogProductStates) {
      return { values: productValues };
    }

    if (table === catalogState) {
      return { values: stateValues };
    }

    if (table === stockEvents) {
      return { values: eventValues };
    }

    if (table === stockEventProducts) {
      return { values: eventProductValues };
    }

    if (table === notificationDeliveries) {
      return { values: notificationValues };
    }

    throw new Error("Unexpected table in database double.");
  });
  const transactionClient = {
    execute: vi.fn(async () => undefined),
    select: vi.fn(() => ({
      from: vi.fn((table) => {
        if (table === catalogState) {
          return {
            where: vi.fn(() => ({
              limit: vi.fn(async () =>
                previousCatalogStatus
                  ? [{ lastKnownStatus: previousCatalogStatus }]
                  : [],
              ),
            })),
          };
        }

        if (table === catalogProductStates) {
          return {
            where: vi.fn(async () => previousProductStates),
          };
        }

        throw new Error("Unexpected selected table in database double.");
      }),
    })),
    insert,
  };
  const transaction = vi.fn(
    async (callback: (client: typeof transactionClient) => unknown) =>
      callback(transactionClient),
  );

  return {
    database: { transaction } as unknown as MatchaMonDatabase,
    eventProductValues,
    eventValues,
    insert,
    notificationValues,
    productUpsert,
    productValues,
  };
}

describe("catalog product snapshot persistence", () => {
  it("uses the first successful product set as a baseline", async () => {
    const database = createDatabaseDouble();

    await expect(
      persistCatalogCheckSuccess(successfulCheck, database.database),
    ).resolves.toEqual({
      checkRunId: "check-run-id",
      eventId: null,
      eventType: null,
      restockedProducts: [],
      notificationDelivery: null,
    });

    expect(database.productValues).toHaveBeenCalledWith([
      {
        productId: "tenju",
        name: "Tenju",
        sourceUrl: "https://example.com/products/tenju",
        latestStatus: "sold_out",
        latestCheckRunId: "check-run-id",
        firstSeenAt: checkedAt,
        lastSeenAt: checkedAt,
        statusChangedAt: checkedAt,
      },
      {
        productId: "kinrin",
        name: "Kinrin",
        sourceUrl: "https://example.com/products/kinrin",
        latestStatus: "available",
        latestCheckRunId: "check-run-id",
        firstSeenAt: checkedAt,
        lastSeenAt: checkedAt,
        statusChangedAt: checkedAt,
      },
    ]);
    expect(database.productUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        target: catalogProductStates.productId,
        set: expect.objectContaining({
          name: expect.anything(),
          sourceUrl: expect.anything(),
          latestStatus: expect.anything(),
          latestCheckRunId: expect.anything(),
          lastSeenAt: expect.anything(),
          statusChangedAt: expect.anything(),
        }),
      }),
    );
    expect(database.eventValues).not.toHaveBeenCalled();
  });

  it("groups product-level restocks into one event", async () => {
    const database = createDatabaseDouble({
      previousCatalogStatus: "available",
      previousProductStates: [
        { productId: "tenju", latestStatus: "sold_out" },
        { productId: "kinrin", latestStatus: "available" },
      ],
    });
    const restockedCheck = {
      ...successfulCheck,
      availableCount: 2,
      soldOutCount: 0,
      products: successfulCheck.products.map((product) => ({
        ...product,
        status: "available" as const,
      })),
    };

    await expect(
      persistCatalogCheckSuccess(restockedCheck, database.database),
    ).resolves.toEqual({
      checkRunId: "check-run-id",
      eventId: "stock-event-id",
      eventType: "restock",
      restockedProducts: [
        {
          id: "tenju",
          name: "Tenju",
          sourceUrl: "https://example.com/products/tenju",
        },
      ],
      notificationDelivery: {
        id: "notification-delivery-id",
        status: "pending",
      },
    });

    expect(database.eventValues).toHaveBeenCalledWith({
      checkRunId: "check-run-id",
      eventType: "restock",
      detectedAt: checkedAt,
    });
    expect(database.eventProductValues).toHaveBeenCalledWith([
      {
        stockEventId: "stock-event-id",
        productId: "tenju",
        productName: "Tenju",
        sourceUrl: "https://example.com/products/tenju",
      },
    ]);
    expect(database.notificationValues).toHaveBeenCalledWith({
      stockEventId: "stock-event-id",
      channel: "pushover",
      status: "pending",
      payload: {
        catalogUrl: "https://example.com/catalog",
        products: [
          {
            id: "tenju",
            name: "Tenju",
            sourceUrl: "https://example.com/products/tenju",
          },
        ],
      },
      createdAt: checkedAt,
      updatedAt: checkedAt,
    });
  });

  it("does not create an event while product states remain unchanged", async () => {
    const database = createDatabaseDouble({
      previousCatalogStatus: "available",
      previousProductStates: successfulCheck.products.map((product) => ({
        productId: product.id,
        latestStatus: product.status,
      })),
    });

    await expect(
      persistCatalogCheckSuccess(successfulCheck, database.database),
    ).resolves.toMatchObject({ eventId: null, eventType: null });

    expect(database.eventValues).not.toHaveBeenCalled();
    expect(database.eventProductValues).not.toHaveBeenCalled();
    expect(database.notificationValues).not.toHaveBeenCalled();
  });

  it("records an excluded-only restock as a skipped notification", async () => {
    const database = createDatabaseDouble({
      previousCatalogStatus: "sold_out",
      previousProductStates: [
        { productId: "1111020c1", latestStatus: "sold_out" },
      ],
    });
    const excludedRestockCheck = {
      ...successfulCheck,
      productCount: 1,
      availableCount: 1,
      soldOutCount: 0,
      products: [
        {
          id: "1111020c1",
          name: "Tenju",
          sourceUrl: "https://example.com/products/1111020c1",
          status: "available" as const,
        },
      ],
    };

    await expect(
      persistCatalogCheckSuccess(excludedRestockCheck, database.database),
    ).resolves.toMatchObject({
      eventType: "restock",
      notificationDelivery: {
        id: "notification-delivery-id",
        status: "skipped",
      },
    });

    expect(database.notificationValues).toHaveBeenCalledWith({
      stockEventId: "stock-event-id",
      channel: "pushover",
      status: "skipped",
      skipReason: "all_restocked_products_excluded",
      createdAt: checkedAt,
      updatedAt: checkedAt,
    });
  });

  it("does not touch trusted product snapshots after a failed check", async () => {
    const database = createDatabaseDouble();

    await expect(
      persistCatalogCheckFailure(
        {
          checkedAt,
          errorCode: "browser_service_unavailable",
          errorMessage: "Browser unavailable.",
        },
        database.database,
      ),
    ).resolves.toEqual({ checkRunId: "check-run-id" });

    expect(database.insert).not.toHaveBeenCalledWith(catalogProductStates);
    expect(database.productValues).not.toHaveBeenCalled();
  });
});
