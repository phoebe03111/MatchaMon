import { readFile } from "node:fs/promises";

import { describe, expect, it, vi } from "vitest";

import { checkMarukyuKoyamaenCatalogWithBrowserless } from "@/lib/catalog/browserless-marukyu-koyamaen-catalog";
import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";

const catalogFixtureUrl = new URL(
  "./__fixtures__/marukyu-koyamaen-catalog.html",
  import.meta.url,
);

function createBrowserlessSession(html: string) {
  const page = {
    goto: vi.fn(async () => undefined),
    locator: vi.fn(() => ({
      first: () => ({
        waitFor: vi.fn(async () => undefined),
      }),
    })),
    content: vi.fn(async () => html),
  };
  const close = vi.fn(async () => undefined);
  const connectOverCDP = vi.fn(
    async (endpoint: string, options: Readonly<{ timeout: number }>) => {
      void endpoint;
      void options;

      return {
        contexts: () => [
          {
            pages: () => [page],
            newPage: vi.fn(async () => page),
          },
        ],
        close,
      };
    },
  );

  return { close, connectOverCDP, page };
}

describe("checkMarukyuKoyamaenCatalogWithBrowserless", () => {
  it("checks the catalog through the Browserless stealth endpoint", async () => {
    const html = await readFile(catalogFixtureUrl, "utf8");
    const session = createBrowserlessSession(html);

    await expect(
      checkMarukyuKoyamaenCatalogWithBrowserless({
        apiToken: "test token",
        connectOverCDP: session.connectOverCDP,
        now: () => new Date("2026-07-17T20:20:15.905Z"),
      }),
    ).resolves.toEqual({
      catalogUrl: MARUKYU_KOYAMAEN_CATALOG_URL,
      checkedAt: "2026-07-17T20:20:15.905Z",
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

    const [endpoint, connectionOptions] =
      session.connectOverCDP.mock.calls[0];
    const endpointUrl = new URL(endpoint);

    expect(endpointUrl.pathname).toBe("/stealth");
    expect(endpointUrl.searchParams.get("token")).toBe("test token");
    expect(endpointUrl.searchParams.get("timeout")).toBe("55000");
    expect(connectionOptions).toEqual({ timeout: 10_000 });
    expect(session.page.goto).toHaveBeenCalledWith(
      MARUKYU_KOYAMAEN_CATALOG_URL,
      { timeout: 25_000, waitUntil: "domcontentloaded" },
    );
    expect(session.close).toHaveBeenCalledOnce();
  });

  it("closes the remote browser when catalog parsing fails", async () => {
    const session = createBrowserlessSession(
      "<html><title>Just a moment...</title><body></body></html>",
    );

    await expect(
      checkMarukyuKoyamaenCatalogWithBrowserless({
        apiToken: "test-token",
        connectOverCDP: session.connectOverCDP,
      }),
    ).rejects.toMatchObject({ code: "cloudflare_challenge" });
    expect(session.close).toHaveBeenCalledOnce();
  });

  it("does not expose the API token when the connection fails", async () => {
    const connectOverCDP = vi.fn(async () => {
      throw new Error("Connection failed.");
    });

    await expect(
      checkMarukyuKoyamaenCatalogWithBrowserless({
        apiToken: "secret-browserless-token",
        connectOverCDP,
      }),
    ).rejects.toMatchObject({
      code: "browser_service_unavailable",
      message: "The Browserless catalog session could not be started.",
    });
  });
});
