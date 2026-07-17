import { resolve } from "node:path";

import { chromium } from "playwright-core";

import { checkMarukyuKoyamaenCatalogWithBrowserless } from "../src/lib/catalog/browserless-marukyu-koyamaen-catalog";
import { MARUKYU_KOYAMAEN_CATALOG_URL } from "../src/lib/catalog/constants";
import {
  MarukyuKoyamaenCatalogError,
  summarizeMarukyuKoyamaenCatalog,
} from "../src/lib/catalog/marukyu-koyamaen-catalog";

const PROFILE_DIRECTORY = resolve(
  process.cwd(),
  ".matchamon",
  "chrome-profile",
);
const NAVIGATION_TIMEOUT_MS = 60_000;
const CATALOG_WAIT_TIMEOUT_MS = 120_000;
const PRODUCT_LINK_SELECTOR =
  'li.product a[href*="/english/shop/products/"]';

class BrowserProbeConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BrowserProbeConfigurationError";
  }
}

async function runLocalProbe() {
  console.log("Opening the Marukyu Koyamaen catalog in Google Chrome...");
  console.log(
    "If a security verification appears, complete it in the Chrome window within two minutes.",
  );

  const context = await chromium.launchPersistentContext(PROFILE_DIRECTORY, {
    channel: "chrome",
    headless: false,
    viewport: { width: 1440, height: 900 },
  });

  try {
    const page = context.pages()[0] ?? (await context.newPage());

    await page.goto(MARUKYU_KOYAMAEN_CATALOG_URL, {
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

    return summarizeMarukyuKoyamaenCatalog(await page.content());
  } finally {
    await context.close();
  }
}

async function runBrowserlessProbe() {
  const apiToken = process.env.BROWSERLESS_API_TOKEN?.trim();

  if (!apiToken) {
    throw new BrowserProbeConfigurationError(
      "BROWSERLESS_API_TOKEN is required for the remote browser probe.",
    );
  }

  console.log(
    "Opening the Marukyu Koyamaen catalog in Browserless stealth mode...",
  );
  console.log(
    "This remote test does not enable a residential proxy or automatic CAPTCHA solving.",
  );

  return checkMarukyuKoyamaenCatalogWithBrowserless({ apiToken });
}

async function runProbe() {
  try {
    const result = process.argv.includes("--browserless")
      ? await runBrowserlessProbe()
      : await runLocalProbe();

    console.log("Catalog probe succeeded:");
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    process.exitCode = 1;

    if (error instanceof MarukyuKoyamaenCatalogError) {
      console.error(`Catalog probe failed: ${error.message}`);
      return;
    }

    if (error instanceof BrowserProbeConfigurationError) {
      console.error(`Catalog probe is not configured: ${error.message}`);
      return;
    }

    console.error("Catalog probe failed unexpectedly:");
    console.error(error);
  }
}

void runProbe();
