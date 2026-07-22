import type { MarukyuKoyamaenCatalogProduct } from "@/lib/catalog/marukyu-koyamaen-catalog";

export type PreviousCatalogProductState = Readonly<{
  productId: string;
  latestStatus: "available" | "sold_out";
}>;

export type RestockedCatalogProduct = Readonly<{
  id: string;
  name: string;
  sourceUrl: string;
}>;

export function getRestockedCatalogProducts(
  previousStates: readonly PreviousCatalogProductState[],
  currentProducts: readonly MarukyuKoyamaenCatalogProduct[],
): readonly RestockedCatalogProduct[] {
  const previousStatusByProductId = new Map(
    previousStates.map((product) => [
      product.productId,
      product.latestStatus,
    ]),
  );

  return currentProducts
    .filter(
      (product) =>
        previousStatusByProductId.get(product.id) === "sold_out" &&
        product.status === "available",
    )
    .map(({ id, name, sourceUrl }) => ({ id, name, sourceUrl }));
}
