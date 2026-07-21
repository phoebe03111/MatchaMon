import { CalendarDays, Clock3, History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RestockPatternSummary } from "@/lib/types";

type PatternInsightsProps = Readonly<{
  summary: RestockPatternSummary;
}>;

export function PatternInsights({ summary }: PatternInsightsProps) {
  return (
    <Card className="h-full gap-0 rounded-[2rem] border-0 bg-matcha-deep py-0 text-paper shadow-none ring-0">
      <CardHeader className="px-6 pt-6 pb-5 sm:px-7 sm:pt-7">
        <Badge
          variant="outline"
          className="w-fit border-paper/20 bg-paper/8 text-paper/75"
        >
          Pattern notes
        </Badge>
        <CardTitle className="mt-3 font-display text-3xl leading-none tracking-[-0.035em] text-paper">
          A small rhythm is taking shape.
        </CardTitle>
        <CardDescription className="mt-2 leading-6 text-paper/65">
          A readable summary of the observed restock history.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 pb-6 sm:px-7 sm:pb-7">
        <dl className="divide-y divide-paper/12 border-y border-paper/12">
          <div className="grid grid-cols-[2.5rem_1fr] gap-3 py-4">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-2xl bg-butter text-matcha-deep"
            >
              <CalendarDays className="size-4.5" strokeWidth={1.75} />
            </span>
            <div>
              <dt className="text-xs text-paper/55">Most active weekday</dt>
              <dd className="mt-1 text-lg font-semibold text-paper">
                {summary.mostActiveWeekday}
              </dd>
              <p className="mt-0.5 text-xs text-paper/55">
                {summary.mostActiveWeekdayCount} of {summary.totalEvents} events
              </p>
            </div>
          </div>
          <div className="grid grid-cols-[2.5rem_1fr] gap-3 py-4">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-2xl bg-paper/10 text-butter"
            >
              <Clock3 className="size-4.5" strokeWidth={1.75} />
            </span>
            <div>
              <dt className="text-xs text-paper/55">Common time window</dt>
              <dd className="mt-1 text-lg font-semibold text-paper">
                {summary.commonTimeWindow}
              </dd>
              <p className="mt-0.5 text-xs text-paper/55">
                {summary.commonTimeWindowCount} of {summary.totalEvents} events
              </p>
            </div>
          </div>
          <div className="grid grid-cols-[2.5rem_1fr] gap-3 py-4">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-2xl bg-paper/10 text-butter"
            >
              <History className="size-4.5" strokeWidth={1.75} />
            </span>
            <div>
              <dt className="text-xs text-paper/55">Observation span</dt>
              <dd className="mt-1 text-lg font-semibold text-paper">
                {summary.observationWeeks} week
                {summary.observationWeeks === 1 ? "" : "s"}
              </dd>
              <p className="mt-0.5 text-xs text-paper/55">
                {summary.totalEvents} catalog-level restock
                {summary.totalEvents === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </dl>
        <p className="mt-5 text-xs leading-5 text-paper/55">
          Observed history offers context, not a guarantee or restock
          prediction.
        </p>
      </CardContent>
    </Card>
  );
}
