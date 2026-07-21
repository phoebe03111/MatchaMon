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
  stockEvents,
} from "@/db/schema";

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

function createDatabaseDouble() {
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
  const eventValues = vi.fn(async () => undefined);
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

    throw new Error("Unexpected table in database double.");
  });
  const transactionClient = {
    execute: vi.fn(async () => undefined),
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(async () => []),
        })),
      })),
    })),
    insert,
  };
  const transaction = vi.fn(
    async (callback: (client: typeof transactionClient) => unknown) =>
      callback(transactionClient),
  );

  return {
    database: { transaction } as unknown as MatchaMonDatabase,
    insert,
    productUpsert,
    productValues,
  };
}

describe("catalog product snapshot persistence", () => {
  it("uses the first successful product set as an upserted baseline", async () => {
    const database = createDatabaseDouble();

    await expect(
      persistCatalogCheckSuccess(successfulCheck, database.database),
    ).resolves.toEqual({ checkRunId: "check-run-id", eventType: null });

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
