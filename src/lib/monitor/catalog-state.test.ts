import { describe, expect, it } from "vitest";

import {
  getCatalogAvailabilityStatus,
  getCatalogStockEventType,
} from "@/lib/monitor/catalog-state";

const availableCheck = {
  catalogUrl: "https://example.com/catalog",
  checkedAt: "2026-07-17T20:59:27.441Z",
  productCount: 2,
  availableCount: 1,
  soldOutCount: 1,
  anythingAvailable: true,
  products: [
    {
      id: "tenju",
      name: "Tenju",
      sourceUrl: "https://example.com/products/tenju",
      status: "sold_out",
    },
    {
      id: "kinrin",
      name: "Kinrin",
      sourceUrl: "https://example.com/products/kinrin",
      status: "available",
    },
  ],
} as const;

describe("getCatalogAvailabilityStatus", () => {
  it("maps a consistent aggregate check to a known state", () => {
    expect(getCatalogAvailabilityStatus(availableCheck)).toBe("available");
    expect(
      getCatalogAvailabilityStatus({
        ...availableCheck,
        availableCount: 0,
        soldOutCount: 2,
        anythingAvailable: false,
        products: availableCheck.products.map((product) => ({
          ...product,
          status: "sold_out" as const,
        })),
      }),
    ).toBe("sold_out");
  });

  it("rejects inconsistent aggregate counts before they reach Postgres", () => {
    expect(() =>
      getCatalogAvailabilityStatus({
        ...availableCheck,
        availableCount: 3,
      }),
    ).toThrow("product snapshots and aggregate counts are inconsistent");
  });

  it("rejects duplicate product identities before they reach Postgres", () => {
    expect(() =>
      getCatalogAvailabilityStatus({
        ...availableCheck,
        products: [availableCheck.products[0], availableCheck.products[0]],
      }),
    ).toThrow("product snapshots and aggregate counts are inconsistent");
  });
});

describe("getCatalogStockEventType", () => {
  it("uses the first successful result as a baseline", () => {
    expect(getCatalogStockEventType(null, "available")).toBeNull();
  });

  it("does not create an event while the known state is unchanged", () => {
    expect(getCatalogStockEventType("sold_out", "sold_out")).toBeNull();
  });

  it("creates events only when the known state changes", () => {
    expect(getCatalogStockEventType("sold_out", "available")).toBe(
      "restock",
    );
    expect(getCatalogStockEventType("available", "sold_out")).toBe(
      "sold_out",
    );
  });
});
