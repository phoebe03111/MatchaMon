import { describe, expect, it } from "vitest";

import { getRestockedCatalogProducts } from "@/lib/monitor/product-state";

const currentProducts = [
  {
    id: "tenju",
    name: "Tenju",
    sourceUrl: "https://example.com/products/tenju",
    status: "available" as const,
  },
  {
    id: "kinrin",
    name: "Kinrin",
    sourceUrl: "https://example.com/products/kinrin",
    status: "available" as const,
  },
  {
    id: "unkaku",
    name: "Unkaku",
    sourceUrl: "https://example.com/products/unkaku",
    status: "sold_out" as const,
  },
] as const;

describe("getRestockedCatalogProducts", () => {
  it("uses a first-seen product set as a baseline", () => {
    expect(getRestockedCatalogProducts([], currentProducts)).toEqual([]);
  });

  it("returns only products that changed from sold out to available", () => {
    expect(
      getRestockedCatalogProducts(
        [
          { productId: "tenju", latestStatus: "sold_out" },
          { productId: "kinrin", latestStatus: "available" },
          { productId: "unkaku", latestStatus: "sold_out" },
        ],
        currentProducts,
      ),
    ).toEqual([
      {
        id: "tenju",
        name: "Tenju",
        sourceUrl: "https://example.com/products/tenju",
      },
    ]);
  });

  it("does not treat newly discovered available products as restocks", () => {
    expect(
      getRestockedCatalogProducts(
        [{ productId: "unkaku", latestStatus: "sold_out" }],
        currentProducts,
      ),
    ).toEqual([]);
  });
});
