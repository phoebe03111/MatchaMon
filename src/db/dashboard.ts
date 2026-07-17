import "server-only";

import { asc, desc, eq, ne } from "drizzle-orm";

import { getDatabase, type MatchaMonDatabase } from "@/db/client";
import {
  catalogCheckRuns,
  catalogState,
  stockEvents,
} from "@/db/schema";
import {
  buildLiveDashboardData,
  type BuildLiveDashboardDataOptions,
  type DashboardCheckRecord,
} from "@/lib/dashboard/live-dashboard-data";

const checkSelection = {
  id: catalogCheckRuns.id,
  checkedAt: catalogCheckRuns.checkedAt,
  status: catalogCheckRuns.status,
  productCount: catalogCheckRuns.productCount,
  availableCount: catalogCheckRuns.availableCount,
  soldOutCount: catalogCheckRuns.soldOutCount,
  errorCode: catalogCheckRuns.errorCode,
  errorMessage: catalogCheckRuns.errorMessage,
};

export async function loadLiveDashboardData(
  options: BuildLiveDashboardDataOptions = {},
  database: MatchaMonDatabase = getDatabase(),
) {
  const records = await database.transaction(
    async (transaction) => {
      const [state] = await transaction
        .select({
          latestObservation: catalogState.latestObservation,
          lastKnownStatus: catalogState.lastKnownStatus,
          latestCheckRunId: catalogState.latestCheckRunId,
          lastCheckedAt: catalogState.lastCheckedAt,
          lastSuccessfulCheckAt: catalogState.lastSuccessfulCheckAt,
        })
        .from(catalogState)
        .where(eq(catalogState.id, 1))
        .limit(1);
      let latestCheck: DashboardCheckRecord | null = null;

      if (state?.latestCheckRunId) {
        const [queriedLatestCheck] = await transaction
          .select(checkSelection)
          .from(catalogCheckRuns)
          .where(eq(catalogCheckRuns.id, state.latestCheckRunId))
          .limit(1);

        latestCheck = queriedLatestCheck ?? null;
      }

      const [latestSuccessfulCheck = null] = await transaction
        .select(checkSelection)
        .from(catalogCheckRuns)
        .where(ne(catalogCheckRuns.status, "unknown"))
        .orderBy(desc(catalogCheckRuns.checkedAt))
        .limit(1);
      const [firstSuccessfulCheck] = await transaction
        .select({ checkedAt: catalogCheckRuns.checkedAt })
        .from(catalogCheckRuns)
        .where(ne(catalogCheckRuns.status, "unknown"))
        .orderBy(asc(catalogCheckRuns.checkedAt))
        .limit(1);
      const restockEvents = await transaction
        .select({ id: stockEvents.id, detectedAt: stockEvents.detectedAt })
        .from(stockEvents)
        .where(eq(stockEvents.eventType, "restock"))
        .orderBy(desc(stockEvents.detectedAt));

      return {
        state:
          state?.latestCheckRunId && state.lastCheckedAt
            ? {
                ...state,
                latestCheckRunId: state.latestCheckRunId,
                lastCheckedAt: state.lastCheckedAt,
              }
            : null,
        latestCheck,
        latestSuccessfulCheck,
        firstSuccessfulCheckAt: firstSuccessfulCheck?.checkedAt ?? null,
        restockEvents,
      };
    },
    {
      accessMode: "read only",
      isolationLevel: "repeatable read",
    },
  );

  return buildLiveDashboardData(records, options);
}
