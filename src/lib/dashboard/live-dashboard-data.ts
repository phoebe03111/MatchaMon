import { weekdays, type Weekday } from "@/lib/types";

const MILLISECONDS_PER_WEEK = 7 * 24 * 60 * 60 * 1_000;

export const DASHBOARD_TIME_ZONE = "America/Vancouver";

export type DashboardObservationStatus =
  | "available"
  | "sold_out"
  | "unknown";

export type DashboardKnownStatus = Exclude<
  DashboardObservationStatus,
  "unknown"
>;

export type DashboardCheckRecord = Readonly<{
  id: string;
  checkedAt: Date;
  status: DashboardObservationStatus;
  productCount: number | null;
  availableCount: number | null;
  soldOutCount: number | null;
  errorCode: string | null;
  errorMessage: string | null;
}>;

export type DashboardStateRecord = Readonly<{
  latestObservation: DashboardObservationStatus;
  lastKnownStatus: DashboardKnownStatus | null;
  latestCheckRunId: string;
  lastCheckedAt: Date;
  lastSuccessfulCheckAt: Date | null;
}>;

export type DashboardRestockEventRecord = Readonly<{
  id: string;
  detectedAt: Date;
  products: readonly Readonly<{
    id: string;
    name: string;
    sourceUrl: string;
  }>[];
}>;

export type DashboardMonitoringRecords = Readonly<{
  state: DashboardStateRecord | null;
  latestCheck: DashboardCheckRecord | null;
  latestSuccessfulCheck: DashboardCheckRecord | null;
  firstSuccessfulCheckAt: Date | null;
  restockEvents: readonly DashboardRestockEventRecord[];
}>;

export type LiveDashboardData = Readonly<{
  generatedAt: string;
  timeZone: string;
  availability: Readonly<{
    status: "uninitialized" | "current" | "stale";
    latestObservation: DashboardObservationStatus | null;
    lastKnownStatus: DashboardKnownStatus | null;
    lastCheckedAt: string | null;
    lastSuccessfulCheckAt: string | null;
    counts: Readonly<{
      productCount: number;
      availableCount: number;
      soldOutCount: number;
    }> | null;
    latestError: Readonly<{
      code: string;
      message: string | null;
    }> | null;
  }>;
  activity: Readonly<{
    detectedToday: boolean;
    eventsToday: number;
    totalRestockEvents: number;
    observationWeeks: number;
    lastRestockAt: string | null;
    restockEvents: readonly Readonly<{
      id: string;
      detectedAt: string;
      localDate: string;
      weekday: Weekday;
      localHour: number;
      products: readonly Readonly<{
        id: string;
        name: string;
        sourceUrl: string;
      }>[];
    }>[];
    weekdayCounts: readonly Readonly<{
      weekday: Weekday;
      events: number;
    }>[];
    hourlyCounts: readonly Readonly<{
      hour: number;
      events: number;
    }>[];
  }>;
}>;

export type BuildLiveDashboardDataOptions = Readonly<{
  now?: Date;
  timeZone?: string;
}>;

export class InvalidDashboardMonitoringRecordsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidDashboardMonitoringRecordsError";
  }
}

function assertValidDate(value: Date, label: string) {
  if (Number.isNaN(value.getTime())) {
    throw new InvalidDashboardMonitoringRecordsError(
      `${label} must be a valid date.`,
    );
  }

  return value;
}

function datesMatch(left: Date | null, right: Date | null) {
  return left?.getTime() === right?.getTime();
}

function getSuccessfulCounts(check: DashboardCheckRecord | null) {
  if (!check) {
    return null;
  }

  const { availableCount, productCount, soldOutCount, status } = check;
  const countsAreValid =
    status !== "unknown" &&
    productCount !== null &&
    availableCount !== null &&
    soldOutCount !== null &&
    productCount > 0 &&
    availableCount >= 0 &&
    soldOutCount >= 0 &&
    productCount === availableCount + soldOutCount &&
    (status === "available" ? availableCount > 0 : availableCount === 0);

  if (!countsAreValid) {
    throw new InvalidDashboardMonitoringRecordsError(
      "The latest successful check has inconsistent aggregate counts.",
    );
  }

  return { productCount, availableCount, soldOutCount };
}

function assertConsistentRecords(records: DashboardMonitoringRecords) {
  const { latestCheck, latestSuccessfulCheck, state } = records;

  if (!state) {
    if (latestCheck || latestSuccessfulCheck || records.firstSuccessfulCheckAt) {
      throw new InvalidDashboardMonitoringRecordsError(
        "Monitoring checks exist without catalog state.",
      );
    }

    return;
  }

  if (!latestCheck || state.latestCheckRunId !== latestCheck.id) {
    throw new InvalidDashboardMonitoringRecordsError(
      "Catalog state does not reference the latest check.",
    );
  }

  if (
    state.latestObservation !== latestCheck.status ||
    !datesMatch(state.lastCheckedAt, latestCheck.checkedAt)
  ) {
    throw new InvalidDashboardMonitoringRecordsError(
      "Catalog state does not match the latest observation.",
    );
  }

  const latestSuccessfulStatus =
    latestSuccessfulCheck?.status === "unknown"
      ? null
      : (latestSuccessfulCheck?.status ?? null);

  if (
    state.lastKnownStatus !== latestSuccessfulStatus ||
    !datesMatch(
      state.lastSuccessfulCheckAt,
      latestSuccessfulCheck?.checkedAt ?? null,
    )
  ) {
    throw new InvalidDashboardMonitoringRecordsError(
      "Catalog state does not match the last successful observation.",
    );
  }
}

function createZonedDateReader(timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    month: "2-digit",
    timeZone,
    weekday: "long",
    year: "numeric",
  });

  return (date: Date) => {
    const parts = new Map(
      formatter
        .formatToParts(assertValidDate(date, "Restock event timestamp"))
        .map((part) => [part.type, part.value]),
    );
    const year = parts.get("year");
    const month = parts.get("month");
    const day = parts.get("day");
    const weekday = parts.get("weekday");
    const hour = Number(parts.get("hour"));

    if (
      !year ||
      !month ||
      !day ||
      !weekday ||
      !weekdays.some((candidate) => candidate === weekday) ||
      !Number.isInteger(hour) ||
      hour < 0 ||
      hour > 23
    ) {
      throw new InvalidDashboardMonitoringRecordsError(
        "A restock event could not be placed in the dashboard time zone.",
      );
    }

    return {
      localDate: `${year}-${month}-${day}`,
      weekday: weekday as Weekday,
      localHour: hour,
    };
  };
}

function getObservationWeeks(firstSuccessfulCheckAt: Date | null, now: Date) {
  if (!firstSuccessfulCheckAt) {
    return 0;
  }

  const elapsed = Math.max(
    0,
    now.getTime() -
      assertValidDate(
        firstSuccessfulCheckAt,
        "First successful check timestamp",
      ).getTime(),
  );

  return Math.max(1, Math.ceil(elapsed / MILLISECONDS_PER_WEEK));
}

function getLatestError(check: DashboardCheckRecord | null) {
  if (check?.status !== "unknown") {
    return null;
  }

  if (!check.errorCode) {
    throw new InvalidDashboardMonitoringRecordsError(
      "An unknown check requires an error code.",
    );
  }

  return {
    code: check.errorCode,
    message: check.errorMessage,
  };
}

export function buildLiveDashboardData(
  records: DashboardMonitoringRecords,
  options: BuildLiveDashboardDataOptions = {},
): LiveDashboardData {
  const now = assertValidDate(options.now ?? new Date(), "Current timestamp");
  const timeZone = options.timeZone ?? DASHBOARD_TIME_ZONE;
  const readZonedDate = createZonedDateReader(timeZone);

  assertConsistentRecords(records);

  const sortedRestockEvents = [...records.restockEvents].sort(
    (left, right) => right.detectedAt.getTime() - left.detectedAt.getTime(),
  );
  const restockEvents = sortedRestockEvents.map((event) => {
    const productIds = new Set(event.products.map((product) => product.id));
    const productsAreValid = event.products.every(
      (product) =>
        product.id.trim().length > 0 &&
        product.name.trim().length > 0 &&
        product.sourceUrl.trim().length > 0,
    );

    if (!productsAreValid || productIds.size !== event.products.length) {
      throw new InvalidDashboardMonitoringRecordsError(
        "A restock event has invalid product snapshots.",
      );
    }

    return {
      id: event.id,
      detectedAt: assertValidDate(
        event.detectedAt,
        "Restock event timestamp",
      ).toISOString(),
      ...readZonedDate(event.detectedAt),
      products: event.products,
    };
  });
  const today = readZonedDate(now).localDate;
  const eventsToday = restockEvents.filter(
    (event) => event.localDate === today,
  ).length;
  const weekdayCounts = weekdays.map((weekday) => ({
    weekday,
    events: restockEvents.filter((event) => event.weekday === weekday).length,
  }));
  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    events: restockEvents.filter((event) => event.localHour === hour).length,
  }));
  const latestCheck = records.latestCheck;
  const latestSuccessfulCheck = records.latestSuccessfulCheck;
  const counts = getSuccessfulCounts(latestSuccessfulCheck);
  const latestError = getLatestError(latestCheck);

  return {
    generatedAt: now.toISOString(),
    timeZone,
    availability: {
      status: !records.state
        ? "uninitialized"
        : records.state.latestObservation === "unknown"
          ? "stale"
          : "current",
      latestObservation: records.state?.latestObservation ?? null,
      lastKnownStatus: records.state?.lastKnownStatus ?? null,
      lastCheckedAt: records.state?.lastCheckedAt.toISOString() ?? null,
      lastSuccessfulCheckAt:
        records.state?.lastSuccessfulCheckAt?.toISOString() ?? null,
      counts,
      latestError,
    },
    activity: {
      detectedToday: eventsToday > 0,
      eventsToday,
      totalRestockEvents: restockEvents.length,
      observationWeeks: getObservationWeeks(
        records.firstSuccessfulCheckAt,
        now,
      ),
      lastRestockAt: restockEvents[0]?.detectedAt ?? null,
      restockEvents,
      weekdayCounts,
      hourlyCounts,
    },
  };
}
