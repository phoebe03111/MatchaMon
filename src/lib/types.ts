export const availabilityStatuses = [
  "available",
  "sold_out",
  "unknown",
] as const;

export type AvailabilityStatus = (typeof availabilityStatuses)[number];
export type KnownAvailabilityStatus = Exclude<
  AvailabilityStatus,
  "unknown"
>;

export type AggregateAvailabilityCounts = Readonly<{
  productCount: number;
  availableCount: number;
  soldOutCount: number;
}>;

export type RestockOverview = Readonly<{
  detectedToday: boolean;
  eventsToday: number;
  lastDetectedAt: string | null;
  lastDetectedLabel: string | null;
  latestProducts: readonly RestockedProduct[];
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
  "12–6 AM",
  "6 AM–12 PM",
  "12–6 PM",
  "6 PM–12 AM",
] as const;

export type RestockTimeWindow = (typeof restockTimeWindows)[number];

export type RestockedProduct = Readonly<{
  id: string;
  name: string;
  sourceUrl: string;
}>;

export type RestockEventGroup = Readonly<{
  id: string;
  detectedAt: string;
  dateLabel: string;
  timeLabel: string;
  weekday: Weekday;
  timeWindow: RestockTimeWindow;
  products: readonly RestockedProduct[];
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

export const monitorCheckStatuses = [
  "success",
  "checking",
  "error",
  "uninitialized",
] as const;

export type MonitorCheckStatus = (typeof monitorCheckStatuses)[number];

export type RestockStatusViewModel = Readonly<{
  checkStatus: MonitorCheckStatus;
  latestObservation: AvailabilityStatus | null;
  lastKnownStatus: KnownAvailabilityStatus | null;
  catalogUrl: string;
  lastCheckedAt: string | null;
  lastCheckedLabel: string | null;
  lastSuccessfulCheckAt: string | null;
  lastSuccessfulCheckLabel: string | null;
  counts: AggregateAvailabilityCounts | null;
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
