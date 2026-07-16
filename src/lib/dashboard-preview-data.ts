import {
  MOCK_CATALOG_URL,
  MOCK_LAST_CHECKED_AT,
  MOCK_LAST_CHECKED_LABEL,
  mockProducts,
  mockRestockStatusViewModel,
} from "@/lib/mock-data";
import type {
  MatchaProduct,
  RestockOverview,
  RestockStatusViewModel,
  RestockTrendsViewModel,
} from "@/lib/types";

export const dashboardStatusScenarioKeys = [
  "restocked",
  "quiet",
  "checking",
  "error",
] as const;

export type DashboardStatusScenarioKey =
  (typeof dashboardStatusScenarioKeys)[number];

export const dashboardPreviewScenarioKeys = [
  ...dashboardStatusScenarioKeys,
  "insufficient-history",
] as const;

export type DashboardPreviewScenarioKey =
  (typeof dashboardPreviewScenarioKeys)[number];

const soldOutProducts = mockProducts.map((product) => ({
  ...product,
  status: "sold_out" as const,
})) satisfies readonly MatchaProduct[];

const quietRestockOverview = {
  detectedToday: false,
  eventsToday: 0,
  productsDetected: 0,
  lastDetectedAt: "2026-07-14T17:05:00.000Z",
  lastDetectedLabel: "Jul 14, 10:05 AM PDT",
} as const satisfies RestockOverview;

export const dashboardStatusScenarios = {
  restocked: mockRestockStatusViewModel,
  quiet: {
    checkStatus: "success",
    catalogUrl: MOCK_CATALOG_URL,
    lastCheckedAt: MOCK_LAST_CHECKED_AT,
    lastCheckedLabel: MOCK_LAST_CHECKED_LABEL,
    products: soldOutProducts,
    restockOverview: quietRestockOverview,
  },
  checking: {
    checkStatus: "checking",
    catalogUrl: MOCK_CATALOG_URL,
    lastCheckedAt: "2026-07-16T16:45:00.000Z",
    lastCheckedLabel: "Jul 16, 9:45 AM PDT",
    products: mockProducts,
    restockOverview: quietRestockOverview,
  },
  error: {
    checkStatus: "error",
    catalogUrl: MOCK_CATALOG_URL,
    lastCheckedAt: "2026-07-16T16:45:00.000Z",
    lastCheckedLabel: "Jul 16, 9:45 AM PDT",
    products: mockProducts,
    restockOverview: quietRestockOverview,
  },
} as const satisfies Record<
  DashboardStatusScenarioKey,
  RestockStatusViewModel
>;

export const insufficientHistoryViewModel = {
  status: "insufficient",
  totalEvents: 1,
  observationWeeks: 1,
  minimumEvents: 3,
} as const satisfies RestockTrendsViewModel;

export const dashboardPreviewScenarios = [
  {
    key: "restocked",
    label: "Restocked",
    description: "A grouped restock was detected and products appear available.",
  },
  {
    key: "quiet",
    label: "Quiet",
    description: "No restock was detected today and the catalog appears sold out.",
  },
  {
    key: "checking",
    label: "Checking",
    description: "A catalog check is running while the last known result remains visible.",
  },
  {
    key: "error",
    label: "Error",
    description: "The latest check failed without replacing the last known result.",
  },
  {
    key: "insufficient-history",
    label: "Early history",
    description: "There are not enough grouped events to describe a trend yet.",
  },
] as const satisfies readonly Readonly<{
  key: DashboardPreviewScenarioKey;
  label: string;
  description: string;
}>[];

export function isDashboardPreviewScenarioKey(
  value: string | undefined,
): value is DashboardPreviewScenarioKey {
  return dashboardPreviewScenarioKeys.some((key) => key === value);
}
