import type { MarukyuKoyamaenCatalogCheck } from "@/lib/catalog/marukyu-koyamaen-catalog";

export type CatalogAvailabilityStatus = "available" | "sold_out";
export type CatalogStockEventType = "restock" | "sold_out";

export class InvalidCatalogCheckError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidCatalogCheckError";
  }
}

export function getCatalogAvailabilityStatus(
  check: MarukyuKoyamaenCatalogCheck,
): CatalogAvailabilityStatus {
  const productIds = new Set(check.products.map((product) => product.id));
  const productUrls = new Set(
    check.products.map((product) => product.sourceUrl),
  );
  const productRowsAreValid = check.products.every(
    (product) =>
      product.id.trim().length > 0 &&
      product.name.trim().length > 0 &&
      product.sourceUrl.trim().length > 0,
  );
  const availableProductCount = check.products.filter(
    (product) => product.status === "available",
  ).length;
  const soldOutProductCount = check.products.filter(
    (product) => product.status === "sold_out",
  ).length;
  const countsAreValid =
    Number.isInteger(check.productCount) &&
    Number.isInteger(check.availableCount) &&
    Number.isInteger(check.soldOutCount) &&
    check.productCount > 0 &&
    check.availableCount >= 0 &&
    check.soldOutCount >= 0 &&
    check.productCount === check.availableCount + check.soldOutCount;
  const productsMatchCounts =
    productRowsAreValid &&
    check.products.length === check.productCount &&
    productIds.size === check.productCount &&
    productUrls.size === check.productCount &&
    availableProductCount === check.availableCount &&
    soldOutProductCount === check.soldOutCount;
  const anythingAvailableIsValid =
    check.anythingAvailable === (check.availableCount > 0);

  if (
    !countsAreValid ||
    !productsMatchCounts ||
    !anythingAvailableIsValid
  ) {
    throw new InvalidCatalogCheckError(
      "The catalog product snapshots and aggregate counts are inconsistent.",
    );
  }

  return check.anythingAvailable ? "available" : "sold_out";
}

export function getCatalogStockEventType(
  previousStatus: CatalogAvailabilityStatus | null,
  currentStatus: CatalogAvailabilityStatus,
): CatalogStockEventType | null {
  if (!previousStatus || previousStatus === currentStatus) {
    return null;
  }

  return currentStatus === "available" ? "restock" : "sold_out";
}
