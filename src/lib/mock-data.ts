import type { MatchaProduct, RestockOverview } from "@/lib/types";

export const MOCK_CATALOG_URL =
  "https://www.marukyu-koyamaen.co.jp/english/shop/products/catalog/matcha/principal";

export const MOCK_LAST_CHECKED_AT = "2026-07-16T17:15:00.000Z";
export const MOCK_LAST_CHECKED_LABEL = "Jul 16, 10:15 AM PDT";

export const mockRestockOverview = {
  detectedToday: true,
  eventsToday: 1,
  productsDetected: 2,
  lastDetectedAt: "2026-07-16T16:42:00.000Z",
  lastDetectedLabel: "Today, 9:42 AM PDT",
} as const satisfies RestockOverview;

export const mockProducts = [
  {
    id: "kiwami-choan",
    name: "Kiwami Choan",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1g36020c1",
    status: "sold_out",
  },
  {
    id: "unkaku",
    name: "Unkaku",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1141020c1",
    status: "sold_out",
  },
  {
    id: "wako",
    name: "Wako",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1161020c1",
    status: "sold_out",
  },
  {
    id: "tenju",
    name: "Tenju",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1111020c1",
    status: "in_stock",
  },
  {
    id: "choan",
    name: "Choan",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1121020c1",
    status: "sold_out",
  },
  {
    id: "eiju",
    name: "Eiju",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1131020c1",
    status: "sold_out",
  },
  {
    id: "kinrin",
    name: "Kinrin",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1151020c1",
    status: "in_stock",
  },
  {
    id: "yugen",
    name: "Yugen",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1171020c1",
    status: "in_stock",
  },
  {
    id: "chigi-no-shiro",
    name: "Chigi no Shiro",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1181040c1",
    status: "sold_out",
  },
  {
    id: "isuzu",
    name: "Isuzu",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/1191040c1",
    status: "sold_out",
  },
  {
    id: "aoarashi",
    name: "Aoarashi",
    sourceUrl:
      "https://www.marukyu-koyamaen.co.jp/english/shop/products/11a1040c1",
    status: "sold_out",
  },
] as const satisfies readonly MatchaProduct[];
