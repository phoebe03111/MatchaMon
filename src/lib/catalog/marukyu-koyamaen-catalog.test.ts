import { readFile } from "node:fs/promises";

import { describe, expect, it, vi } from "vitest";

import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";
import {
  checkMarukyuKoyamaenCatalog,
  parseMarukyuKoyamaenCatalog,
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
        status: "in_stock",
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

describe("checkMarukyuKoyamaenCatalog", () => {
  it("fetches the catalog once and returns only the aggregate availability signal", async () => {
    const html = await readFile(catalogFixtureUrl, "utf8");
    const fetcher = vi.fn(async () =>
      Promise.resolve(
        new Response(html, {
          headers: { "content-type": "text/html; charset=UTF-8" },
        }),
      ),
    );

    await expect(
      checkMarukyuKoyamaenCatalog({
        fetcher: fetcher as typeof fetch,
        now: () => new Date("2026-07-16T18:00:00.000Z"),
      }),
    ).resolves.toEqual({
      catalogUrl: MARUKYU_KOYAMAEN_CATALOG_URL,
      checkedAt: "2026-07-16T18:00:00.000Z",
      productCount: 2,
      availableCount: 1,
      soldOutCount: 1,
      anythingAvailable: true,
    });
    expect(fetcher).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledWith(
      MARUKYU_KOYAMAEN_CATALOG_URL,
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("surfaces an HTTP failure without retrying", async () => {
    const fetcher = vi.fn(async () =>
      Promise.resolve(new Response("Forbidden", { status: 403 })),
    );

    await expect(
      checkMarukyuKoyamaenCatalog({ fetcher: fetcher as typeof fetch }),
    ).rejects.toThrow("HTTP 403");
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("identifies a Cloudflare challenge response", async () => {
    const fetcher = vi.fn(async () =>
      Promise.resolve(
        new Response("Just a moment...", {
          status: 403,
          headers: {
            "cf-mitigated": "challenge",
            "content-type": "text/html; charset=UTF-8",
          },
        }),
      ),
    );

    await expect(
      checkMarukyuKoyamaenCatalog({ fetcher: fetcher as typeof fetch }),
    ).rejects.toThrow("Cloudflare security verification challenge");
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
