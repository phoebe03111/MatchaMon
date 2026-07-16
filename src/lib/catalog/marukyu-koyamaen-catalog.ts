import { load, type CheerioAPI } from "cheerio";

import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";

const PRODUCT_PATH_PATTERN =
  /^\/english\/shop\/products\/([a-z0-9]+)\/?$/i;
const SOLD_OUT_PATTERN = /(?:^|\s)sold\s+out(?:\s|$)/i;
const DEFAULT_TIMEOUT_MS = 10_000;

type CheerioSelection = ReturnType<CheerioAPI>;

export type MarukyuKoyamaenCatalogProduct = Readonly<{
  id: string;
  name: string;
  sourceUrl: string;
  status: "in_stock" | "sold_out";
}>;

export type MarukyuKoyamaenCatalogCheck = Readonly<{
  catalogUrl: string;
  checkedAt: string;
  productCount: number;
  availableCount: number;
  soldOutCount: number;
  anythingAvailable: boolean;
}>;

export type MarukyuKoyamaenCheckerOptions = Readonly<{
  catalogUrl?: string;
  fetcher?: typeof fetch;
  now?: () => Date;
  timeoutMs?: number;
}>;

export type MarukyuKoyamaenCatalogErrorCode =
  | "catalog_check_failed"
  | "cloudflare_challenge";

type MarukyuKoyamaenCatalogErrorOptions = ErrorOptions &
  Readonly<{
    code?: MarukyuKoyamaenCatalogErrorCode;
  }>;

export class MarukyuKoyamaenCatalogError extends Error {
  readonly code: MarukyuKoyamaenCatalogErrorCode;

  constructor(
    message: string,
    options: MarukyuKoyamaenCatalogErrorOptions = {},
  ) {
    super(message, options);
    this.name = "MarukyuKoyamaenCatalogError";
    this.code = options.code ?? "catalog_check_failed";
  }
}

function normalizeText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function getProductUrl(href: string | undefined, catalogUrl: string) {
  if (!href) {
    return null;
  }

  let url: URL;

  try {
    url = new URL(href, catalogUrl);
  } catch {
    return null;
  }

  const catalogOrigin = new URL(catalogUrl).origin;
  const productPath = url.pathname.match(PRODUCT_PATH_PATTERN);

  if (url.origin !== catalogOrigin || !productPath) {
    return null;
  }

  url.hash = "";
  url.search = "";
  url.pathname = url.pathname.replace(/\/$/, "");

  return {
    id: productPath[1].toLowerCase(),
    sourceUrl: url.toString(),
  } as const;
}

function getScopedProductUrls(
  $: CheerioAPI,
  scope: CheerioSelection,
  catalogUrl: string,
) {
  const urls = new Set<string>();

  scope.find("a[href]").each((_, link) => {
    const productUrl = getProductUrl($(link).attr("href"), catalogUrl);

    if (productUrl) {
      urls.add(productUrl.sourceUrl);
    }
  });

  return urls;
}

function findProductScope(
  $: CheerioAPI,
  anchor: CheerioSelection,
  sourceUrl: string,
  catalogUrl: string,
) {
  let scope = anchor;
  let parent = anchor.parent();

  while (parent.length > 0 && !parent.is("body, html")) {
    const productUrls = getScopedProductUrls($, parent, catalogUrl);

    if (productUrls.size > 1) {
      break;
    }

    if (productUrls.has(sourceUrl)) {
      scope = parent;
    }

    parent = parent.parent();
  }

  return scope;
}

function cleanProductName(value: string) {
  let name = normalizeText(value)
    .replace(/\bsold\s+out\b/gi, " ")
    .replace(/^image:\s*/i, "")
    .replace(/^principal matcha\s*/i, "")
    .trim();
  const priceIndex = name.search(/[¥$€£]/);

  if (priceIndex >= 0) {
    name = name.slice(0, priceIndex).trim();
  }

  return normalizeText(name);
}

function isUsableProductName(value: string) {
  return (
    value.length > 0 &&
    value.length <= 120 &&
    /[a-z]/i.test(value) &&
    !/^(principal matcha|product detail|sold out)$/i.test(value)
  );
}

function extractProductName($: CheerioAPI, scope: CheerioSelection) {
  const candidates: string[] = [];

  scope.find("h1, h2, h3, h4, [data-product-name]").each((_, element) => {
    candidates.push($(element).text());
  });
  scope.find("img[alt]").each((_, image) => {
    candidates.push($(image).attr("alt") ?? "");
  });
  scope.find("a[aria-label], a[title]").each((_, link) => {
    candidates.push($(link).attr("aria-label") ?? "");
    candidates.push($(link).attr("title") ?? "");
  });
  candidates.push(scope.text());

  return (
    candidates
      .map(cleanProductName)
      .filter(isUsableProductName)
      .sort((left, right) => left.length - right.length)[0] ?? null
  );
}

function assertExpectedCatalog($: CheerioAPI) {
  const title = normalizeText($("title").text());
  const bodyText = normalizeText($("body").text());

  if (
    /just a moment/i.test(title) ||
    /performing security verification/i.test(bodyText)
  ) {
    throw new MarukyuKoyamaenCatalogError(
      "The catalog request was intercepted by a security verification page.",
      { code: "cloudflare_challenge" },
    );
  }

  const hasCatalogHeading = $("h1, h2")
    .toArray()
    .some(
      (heading) =>
        normalizeText($(heading).text()).toLowerCase() === "principal matcha",
    );

  if (!hasCatalogHeading) {
    throw new MarukyuKoyamaenCatalogError(
      "The response does not look like the Marukyu Koyamaen catalog.",
    );
  }
}

export function parseMarukyuKoyamaenCatalog(
  html: string,
  catalogUrl = MARUKYU_KOYAMAEN_CATALOG_URL,
) {
  const $ = load(html);
  const products = new Map<string, MarukyuKoyamaenCatalogProduct>();

  assertExpectedCatalog($);

  $("a[href]").each((_, element) => {
    const anchor = $(element);
    const productUrl = getProductUrl(anchor.attr("href"), catalogUrl);

    if (!productUrl) {
      return;
    }

    const scope = findProductScope(
      $,
      anchor,
      productUrl.sourceUrl,
      catalogUrl,
    );
    const name = extractProductName($, scope);

    if (!name) {
      throw new MarukyuKoyamaenCatalogError(
        `Could not read the product name for ${productUrl.sourceUrl}.`,
      );
    }

    const existingProduct = products.get(productUrl.sourceUrl);
    const hasOutOfStockClass =
      scope.is(".outofstock") || scope.find(".outofstock").length > 0;
    const hasInStockClass =
      scope.is(".instock") || scope.find(".instock").length > 0;
    const hasSoldOutText = SOLD_OUT_PATTERN.test(normalizeText(scope.text()));

    if (hasOutOfStockClass && hasInStockClass) {
      throw new MarukyuKoyamaenCatalogError(
        `Found conflicting stock markers for ${productUrl.sourceUrl}.`,
      );
    }

    const status =
      hasOutOfStockClass || hasSoldOutText
        ? "sold_out"
        : hasInStockClass
          ? "in_stock"
          : null;

    if (!status) {
      throw new MarukyuKoyamaenCatalogError(
        `Could not read the stock status for ${productUrl.sourceUrl}.`,
      );
    }

    products.set(productUrl.sourceUrl, {
      id: productUrl.id,
      name:
        existingProduct && existingProduct.name.length <= name.length
          ? existingProduct.name
          : name,
      sourceUrl: productUrl.sourceUrl,
      status:
        existingProduct?.status === "sold_out" ? "sold_out" : status,
    });
  });

  if (products.size === 0) {
    throw new MarukyuKoyamaenCatalogError(
      "No Marukyu Koyamaen product cards were found in the catalog.",
    );
  }

  return [...products.values()];
}

export async function checkMarukyuKoyamaenCatalog(
  options: MarukyuKoyamaenCheckerOptions = {},
): Promise<MarukyuKoyamaenCatalogCheck> {
  const catalogUrl = options.catalogUrl ?? MARUKYU_KOYAMAEN_CATALOG_URL;
  const fetcher = options.fetcher ?? fetch;
  const now = options.now ?? (() => new Date());
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let response: Response;

  try {
    response = await fetcher(catalogUrl, {
      cache: "no-store",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent": "MatchaMon/0.1 (personal availability checker)",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new MarukyuKoyamaenCatalogError(
      "The Marukyu Koyamaen catalog request failed.",
      { cause: error },
    );
  }

  if (response.headers.get("cf-mitigated") === "challenge") {
    throw new MarukyuKoyamaenCatalogError(
      "The Marukyu Koyamaen catalog request was blocked by a Cloudflare security verification challenge.",
      { code: "cloudflare_challenge" },
    );
  }

  if (!response.ok) {
    throw new MarukyuKoyamaenCatalogError(
      `The Marukyu Koyamaen catalog returned HTTP ${response.status}.`,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.toLowerCase().includes("text/html")) {
    throw new MarukyuKoyamaenCatalogError(
      `The Marukyu Koyamaen catalog returned an unexpected content type: ${
        contentType || "unknown"
      }.`,
    );
  }

  const products = parseMarukyuKoyamaenCatalog(
    await response.text(),
    catalogUrl,
  );
  const availableCount = products.filter(
    (product) => product.status === "in_stock",
  ).length;
  const soldOutCount = products.length - availableCount;

  return {
    catalogUrl,
    checkedAt: now().toISOString(),
    productCount: products.length,
    availableCount,
    soldOutCount,
    anythingAvailable: availableCount > 0,
  };
}
