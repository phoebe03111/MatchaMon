import type { RestockedCatalogProduct } from "@/lib/monitor/product-state";

export const PUSHOVER_EXCLUDED_PRODUCT_IDS = [
  "1111020c1",
  "1g36020c1",
] as const;

const excludedProductIds = new Set<string>(PUSHOVER_EXCLUDED_PRODUCT_IDS);

export type RestockNotificationPayload = Readonly<{
  catalogUrl: string;
  products: readonly RestockedCatalogProduct[];
}>;

export type RestockNotificationDecision =
  | Readonly<{
      status: "pending";
      payload: RestockNotificationPayload;
    }>
  | Readonly<{
      status: "skipped";
      reason: "all_restocked_products_excluded";
    }>;

export function prepareRestockNotification(
  products: readonly RestockedCatalogProduct[],
  catalogUrl: string,
): RestockNotificationDecision {
  const notifiableProducts = products.filter(
    (product) => !excludedProductIds.has(product.id.toLowerCase()),
  );

  if (notifiableProducts.length === 0) {
    return {
      status: "skipped",
      reason: "all_restocked_products_excluded",
    };
  }

  return {
    status: "pending",
    payload: {
      catalogUrl,
      products: notifiableProducts,
    },
  };
}
