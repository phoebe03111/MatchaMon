import { describe, expect, it } from "vitest";

import { prepareRestockNotification } from "@/lib/notifications/restock-notification";

const catalogUrl = "https://example.com/catalog";

function product(id: string, name: string) {
  return {
    id,
    name,
    sourceUrl: `https://example.com/products/${id}`,
  };
}

describe("restock notification policy", () => {
  it("excludes Tenju and Kiwami Choan from Pushover notifications", () => {
    expect(
      prepareRestockNotification(
        [product("1111020c1", "Tenju"), product("1g36020c1", "Kiwami Choan")],
        catalogUrl,
      ),
    ).toEqual({
      status: "skipped",
      reason: "all_restocked_products_excluded",
    });
  });

  it("keeps only eligible products when a restock is mixed", () => {
    expect(
      prepareRestockNotification(
        [product("1111020C1", "Tenju"), product("1151020c1", "Kinrin")],
        catalogUrl,
      ),
    ).toEqual({
      status: "pending",
      payload: {
        catalogUrl,
        products: [product("1151020c1", "Kinrin")],
      },
    });
  });
});
