export const stockStatuses = ["in_stock", "sold_out", "unknown"] as const;

export type StockStatus = (typeof stockStatuses)[number];

export type MatchaProduct = Readonly<{
  id: string;
  name: string;
  sourceUrl: string;
  status: StockStatus;
}>;

export type RestockOverview = Readonly<{
  detectedToday: boolean;
  eventsToday: number;
  productsDetected: number;
  lastDetectedAt: string | null;
  lastDetectedLabel: string | null;
}>;

export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type Weekday = (typeof weekdays)[number];

export const restockTimeWindows = [
  "9–11 AM",
  "11 AM–2 PM",
  "2–5 PM",
] as const;

export type RestockTimeWindow = (typeof restockTimeWindows)[number];

export type RestockEventGroup = Readonly<{
  id: string;
  detectedAt: string;
  dateLabel: string;
  timeLabel: string;
  weekday: Weekday;
  timeWindow: RestockTimeWindow;
  productIds: readonly string[];
}>;

export type WeekdayRestockPoint = Readonly<{
  weekday: Weekday;
  shortLabel: string;
  events: number;
}>;

export type RestockPatternSummary = Readonly<{
  totalEvents: number;
  observationWeeks: number;
  mostActiveWeekday: Weekday;
  mostActiveWeekdayCount: number;
  commonTimeWindow: RestockTimeWindow;
  commonTimeWindowCount: number;
}>;

export const monitorCheckStatuses = ["success", "checking", "error"] as const;

export type MonitorCheckStatus = (typeof monitorCheckStatuses)[number];

export type RestockStatusViewModel = Readonly<{
  checkStatus: MonitorCheckStatus;
  catalogUrl: string;
  lastCheckedAt: string;
  lastCheckedLabel: string;
  products: readonly MatchaProduct[];
  restockOverview: RestockOverview;
}>;

export type RestockTrendsViewModel =
  | Readonly<{
      status: "ready";
      restockPatternSummary: RestockPatternSummary;
      weekdayRestocks: readonly WeekdayRestockPoint[];
    }>
  | Readonly<{
      status: "insufficient";
      totalEvents: number;
      observationWeeks: number;
      minimumEvents: number;
    }>;
