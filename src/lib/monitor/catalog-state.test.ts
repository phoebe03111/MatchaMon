import { describe, expect, it } from "vitest";

import {
  getCatalogAvailabilityStatus,
  getCatalogStockEventType,
} from "@/lib/monitor/catalog-state";

const availableCheck = {
  catalogUrl: "https://example.com/catalog",
  checkedAt: "2026-07-17T20:59:27.441Z",
  productCount: 11,
  availableCount: 2,
  soldOutCount: 9,
  anythingAvailable: true,
} as const;

describe("getCatalogAvailabilityStatus", () => {
  it("maps a consistent aggregate check to a known state", () => {
    expect(getCatalogAvailabilityStatus(availableCheck)).toBe("available");
    expect(
      getCatalogAvailabilityStatus({
        ...availableCheck,
        availableCount: 0,
        soldOutCount: 11,
        anythingAvailable: false,
      }),
    ).toBe("sold_out");
  });

  it("rejects inconsistent aggregate counts before they reach Postgres", () => {
    expect(() =>
      getCatalogAvailabilityStatus({
        ...availableCheck,
        availableCount: 3,
      }),
    ).toThrow("aggregate catalog counts are inconsistent");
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
