import { Activity, CalendarDays, History } from "lucide-react";

import { PatternInsights } from "@/components/dashboard/pattern-insights";
import { RestockWeekdayChart } from "@/components/dashboard/restock-weekday-chart";
import { MatchaMon } from "@/components/matchamon";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { RestockTrendsViewModel } from "@/lib/types";

type RestockTrendsSectionProps = Readonly<{
  viewModel: RestockTrendsViewModel;
  className?: string;
}>;

export function RestockTrendsSection({
  viewModel,
  className,
}: RestockTrendsSectionProps) {
  if (viewModel.status === "insufficient") {
    return (
      <section
        aria-labelledby="restock-rhythm-heading"
        className={className}
      >
        <div className="max-w-2xl">
          <Badge
            variant="outline"
            className="border-matcha/25 bg-paper/60 text-matcha-deep"
          >
            Early observations
          </Badge>
          <h2
            id="restock-rhythm-heading"
            className="mt-4 font-display text-5xl leading-[0.95] font-semibold tracking-[-0.045em] text-matcha-deep sm:text-6xl"
          >
            Still learning the rhythm
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            MatchaMon needs a few more grouped restock events before showing a
            weekday pattern.
          </p>
        </div>

        <Card className="mt-8 gap-0 rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80">
          <CardContent className="grid gap-6 px-6 py-7 sm:grid-cols-[auto_1fr] sm:items-center sm:px-8 sm:py-8">
            <span
              aria-hidden="true"
              className="flex size-14 items-center justify-center rounded-3xl bg-matcha/10 text-matcha-deep"
            >
              <Activity className="size-6" strokeWidth={1.75} />
            </span>
            <div>
              <h3 className="font-display text-3xl leading-none font-semibold tracking-[-0.03em] text-matcha-deep">
                Not enough history yet.
              </h3>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                MatchaMon has observed {viewModel.totalEvents} restock event
                {viewModel.totalEvents === 1 ? "" : "s"} across {" "}
                {viewModel.observationWeeks} week
                {viewModel.observationWeeks === 1 ? "" : "s"}. The trend view
                will appear after at least {viewModel.minimumEvents} events;
                until then, MatchaMon won’t invent a pattern.
              </p>
              <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t border-border/70 pt-5">
                <div className="flex items-center gap-2">
                  <History
                    className="size-4 text-matcha"
                    aria-hidden="true"
                  />
                  <dt className="text-xs text-muted-foreground">
                    Observation span
                  </dt>
                  <dd className="text-xs font-semibold text-foreground">
                    {viewModel.observationWeeks} week
                    {viewModel.observationWeeks === 1 ? "" : "s"}
                  </dd>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarDays
                    className="size-4 text-matcha"
                    aria-hidden="true"
                  />
                  <dt className="text-xs text-muted-foreground">
                    Grouped events
                  </dt>
                  <dd className="text-xs font-semibold text-foreground">
                    {viewModel.totalEvents} of {viewModel.minimumEvents} needed
                  </dd>
                </div>
              </dl>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  const { restockPatternSummary, weekdayRestocks } = viewModel;

  return (
    <section
      aria-labelledby="restock-rhythm-heading"
      className={cn(className)}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <Badge
            variant="outline"
            className="border-matcha/25 bg-paper/60 text-matcha-deep"
          >
            {restockPatternSummary.observationWeeks}-week history
          </Badge>
          <h2
            id="restock-rhythm-heading"
            className="mt-4 font-display text-5xl leading-[0.95] font-semibold tracking-[-0.045em] text-matcha-deep sm:text-6xl"
          >
            Restock rhythm
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            A simple view of when grouped restock events appeared. It is
            useful context for checking the real shop, never a guarantee.
          </p>
        </div>
        <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-3">
          <MatchaMon
            state="searching"
            size={128}
            label="MatchaMon checking for a restock pattern"
            loop
            className="h-auto w-20 shrink-0 sm:w-28"
          />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="size-4 text-matcha" aria-hidden="true" />
            {restockPatternSummary.totalEvents} restock event
            {restockPatternSummary.totalEvents === 1 ? "" : "s"}
          </div>
        </div>
      </div>

      <div className="mt-8 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]">
        <Card className="min-w-0 gap-0 rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80">
          <CardHeader className="px-6 pt-6 pb-2 sm:px-8 sm:pt-8">
            <CardTitle className="font-display text-3xl tracking-[-0.03em] text-matcha-deep sm:text-4xl">
              Detections by weekday
            </CardTitle>
            <CardDescription className="max-w-xl leading-6">
              Counts represent grouped checks with one or more product
              restocks, not the number of individual products.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-3 pt-4 pb-6 sm:px-6 sm:pb-8">
            <RestockWeekdayChart data={weekdayRestocks} />
            <p className="px-3 text-xs leading-5 text-muted-foreground sm:px-2">
              {restockPatternSummary.mostActiveWeekday} is the busiest observed
              day so far; days without a bar had no detected restock events.
            </p>
          </CardContent>
        </Card>

        <PatternInsights summary={restockPatternSummary} />
      </div>
    </section>
  );
}
