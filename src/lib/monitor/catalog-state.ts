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
  const countsAreValid =
    Number.isInteger(check.productCount) &&
    Number.isInteger(check.availableCount) &&
    Number.isInteger(check.soldOutCount) &&
    check.productCount > 0 &&
    check.availableCount >= 0 &&
    check.soldOutCount >= 0 &&
    check.productCount === check.availableCount + check.soldOutCount;
  const anythingAvailableIsValid =
    check.anythingAvailable === (check.availableCount > 0);

  if (!countsAreValid || !anythingAvailableIsValid) {
    throw new InvalidCatalogCheckError(
      "The aggregate catalog counts are inconsistent.",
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
