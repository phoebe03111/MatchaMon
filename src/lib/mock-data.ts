import {
  restockTimeWindows,
  weekdays,
  type MatchaProduct,
  type RestockEventGroup,
  type RestockOverview,
  type RestockPatternSummary,
  type RestockStatusViewModel,
  type RestockTrendsViewModel,
  type WeekdayRestockPoint,
} from "@/lib/types";
import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";

export const MOCK_CATALOG_URL = MARUKYU_KOYAMAEN_CATALOG_URL;

export const MOCK_LAST_CHECKED_AT = "2026-07-16T17:15:00.000Z";
export const MOCK_LAST_CHECKED_LABEL = "Jul 16, 10:15 AM PDT";

export const mockRestockEvents = [
  {
    id: "restock-2026-07-16-0942",
    detectedAt: "2026-07-16T16:42:00.000Z",
    dateLabel: "Jul 16",
    timeLabel: "9:42 AM PDT",
    weekday: "Thursday",
    timeWindow: "9–11 AM",
    productIds: ["tenju", "kinrin"],
  },
  {
    id: "restock-2026-07-14-1005",
    detectedAt: "2026-07-14T17:05:00.000Z",
    dateLabel: "Jul 14",
    timeLabel: "10:05 AM PDT",
    weekday: "Tuesday",
    timeWindow: "9–11 AM",
    productIds: ["yugen"],
  },
  {
    id: "restock-2026-07-07-0918",
    detectedAt: "2026-07-07T16:18:00.000Z",
    dateLabel: "Jul 7",
    timeLabel: "9:18 AM PDT",
    weekday: "Tuesday",
    timeWindow: "9–11 AM",
    productIds: ["tenju", "choan", "unkaku"],
  },
  {
    id: "restock-2026-06-30-1031",
    detectedAt: "2026-06-30T17:31:00.000Z",
    dateLabel: "Jun 30",
    timeLabel: "10:31 AM PDT",
    weekday: "Tuesday",
    timeWindow: "9–11 AM",
    productIds: ["kinrin"],
  },
  {
    id: "restock-2026-06-25-0954",
    detectedAt: "2026-06-25T16:54:00.000Z",
    dateLabel: "Jun 25",
    timeLabel: "9:54 AM PDT",
    weekday: "Thursday",
    timeWindow: "9–11 AM",
    productIds: ["wako", "yugen"],
  },
  {
    id: "restock-2026-06-23-1112",
    detectedAt: "2026-06-23T18:12:00.000Z",
    dateLabel: "Jun 23",
    timeLabel: "11:12 AM PDT",
    weekday: "Tuesday",
    timeWindow: "11 AM–2 PM",
    productIds: ["tenju"],
  },
  {
    id: "restock-2026-06-16-0937",
    detectedAt: "2026-06-16T16:37:00.000Z",
    dateLabel: "Jun 16",
    timeLabel: "9:37 AM PDT",
    weekday: "Tuesday",
    timeWindow: "9–11 AM",
    productIds: ["eiju", "kinrin"],
  },
  {
    id: "restock-2026-06-11-1420",
    detectedAt: "2026-06-11T21:20:00.000Z",
    dateLabel: "Jun 11",
    timeLabel: "2:20 PM PDT",
    weekday: "Thursday",
    timeWindow: "2–5 PM",
    productIds: ["aoarashi"],
  },
] as const satisfies readonly RestockEventGroup[];

const latestRestockEvent = mockRestockEvents[0];
const eventsToday = mockRestockEvents.filter((event) =>
  event.detectedAt.startsWith("2026-07-16"),
).length;

export const mockRestockOverview = {
  detectedToday: eventsToday > 0,
  eventsToday,
  productsDetected: latestRestockEvent.productIds.length,
  lastDetectedAt: latestRestockEvent.detectedAt,
  lastDetectedLabel: `Today, ${latestRestockEvent.timeLabel}`,
} as const satisfies RestockOverview;

const weekdayShortLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const mockWeekdayRestocks = weekdays.map((weekday, index) => ({
  weekday,
  shortLabel: weekdayShortLabels[index],
  events: mockRestockEvents.filter((event) => event.weekday === weekday).length,
})) satisfies readonly WeekdayRestockPoint[];

const mostActiveWeekday = mockWeekdayRestocks.reduce((mostActive, current) =>
  current.events > mostActive.events ? current : mostActive,
);

const timeWindowCounts = restockTimeWindows.map((timeWindow) => ({
  timeWindow,
  events: mockRestockEvents.filter((event) => event.timeWindow === timeWindow)
    .length,
}));

const commonTimeWindow = timeWindowCounts.reduce((mostCommon, current) =>
  current.events > mostCommon.events ? current : mostCommon,
);

export const mockRestockPatternSummary = {
  totalEvents: mockRestockEvents.length,
  observationWeeks: 6,
  mostActiveWeekday: mostActiveWeekday.weekday,
  mostActiveWeekdayCount: mostActiveWeekday.events,
  commonTimeWindow: commonTimeWindow.timeWindow,
  commonTimeWindowCount: commonTimeWindow.events,
} as const satisfies RestockPatternSummary;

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

export const mockRestockStatusViewModel = {
  checkStatus: "success",
  catalogUrl: MOCK_CATALOG_URL,
  lastCheckedAt: MOCK_LAST_CHECKED_AT,
  lastCheckedLabel: MOCK_LAST_CHECKED_LABEL,
  products: mockProducts,
  restockOverview: mockRestockOverview,
} as const satisfies RestockStatusViewModel;

export const mockRestockTrendsViewModel = {
  status: "ready",
  restockPatternSummary: mockRestockPatternSummary,
  weekdayRestocks: mockWeekdayRestocks,
} as const satisfies RestockTrendsViewModel;
