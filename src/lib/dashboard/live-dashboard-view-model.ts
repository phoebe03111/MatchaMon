import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";
import type { LiveDashboardData } from "@/lib/dashboard/live-dashboard-data";
import {
  restockTimeWindows,
  type RestockEventGroup,
  type RestockStatusViewModel,
  type RestockTimeWindow,
  type RestockTrendsViewModel,
} from "@/lib/types";

export const MINIMUM_RESTOCK_EVENTS_FOR_TRENDS = 3;

export type LiveDashboardViewModels = Readonly<{
  status: RestockStatusViewModel;
  trends: RestockTrendsViewModel;
  recentRestocks: readonly RestockEventGroup[];
}>;

function getLocalDateKey(value: string, timeZone: string) {
  const parts = new Map(
    new Intl.DateTimeFormat("en-US", {
      day: "2-digit",
      month: "2-digit",
      timeZone,
      year: "numeric",
    })
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value]),
  );

  return `${parts.get("year")}-${parts.get("month")}-${parts.get("day")}`;
}

function createTimestampFormatters(timeZone: string, generatedAt: string) {
  const dateFormatter = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    timeZone,
  });
  const timeFormatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  });
  const generatedDateKey = getLocalDateKey(generatedAt, timeZone);

  return {
    dateLabel(value: string) {
      return dateFormatter.format(new Date(value));
    },
    dateTimeLabel(value: string) {
      const date = new Date(value);

      return `${dateFormatter.format(date)}, ${timeFormatter.format(date)}`;
    },
    relativeDateTimeLabel(value: string) {
      const date = new Date(value);

      return getLocalDateKey(value, timeZone) === generatedDateKey
        ? `Today, ${timeFormatter.format(date)}`
        : `${dateFormatter.format(date)}, ${timeFormatter.format(date)}`;
    },
    timeLabel(value: string) {
      return timeFormatter.format(new Date(value));
    },
  };
}

function getRestockTimeWindow(hour: number): RestockTimeWindow {
  if (hour < 6) {
    return "12–6 AM";
  }

  if (hour < 12) {
    return "6 AM–12 PM";
  }

  if (hour < 18) {
    return "12–6 PM";
  }

  return "6 PM–12 AM";
}

export function createLiveDashboardViewModels(
  data: LiveDashboardData,
): LiveDashboardViewModels {
  const format = createTimestampFormatters(data.timeZone, data.generatedAt);
  const recentRestocks = data.activity.restockEvents.map((event) => ({
    id: event.id,
    detectedAt: event.detectedAt,
    dateLabel: format.dateLabel(event.detectedAt),
    timeLabel: format.timeLabel(event.detectedAt),
    weekday: event.weekday,
    timeWindow: getRestockTimeWindow(event.localHour),
    products: event.products,
  }));
  const lastRestockAt = data.activity.lastRestockAt;
  const status = {
    checkStatus:
      data.availability.status === "uninitialized"
        ? "uninitialized"
        : data.availability.status === "stale"
          ? "error"
          : "success",
    latestObservation: data.availability.latestObservation,
    lastKnownStatus: data.availability.lastKnownStatus,
    catalogUrl: MARUKYU_KOYAMAEN_CATALOG_URL,
    lastCheckedAt: data.availability.lastCheckedAt,
    lastCheckedLabel: data.availability.lastCheckedAt
      ? format.dateTimeLabel(data.availability.lastCheckedAt)
      : null,
    lastSuccessfulCheckAt: data.availability.lastSuccessfulCheckAt,
    lastSuccessfulCheckLabel: data.availability.lastSuccessfulCheckAt
      ? format.dateTimeLabel(data.availability.lastSuccessfulCheckAt)
      : null,
    counts: data.availability.counts,
    restockOverview: {
      detectedToday: data.activity.detectedToday,
      eventsToday: data.activity.eventsToday,
      lastDetectedAt: lastRestockAt,
      lastDetectedLabel: lastRestockAt
        ? format.relativeDateTimeLabel(lastRestockAt)
        : null,
      latestProducts: recentRestocks[0]?.products ?? [],
    },
  } as const satisfies RestockStatusViewModel;

  if (
    data.activity.totalRestockEvents < MINIMUM_RESTOCK_EVENTS_FOR_TRENDS
  ) {
    return {
      status,
      trends: {
        status: "insufficient",
        totalEvents: data.activity.totalRestockEvents,
        observationWeeks: data.activity.observationWeeks,
        minimumEvents: MINIMUM_RESTOCK_EVENTS_FOR_TRENDS,
      },
      recentRestocks,
    };
  }

  const weekdayRestocks = data.activity.weekdayCounts.map((point) => ({
    ...point,
    shortLabel: point.weekday.slice(0, 3),
  }));
  const mostActiveWeekday = weekdayRestocks.reduce((mostActive, current) =>
    current.events > mostActive.events ? current : mostActive,
  );
  const timeWindowCounts = restockTimeWindows.map((timeWindow) => ({
    timeWindow,
    events: recentRestocks.filter(
      (event) => event.timeWindow === timeWindow,
    ).length,
  }));
  const commonTimeWindow = timeWindowCounts.reduce((mostCommon, current) =>
    current.events > mostCommon.events ? current : mostCommon,
  );

  return {
    status,
    trends: {
      status: "ready",
      restockPatternSummary: {
        totalEvents: data.activity.totalRestockEvents,
        observationWeeks: data.activity.observationWeeks,
        mostActiveWeekday: mostActiveWeekday.weekday,
        mostActiveWeekdayCount: mostActiveWeekday.events,
        commonTimeWindow: commonTimeWindow.timeWindow,
        commonTimeWindowCount: commonTimeWindow.events,
      },
      weekdayRestocks,
    },
    recentRestocks,
  };
}
