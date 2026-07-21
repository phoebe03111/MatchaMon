import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";
import {
  parseMarukyuKoyamaenCatalog,
  summarizeMarukyuKoyamaenCatalog,
} from "@/lib/catalog/marukyu-koyamaen-catalog";

const catalogFixtureUrl = new URL(
  "./__fixtures__/marukyu-koyamaen-catalog.html",
  import.meta.url,
);
const securityFixtureUrl = new URL(
  "./__fixtures__/security-verification.html",
  import.meta.url,
);

describe("parseMarukyuKoyamaenCatalog", () => {
  it("reads the WooCommerce stock class from each product card", async () => {
    const html = await readFile(catalogFixtureUrl, "utf8");

    expect(parseMarukyuKoyamaenCatalog(html)).toEqual([
      {
        id: "1111020c1",
        name: "Tenju",
        sourceUrl:
          "https://www.marukyu-koyamaen.co.jp/english/shop/products/1111020c1",
        status: "sold_out",
      },
      {
        id: "1151020c1",
        name: "Kinrin",
        sourceUrl:
          "https://www.marukyu-koyamaen.co.jp/english/shop/products/1151020c1",
        status: "available",
      },
    ]);
  });

  it("fails safely when a product card has no stock marker", async () => {
    const html = await readFile(catalogFixtureUrl, "utf8");
    const htmlWithoutStockMarker = html.replace(
      "product-type-variable status-publish instock",
      "product-type-variable status-publish",
    );

    expect(() => parseMarukyuKoyamaenCatalog(htmlWithoutStockMarker)).toThrow(
      "Could not read the stock status",
    );
  });

  it("rejects a security verification page instead of reporting false availability", async () => {
    const html = await readFile(securityFixtureUrl, "utf8");

    expect(() => parseMarukyuKoyamaenCatalog(html)).toThrow(
      "security verification page",
    );
  });
});

describe("summarizeMarukyuKoyamaenCatalog", () => {
  it("creates the aggregate result shared by HTTP and browser transports", async () => {
    const html = await readFile(catalogFixtureUrl, "utf8");

    expect(
      summarizeMarukyuKoyamaenCatalog(html, {
        now: () => new Date("2026-07-16T18:00:00.000Z"),
      }),
    ).toEqual({
      catalogUrl: MARUKYU_KOYAMAEN_CATALOG_URL,
      checkedAt: "2026-07-16T18:00:00.000Z",
      productCount: 2,
      availableCount: 1,
      soldOutCount: 1,
      anythingAvailable: true,
      products: [
        {
          id: "1111020c1",
          name: "Tenju",
          sourceUrl:
            "https://www.marukyu-koyamaen.co.jp/english/shop/products/1111020c1",
          status: "sold_out",
        },
        {
          id: "1151020c1",
          name: "Kinrin",
          sourceUrl:
            "https://www.marukyu-koyamaen.co.jp/english/shop/products/1151020c1",
          status: "available",
        },
      ],
    });
  });
});
