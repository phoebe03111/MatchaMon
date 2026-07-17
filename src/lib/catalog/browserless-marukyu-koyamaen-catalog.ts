import { chromium } from "playwright-core";

import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";
import {
  type MarukyuKoyamaenCatalogCheck,
  MarukyuKoyamaenCatalogError,
  summarizeMarukyuKoyamaenCatalog,
} from "@/lib/catalog/marukyu-koyamaen-catalog";

const BROWSERLESS_ENDPOINT = "wss://production-sfo.browserless.io/stealth";
const BROWSERLESS_SESSION_TIMEOUT_MS = 55_000;
const CONNECTION_TIMEOUT_MS = 10_000;
const NAVIGATION_TIMEOUT_MS = 25_000;
const CATALOG_WAIT_TIMEOUT_MS = 20_000;
const PRODUCT_LINK_SELECTOR =
  'li.product a[href*="/english/shop/products/"]';

type CatalogPage = Readonly<{
  goto: (
    url: string,
    options: Readonly<{ timeout: number; waitUntil: "domcontentloaded" }>,
  ) => Promise<unknown>;
  locator: (selector: string) => Readonly<{
    first: () => Readonly<{
      waitFor: (options: Readonly<{
        state: "attached";
        timeout: number;
      }>) => Promise<unknown>;
    }>;
  }>;
  content: () => Promise<string>;
}>;

type BrowserlessContext = Readonly<{
  pages: () => CatalogPage[];
  newPage: () => Promise<CatalogPage>;
}>;

type BrowserlessBrowser = Readonly<{
  contexts: () => BrowserlessContext[];
  close: () => Promise<void>;
}>;

type BrowserlessConnector = (
  endpoint: string,
  options: Readonly<{ timeout: number }>,
) => Promise<BrowserlessBrowser>;

export type BrowserlessMarukyuKoyamaenCheckerOptions = Readonly<{
  apiToken: string;
  catalogUrl?: string;
  now?: () => Date;
  connectOverCDP?: BrowserlessConnector;
}>;

function createBrowserlessEndpoint(apiToken: string) {
  const token = apiToken.trim();

  if (!token) {
    throw new MarukyuKoyamaenCatalogError(
      "The Browserless API token is not configured.",
      { code: "browser_service_unavailable" },
    );
  }

  const endpoint = new URL(BROWSERLESS_ENDPOINT);
  endpoint.searchParams.set("token", token);
  endpoint.searchParams.set(
    "timeout",
    String(BROWSERLESS_SESSION_TIMEOUT_MS),
  );

  return endpoint.toString();
}

const defaultConnector: BrowserlessConnector = (endpoint, options) =>
  chromium.connectOverCDP(endpoint, options);

export async function checkMarukyuKoyamaenCatalogWithBrowserless(
  options: BrowserlessMarukyuKoyamaenCheckerOptions,
): Promise<MarukyuKoyamaenCatalogCheck> {
  const catalogUrl = options.catalogUrl ?? MARUKYU_KOYAMAEN_CATALOG_URL;
  const connectOverCDP = options.connectOverCDP ?? defaultConnector;
  let browser: BrowserlessBrowser;

  try {
    browser = await connectOverCDP(
      createBrowserlessEndpoint(options.apiToken),
      { timeout: CONNECTION_TIMEOUT_MS },
    );
  } catch (error) {
    if (error instanceof MarukyuKoyamaenCatalogError) {
      throw error;
    }

    throw new MarukyuKoyamaenCatalogError(
      "The Browserless catalog session could not be started.",
      { code: "browser_service_unavailable", cause: error },
    );
  }

  try {
    const context = browser.contexts()[0];

    if (!context) {
      throw new MarukyuKoyamaenCatalogError(
        "Browserless did not provide its default browser context.",
        { code: "browser_service_unavailable" },
      );
    }

    const page = context.pages()[0] ?? (await context.newPage());

    await page.goto(catalogUrl, {
      timeout: NAVIGATION_TIMEOUT_MS,
      waitUntil: "domcontentloaded",
    });

    await page
      .locator(PRODUCT_LINK_SELECTOR)
      .first()
      .waitFor({
        state: "attached",
        timeout: CATALOG_WAIT_TIMEOUT_MS,
      })
      .catch(() => undefined);

    return summarizeMarukyuKoyamaenCatalog(await page.content(), {
      catalogUrl,
      now: options.now,
    });
  } catch (error) {
    if (error instanceof MarukyuKoyamaenCatalogError) {
      throw error;
    }

    throw new MarukyuKoyamaenCatalogError(
      "The Browserless catalog session failed.",
      { code: "browser_service_unavailable", cause: error },
    );
  } finally {
    await browser.close().catch(() => undefined);
  }
}
