import { describe, expect, it } from "vitest";

import {
  buildLiveDashboardData,
  type DashboardCheckRecord,
  type DashboardMonitoringRecords,
  type DashboardStateRecord,
} from "@/lib/dashboard/live-dashboard-data";

function createSuccessfulCheck(
  overrides: Partial<DashboardCheckRecord> = {},
): DashboardCheckRecord {
  return {
    id: "check-available",
    checkedAt: new Date("2026-07-18T07:45:00.000Z"),
    status: "available",
    productCount: 11,
    availableCount: 2,
    soldOutCount: 9,
    errorCode: null,
    errorMessage: null,
    ...overrides,
  };
}

function createState(
  latestCheck: DashboardCheckRecord,
  latestSuccessfulCheck: DashboardCheckRecord | null,
): DashboardStateRecord {
  return {
    latestObservation: latestCheck.status,
    lastKnownStatus:
      latestSuccessfulCheck?.status === "unknown"
        ? null
        : (latestSuccessfulCheck?.status ?? null),
    latestCheckRunId: latestCheck.id,
    lastCheckedAt: latestCheck.checkedAt,
    lastSuccessfulCheckAt: latestSuccessfulCheck?.checkedAt ?? null,
  };
}

function createRecords(
  overrides: Partial<DashboardMonitoringRecords> = {},
): DashboardMonitoringRecords {
  const latestSuccessfulCheck = createSuccessfulCheck();

  return {
    state: createState(latestSuccessfulCheck, latestSuccessfulCheck),
    latestCheck: latestSuccessfulCheck,
    latestSuccessfulCheck,
    firstSuccessfulCheckAt: latestSuccessfulCheck.checkedAt,
    restockEvents: [],
    ...overrides,
  };
}

describe("buildLiveDashboardData", () => {
  it("returns an honest empty state before the first catalog check", () => {
    const result = buildLiveDashboardData(
      {
        state: null,
        latestCheck: null,
        latestSuccessfulCheck: null,
        firstSuccessfulCheckAt: null,
        restockEvents: [],
      },
      { now: new Date("2026-07-18T08:00:00.000Z") },
    );

    expect(result.availability).toEqual({
      status: "uninitialized",
      latestObservation: null,
      lastKnownStatus: null,
      lastCheckedAt: null,
      lastSuccessfulCheckAt: null,
      counts: null,
      latestError: null,
    });
    expect(result.activity).toMatchObject({
      detectedToday: false,
      eventsToday: 0,
      totalRestockEvents: 0,
      observationWeeks: 0,
      lastRestockAt: null,
      restockEvents: [],
    });
    expect(result.activity.weekdayCounts).toHaveLength(7);
    expect(result.activity.hourlyCounts).toHaveLength(24);
  });

  it("maps the first successful check to current aggregate availability", () => {
    const latestSuccessfulCheck = createSuccessfulCheck();
    const result = buildLiveDashboardData(
      createRecords(),
      { now: latestSuccessfulCheck.checkedAt },
    );

    expect(result.availability).toEqual({
      status: "current",
      latestObservation: "available",
      lastKnownStatus: "available",
      lastCheckedAt: "2026-07-18T07:45:00.000Z",
      lastSuccessfulCheckAt: "2026-07-18T07:45:00.000Z",
      counts: {
        productCount: 11,
        availableCount: 2,
        soldOutCount: 9,
      },
      latestError: null,
    });
    expect(result.activity.observationWeeks).toBe(1);
  });

  it("keeps the last successful counts when the latest check is unknown", () => {
    const latestSuccessfulCheck = createSuccessfulCheck();
    const failedCheck: DashboardCheckRecord = {
      id: "check-failed",
      checkedAt: new Date("2026-07-18T08:45:00.000Z"),
      status: "unknown",
      productCount: null,
      availableCount: null,
      soldOutCount: null,
      errorCode: "cloudflare_challenge",
      errorMessage: "The source displayed a security challenge.",
    };
    const result = buildLiveDashboardData(
      createRecords({
        state: createState(failedCheck, latestSuccessfulCheck),
        latestCheck: failedCheck,
        latestSuccessfulCheck,
      }),
      { now: new Date("2026-07-18T09:00:00.000Z") },
    );

    expect(result.availability).toMatchObject({
      status: "stale",
      latestObservation: "unknown",
      lastKnownStatus: "available",
      counts: {
        productCount: 11,
        availableCount: 2,
        soldOutCount: 9,
      },
      latestError: {
        code: "cloudflare_challenge",
        message: "The source displayed a security challenge.",
      },
    });
  });

  it("groups restocks by Vancouver calendar day, weekday, and hour", () => {
    const latestSuccessfulCheck = createSuccessfulCheck({
      checkedAt: new Date("2026-07-18T08:00:00.000Z"),
    });
    const result = buildLiveDashboardData(
      createRecords({
        state: createState(latestSuccessfulCheck, latestSuccessfulCheck),
        latestCheck: latestSuccessfulCheck,
        latestSuccessfulCheck,
        firstSuccessfulCheckAt: new Date("2026-06-20T08:00:00.000Z"),
        restockEvents: [
          {
            id: "friday-restock",
            detectedAt: new Date("2026-07-18T06:30:00.000Z"),
            products: [
              {
                id: "wako",
                name: "Wako",
                sourceUrl: "https://example.com/products/wako",
              },
            ],
          },
          {
            id: "saturday-restock",
            detectedAt: new Date("2026-07-18T07:30:00.000Z"),
            products: [
              {
                id: "unkaku",
                name: "Unkaku",
                sourceUrl: "https://example.com/products/unkaku",
              },
              {
                id: "kinrin",
                name: "Kinrin",
                sourceUrl: "https://example.com/products/kinrin",
              },
            ],
          },
        ],
      }),
      { now: new Date("2026-07-18T08:00:00.000Z") },
    );

    expect(result.timeZone).toBe("America/Vancouver");
    expect(result.activity).toMatchObject({
      detectedToday: true,
      eventsToday: 1,
      totalRestockEvents: 2,
      observationWeeks: 4,
      lastRestockAt: "2026-07-18T07:30:00.000Z",
    });
    expect(result.activity.restockEvents).toEqual([
      {
        id: "saturday-restock",
        detectedAt: "2026-07-18T07:30:00.000Z",
        localDate: "2026-07-18",
        weekday: "Saturday",
        localHour: 0,
        products: [
          {
            id: "unkaku",
            name: "Unkaku",
            sourceUrl: "https://example.com/products/unkaku",
          },
          {
            id: "kinrin",
            name: "Kinrin",
            sourceUrl: "https://example.com/products/kinrin",
          },
        ],
      },
      {
        id: "friday-restock",
        detectedAt: "2026-07-18T06:30:00.000Z",
        localDate: "2026-07-17",
        weekday: "Friday",
        localHour: 23,
        products: [
          {
            id: "wako",
            name: "Wako",
            sourceUrl: "https://example.com/products/wako",
          },
        ],
      },
    ]);
    expect(
      result.activity.weekdayCounts.find(
        (point) => point.weekday === "Friday",
      )?.events,
    ).toBe(1);
    expect(
      result.activity.weekdayCounts.find(
        (point) => point.weekday === "Saturday",
      )?.events,
    ).toBe(1);
    expect(result.activity.hourlyCounts[0].events).toBe(1);
    expect(result.activity.hourlyCounts[23].events).toBe(1);
  });

  it("rejects a catalog state that does not match its latest check", () => {
    const latestCheck = createSuccessfulCheck();

    expect(() =>
      buildLiveDashboardData(
        createRecords({
          state: {
            ...createState(latestCheck, latestCheck),
            latestObservation: "sold_out",
          },
        }),
      ),
    ).toThrow("does not match the latest observation");
  });
});
