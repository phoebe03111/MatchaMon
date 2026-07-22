import { describe, expect, it } from "vitest";

import {
  buildLiveDashboardData,
  type DashboardCheckRecord,
} from "@/lib/dashboard/live-dashboard-data";
import { createLiveDashboardViewModels } from "@/lib/dashboard/live-dashboard-view-model";

function createSuccessfulCheck(): DashboardCheckRecord {
  return {
    id: "successful-check",
    checkedAt: new Date("2026-07-18T07:45:00.000Z"),
    status: "available",
    productCount: 11,
    availableCount: 2,
    soldOutCount: 9,
    errorCode: null,
    errorMessage: null,
  };
}

describe("createLiveDashboardViewModels", () => {
  it("creates the aggregate status and early-history view models", () => {
    const check = createSuccessfulCheck();
    const data = buildLiveDashboardData(
      {
        state: {
          latestObservation: "available",
          lastKnownStatus: "available",
          latestCheckRunId: check.id,
          lastCheckedAt: check.checkedAt,
          lastSuccessfulCheckAt: check.checkedAt,
        },
        latestCheck: check,
        latestSuccessfulCheck: check,
        firstSuccessfulCheckAt: check.checkedAt,
        restockEvents: [],
      },
      { now: new Date("2026-07-18T08:00:00.000Z") },
    );
    const result = createLiveDashboardViewModels(data);

    expect(result.status).toMatchObject({
      checkStatus: "success",
      latestObservation: "available",
      lastKnownStatus: "available",
      lastCheckedLabel: "Jul 18, 12:45 AM PDT",
      counts: {
        productCount: 11,
        availableCount: 2,
        soldOutCount: 9,
      },
      restockOverview: {
        detectedToday: false,
        eventsToday: 0,
        lastDetectedAt: null,
      },
    });
    expect(result.trends).toEqual({
      status: "insufficient",
      totalEvents: 0,
      observationWeeks: 1,
      minimumEvents: 3,
    });
    expect(result.recentRestocks).toEqual([]);
  });

  it("presents an unknown observation as stale without losing counts", () => {
    const successfulCheck = createSuccessfulCheck();
    const failedCheck: DashboardCheckRecord = {
      id: "failed-check",
      checkedAt: new Date("2026-07-18T08:45:00.000Z"),
      status: "unknown",
      productCount: null,
      availableCount: null,
      soldOutCount: null,
      errorCode: "browser_service_unavailable",
      errorMessage: "The remote browser was unavailable.",
    };
    const data = buildLiveDashboardData(
      {
        state: {
          latestObservation: "unknown",
          lastKnownStatus: "available",
          latestCheckRunId: failedCheck.id,
          lastCheckedAt: failedCheck.checkedAt,
          lastSuccessfulCheckAt: successfulCheck.checkedAt,
        },
        latestCheck: failedCheck,
        latestSuccessfulCheck: successfulCheck,
        firstSuccessfulCheckAt: successfulCheck.checkedAt,
        restockEvents: [],
      },
      { now: new Date("2026-07-18T09:00:00.000Z") },
    );

    expect(createLiveDashboardViewModels(data).status).toMatchObject({
      checkStatus: "error",
      latestObservation: "unknown",
      lastKnownStatus: "available",
      lastCheckedLabel: "Jul 18, 1:45 AM PDT",
      lastSuccessfulCheckLabel: "Jul 18, 12:45 AM PDT",
      counts: { availableCount: 2 },
    });
  });

  it("creates real weekday and equal-width time-window trends", () => {
    const check = createSuccessfulCheck();
    const data = buildLiveDashboardData(
      {
        state: {
          latestObservation: "available",
          lastKnownStatus: "available",
          latestCheckRunId: check.id,
          lastCheckedAt: check.checkedAt,
          lastSuccessfulCheckAt: check.checkedAt,
        },
        latestCheck: check,
        latestSuccessfulCheck: check,
        firstSuccessfulCheckAt: new Date("2026-06-20T08:00:00.000Z"),
        restockEvents: [
          {
            id: "saturday-midnight",
            detectedAt: new Date("2026-07-18T07:30:00.000Z"),
            products: [
              {
                id: "unkaku",
                name: "Unkaku",
                sourceUrl: "https://example.com/products/unkaku",
              },
            ],
          },
          {
            id: "friday-morning",
            detectedAt: new Date("2026-07-17T17:00:00.000Z"),
            products: [
              {
                id: "wako",
                name: "Wako",
                sourceUrl: "https://example.com/products/wako",
              },
            ],
          },
          {
            id: "previous-friday-morning",
            detectedAt: new Date("2026-07-10T17:00:00.000Z"),
            products: [
              {
                id: "kinrin",
                name: "Kinrin",
                sourceUrl: "https://example.com/products/kinrin",
              },
            ],
          },
        ],
      },
      { now: new Date("2026-07-18T08:00:00.000Z") },
    );
    const result = createLiveDashboardViewModels(data);

    expect(result.recentRestocks[0]).toEqual({
      id: "saturday-midnight",
      detectedAt: "2026-07-18T07:30:00.000Z",
      dateLabel: "Jul 18",
      timeLabel: "12:30 AM PDT",
      weekday: "Saturday",
      timeWindow: "12–6 AM",
      products: [
        {
          id: "unkaku",
          name: "Unkaku",
          sourceUrl: "https://example.com/products/unkaku",
        },
      ],
    });
    expect(result.status.restockOverview.latestProducts).toEqual([
      {
        id: "unkaku",
        name: "Unkaku",
        sourceUrl: "https://example.com/products/unkaku",
      },
    ]);
    expect(result.trends).toMatchObject({
      status: "ready",
      restockPatternSummary: {
        totalEvents: 3,
        mostActiveWeekday: "Friday",
        mostActiveWeekdayCount: 2,
        commonTimeWindow: "6 AM–12 PM",
        commonTimeWindowCount: 2,
      },
    });
  });

  it("keeps the public dashboard honest before any checks exist", () => {
    const data = buildLiveDashboardData(
      {
        state: null,
        latestCheck: null,
        latestSuccessfulCheck: null,
        firstSuccessfulCheckAt: null,
        restockEvents: [],
      },
      { now: new Date("2026-07-18T08:00:00.000Z") },
    );

    expect(createLiveDashboardViewModels(data).status).toMatchObject({
      checkStatus: "uninitialized",
      latestObservation: null,
      lastKnownStatus: null,
      counts: null,
    });
  });
});
