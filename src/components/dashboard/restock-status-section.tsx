import {
  ArrowUpRight,
  BellRing,
  Clock3,
  Radio,
  Search,
  TriangleAlert,
} from "lucide-react";

import { MatchaMon, type MatchaMonState } from "@/components/matchamon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { RestockStatusViewModel } from "@/lib/types";
import { cn } from "@/lib/utils";

type RestockStatusSectionProps = Readonly<{
  viewModel: RestockStatusViewModel;
  className?: string;
}>;

const productNameFormatter = new Intl.ListFormat("en", {
  style: "long",
  type: "conjunction",
});

export function RestockStatusSection({
  viewModel,
  className,
}: RestockStatusSectionProps) {
  const {
    catalogUrl,
    checkStatus,
    counts,
    lastCheckedAt,
    lastCheckedLabel,
    lastKnownStatus,
    lastSuccessfulCheckAt,
    lastSuccessfulCheckLabel,
    restockOverview,
  } = viewModel;
  const isUninitialized = checkStatus === "uninitialized";
  const isChecking = checkStatus === "checking";
  const hasError = checkStatus === "error";
  const isStale = isChecking || hasError;
  const hasKnownAvailability = lastKnownStatus !== null && counts !== null;
  const anythingAvailable = lastKnownStatus === "available";
  const availableCount = counts?.availableCount ?? 0;
  const latestRestockedProductNames = productNameFormatter.format(
    restockOverview.latestProducts.map((product) => product.name),
  );

  const mascotState: MatchaMonState = isChecking
    ? "searching"
    : hasError
      ? "error"
      : restockOverview.detectedToday
        ? "restocked"
        : "idle";

  const mascotLabel = isUninitialized
    ? "MatchaMon waiting for the first catalog check"
    : isChecking
      ? "MatchaMon checking the tea catalog"
      : hasError
        ? "MatchaMon reacting to a failed catalog check"
        : restockOverview.detectedToday
          ? "MatchaMon celebrating today's restock"
          : "MatchaMon waiting for the next restock";

  const restockHeadline = isUninitialized
    ? "Waiting for the first signal."
    : isChecking
      ? "Checking the tea shop..."
      : hasError
        ? "The latest check didn’t finish."
        : restockOverview.detectedToday
          ? "A restock was spotted today."
          : "No restock spotted today.";

  const restockDescription = isUninitialized
    ? "Automatic monitoring is ready. The first successful check will establish the availability baseline."
    : isChecking
      ? "MatchaMon is looking for an availability change in the live catalog."
      : hasError
        ? "MatchaMon couldn’t refresh the catalog, so the last trusted availability remains visible."
        : restockOverview.detectedToday
          ? latestRestockedProductNames
            ? `${latestRestockedProductNames} appeared available during a monitoring check today.`
            : "One or more products appeared available during a monitoring check today."
          : "MatchaMon has not observed a sold-out-to-available change today.";

  const restockTime = isUninitialized ? (
    <span>First automatic check is pending</span>
  ) : hasError ? (
    lastSuccessfulCheckAt && lastSuccessfulCheckLabel ? (
      <time dateTime={lastSuccessfulCheckAt}>
        Last successful check {lastSuccessfulCheckLabel}
      </time>
    ) : (
      <span>No successful check yet</span>
    )
  ) : isChecking ? (
    lastSuccessfulCheckAt && lastSuccessfulCheckLabel ? (
      <time dateTime={lastSuccessfulCheckAt}>
        Last completed check {lastSuccessfulCheckLabel}
      </time>
    ) : (
      <span>No completed check yet</span>
    )
  ) : restockOverview.lastDetectedAt &&
    restockOverview.lastDetectedLabel ? (
    <time dateTime={restockOverview.lastDetectedAt}>
      Last detected {restockOverview.lastDetectedLabel}
    </time>
  ) : (
    <span>No restock has been detected yet</span>
  );

  const availabilityHeadline = isUninitialized
    ? "No availability reading yet."
    : !hasKnownAvailability
      ? "No trusted availability yet."
      : isStale
        ? anythingAvailable
          ? "Last known: something was available."
          : "Last known: everything was sold out."
        : anythingAvailable
          ? "Something appears available now."
          : "Nothing appears available right now.";

  const availabilityDescription = isUninitialized
    ? "The dashboard will show aggregate availability after the first successful catalog check."
    : !hasKnownAvailability
      ? "The latest attempt failed before MatchaMon could establish a trustworthy baseline."
      : isStale
        ? anythingAvailable
          ? `${availableCount} of ${counts.productCount} catalog products were available at the last successful check.`
          : `All ${counts.productCount} catalog products appeared sold out at the last successful check.`
        : anythingAvailable
          ? `${availableCount} of ${counts.productCount} catalog products were available at the latest check.`
          : `All ${counts.productCount} catalog products appeared sold out at the latest check.`;

  const statusTone = isUninitialized
    ? "bg-butter/22 text-matcha-deep"
    : hasError
      ? "bg-blush/22 text-charcoal"
      : isChecking
        ? "bg-butter/22 text-matcha-deep"
        : anythingAvailable
          ? "bg-matcha/12 text-matcha-deep"
          : "bg-blush/22 text-charcoal";

  const statusDot = isUninitialized
    ? "bg-butter"
    : hasError
      ? "bg-blush"
      : isChecking
        ? "bg-butter"
        : anythingAvailable
          ? "bg-matcha"
          : "bg-blush";

  const restockBadgeTone = hasError
    ? "border-blush/45 bg-blush/12 text-paper/85"
    : isChecking || restockOverview.detectedToday
      ? "border-butter/60 bg-butter/18 text-butter"
      : "border-paper/20 bg-paper/8 text-paper/75";

  const restockIconTone = hasError
    ? "bg-blush text-charcoal"
    : isChecking || restockOverview.detectedToday
      ? "bg-butter text-matcha-deep"
      : "bg-paper/12 text-paper/70";

  const ctaLabel = isUninitialized || isStale
    ? "Open the official catalog"
    : anythingAvailable
      ? "Shop the official catalog"
      : "Check the official catalog";

  const availabilityLabel = isUninitialized
    ? "Awaiting first check"
    : !hasKnownAvailability
      ? "Status unavailable"
      : isStale
        ? anythingAvailable
          ? `${availableCount} last known available`
          : "Last known sold out"
        : anythingAvailable
          ? `${availableCount} available now`
          : "Sold out at latest check";

  const restockCountLabel = isUninitialized
    ? "Awaiting baseline"
    : isChecking
      ? "Checking now"
      : hasError
        ? "Latest check failed"
        : `${restockOverview.eventsToday} event${
            restockOverview.eventsToday === 1 ? "" : "s"
          }`;

  const statusAriaLabel = isUninitialized
    ? "Availability status: awaiting the first successful check"
    : !hasKnownAvailability
      ? "Availability status: no trusted result"
      : isStale
        ? `Last known availability: ${
            anythingAvailable
              ? "something was available"
              : "everything was sold out"
          }`
        : anythingAvailable
          ? "Current availability: something appears available"
          : "Current availability: everything appears sold out";

  const signalAriaLabel = isUninitialized
    ? "Restock signal: awaiting the first check"
    : isChecking
      ? "Restock signal: catalog check in progress"
      : hasError
        ? "Restock signal: latest catalog check failed"
        : restockOverview.detectedToday
          ? "Restock signal: restock detected today"
          : "Restock signal: no restock detected today";

  const restockIcon = isChecking ? (
    <Search className="size-5" strokeWidth={1.75} aria-hidden="true" />
  ) : hasError ? (
    <TriangleAlert
      className="size-5"
      strokeWidth={1.75}
      aria-hidden="true"
    />
  ) : restockOverview.detectedToday ? (
    <BellRing className="size-5" strokeWidth={1.75} aria-hidden="true" />
  ) : (
    <Radio className="size-5" strokeWidth={1.75} aria-hidden="true" />
  );

  const summaryTimeLabel = isUninitialized
    ? "Latest check"
    : hasError
      ? "Last successful"
      : isChecking
        ? "Last completed"
        : "Latest check";
  const summaryTimeValue = isUninitialized
    ? "Pending"
    : hasError || isChecking
      ? (lastSuccessfulCheckLabel ?? "None yet")
      : (lastCheckedLabel ?? "Pending");
  const summaryTimeAt =
    hasError || isChecking ? lastSuccessfulCheckAt : lastCheckedAt;

  return (
    <section
      aria-label="Restock and availability signals"
      className={cn(
        "grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6",
        className,
      )}
    >
      <Card
        aria-label={signalAriaLabel}
        className="gap-0 overflow-hidden rounded-[2rem] border-0 bg-matcha-deep py-0 text-paper shadow-[0_24px_70px_rgba(72,88,58,0.16)] ring-0"
      >
        <CardHeader className="px-6 pt-6 pb-4 sm:px-8 sm:pt-8">
          <div className="flex items-center justify-between gap-4">
            <Badge
              variant="outline"
              className={`h-7 rounded-full px-3 font-semibold ${restockBadgeTone}`}
            >
              {isUninitialized
                ? "Monitoring is ready"
                : isChecking
                  ? "Checking now"
                  : hasError
                    ? "Latest check failed"
                    : "Today’s restock signal"}
            </Badge>
            <span
              aria-hidden="true"
              className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${restockIconTone}`}
            >
              {restockIcon}
            </span>
          </div>
        </CardHeader>
        <CardContent className="relative flex flex-1 flex-col px-6 pt-2 pb-6 sm:px-8 sm:pb-8">
          <div className="relative z-20 flex h-full max-w-60 flex-col sm:max-w-[calc(100%-10rem)] lg:max-w-[calc(100%-7rem)] xl:max-w-[21rem]">
            <h2 className="font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-paper sm:text-5xl">
              {restockHeadline}
            </h2>
            <p className="mt-4 text-sm leading-6 text-paper/70 sm:text-base sm:leading-7">
              {restockDescription}
            </p>
            <div className="mt-auto pt-8">
              <Button
                asChild
                size="lg"
                className="h-11 rounded-full bg-butter px-5 text-matcha-deep hover:bg-butter/90"
              >
                <a href={catalogUrl} target="_blank" rel="noreferrer">
                  {ctaLabel}
                  <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-5 bottom-14 z-10 w-28 sm:right-1 sm:w-36 lg:-right-2 lg:w-28 xl:right-4 xl:bottom-[3.25rem] xl:w-44">
            <MatchaMon
              state={mascotState}
              size={208}
              label={mascotLabel}
              loop
              className="h-auto w-full drop-shadow-[0_16px_28px_rgba(24,31,18,0.18)]"
            />
          </div>
          <div className="relative z-20 mt-6 flex items-center gap-2 border-t border-paper/15 pt-4 text-xs text-paper/60">
            <Clock3 className="size-3.5" aria-hidden="true" />
            {restockTime}
          </div>
        </CardContent>
      </Card>

      <Card
        aria-label={statusAriaLabel}
        className="gap-0 rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80"
      >
        <CardHeader className="px-6 pt-6 pb-4 sm:px-8 sm:pt-8">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`flex size-10 items-center justify-center rounded-2xl ${statusTone}`}
            >
              <Radio className="size-5" strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-matcha uppercase">
                {isUninitialized
                  ? "Availability baseline"
                  : isStale
                    ? "Last known availability"
                    : "Current availability"}
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${statusDot}`}
                />
                {availabilityLabel}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-6 pt-2 pb-6 sm:px-8 sm:pb-8">
          <h2 className="font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-matcha-deep sm:text-5xl">
            {availabilityHeadline}
          </h2>
          <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            {availabilityDescription}
          </p>

          <Separator className="my-7 bg-border/75" />

          <dl className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3">
            <div>
              <dt className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                {summaryTimeLabel}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {summaryTimeAt ? (
                  <time dateTime={summaryTimeAt}>{summaryTimeValue}</time>
                ) : (
                  summaryTimeValue
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Restocks today
              </dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {restockCountLabel}
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Catalog scope
              </dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {counts ? `${counts.productCount} teas` : "Pending"}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </section>
  );
}
