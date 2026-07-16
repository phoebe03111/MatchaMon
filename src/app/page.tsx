import {
  Activity,
  ArrowUpRight,
  BellRing,
  Clock3,
  Leaf,
  Radio,
} from "lucide-react";

import { PatternInsights } from "@/components/dashboard/pattern-insights";
import { RecentRestockActivity } from "@/components/dashboard/recent-restock-activity";
import { RestockWeekdayChart } from "@/components/dashboard/restock-weekday-chart";
import {
  MatchaMon,
  type MatchaMonState,
} from "@/components/matchamon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  MOCK_CATALOG_URL,
  MOCK_LAST_CHECKED_AT,
  MOCK_LAST_CHECKED_LABEL,
  mockProducts,
  mockRestockEvents,
  mockRestockOverview,
  mockRestockPatternSummary,
  mockWeekdayRestocks,
} from "@/lib/mock-data";

export default function Home() {
  const availableProductCount = mockProducts.filter(
    (product) => product.status === "in_stock",
  ).length;
  const anythingAvailable = availableProductCount > 0;
  const mascotState: MatchaMonState = mockRestockOverview.detectedToday
    ? "restocked"
    : "idle";
  const mascotLabel = mockRestockOverview.detectedToday
    ? "MatchaMon celebrating today's mock restock"
    : "MatchaMon waiting for the next mock restock";

  const restockHeadline = mockRestockOverview.detectedToday
    ? "A restock was spotted today."
    : "No restock spotted today.";
  const availabilityHeadline = anythingAvailable
    ? "Something appears available now."
    : "Nothing appears available right now.";

  const restockDescription = mockRestockOverview.detectedToday
    ? `${mockRestockOverview.productsDetected} Principal Matcha products appeared during the latest mock restock event.`
    : "MatchaMon has not observed a mock restock event today.";

  const restockTime =
    mockRestockOverview.lastDetectedAt &&
    mockRestockOverview.lastDetectedLabel ? (
      <time dateTime={mockRestockOverview.lastDetectedAt}>
        Last detected {mockRestockOverview.lastDetectedLabel}
      </time>
    ) : (
      <span>No restock has been detected yet</span>
    );

  const availabilityDescription = anythingAvailable
    ? `${availableProductCount} of ${mockProducts.length} watched products were available at the last mock check.`
    : `All ${mockProducts.length} watched products appeared sold out at the last mock check.`;

  const statusTone = anythingAvailable
    ? "bg-matcha/12 text-matcha-deep"
    : "bg-blush/22 text-charcoal";

  const statusDot = anythingAvailable ? "bg-matcha" : "bg-blush";

  const restockBadgeTone = mockRestockOverview.detectedToday
    ? "border-butter/60 bg-butter/18 text-butter"
    : "border-paper/20 bg-paper/8 text-paper/75";

  const restockIconTone = mockRestockOverview.detectedToday
    ? "bg-butter text-matcha-deep"
    : "bg-paper/12 text-paper/70";

  const ctaLabel = anythingAvailable
    ? "Shop the official catalog"
    : "Check the official catalog";

  const availabilityLabel = anythingAvailable
    ? `${availableProductCount} available now`
    : "Sold out at last check";

  const restockCountLabel = `${mockRestockOverview.eventsToday} mock event${
    mockRestockOverview.eventsToday === 1 ? "" : "s"
  }`;

  const catalogScopeLabel = `${mockProducts.length} teas`;

  const statusAriaLabel = anythingAvailable
    ? "Mock status: products appear available"
    : "Mock status: all products appear sold out";

  const signalAriaLabel = mockRestockOverview.detectedToday
    ? "Mock signal: restock detected today"
    : "Mock signal: no restock detected today";

  const restockIcon = mockRestockOverview.detectedToday ? (
    <BellRing className="size-5" strokeWidth={1.75} aria-hidden="true" />
  ) : (
    <Radio className="size-5" strokeWidth={1.75} aria-hidden="true" />
  );

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-background text-foreground">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_7%_4%,rgba(233,213,143,0.38),transparent_25%),radial-gradient(circle_at_96%_25%,rgba(216,180,166,0.25),transparent_22%)]"
      />
      <div
        aria-hidden="true"
        className="absolute -left-32 top-[28rem] -z-10 size-80 rounded-full border border-matcha/10 sm:size-[28rem]"
      />

      <header className="border-b border-border/70 bg-cream/65 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-matcha-deep text-paper"
            >
              <Leaf className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-2xl leading-none font-semibold tracking-[-0.025em] text-matcha-deep">
                MatchaMon
              </p>
              <p className="mt-1 hidden truncate text-xs text-muted-foreground sm:block">
                Marukyu Koyamaen restock tracking and alerts
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full border-matcha/25 bg-paper/70 px-4 text-matcha-deep shadow-none hover:bg-paper"
          >
            <a href={MOCK_CATALOG_URL} target="_blank" rel="noreferrer">
              <span className="hidden sm:inline">Official catalog</span>
              <span className="sm:hidden">Catalog</span>
              <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <section className="mx-auto max-w-4xl text-center">
          <div>
            <Badge
              variant="outline"
              className="mb-5 border-matcha/25 bg-paper/60 px-3 py-1 text-[0.68rem] font-semibold tracking-[0.18em] text-matcha-deep uppercase"
            >
              Mock dashboard preview
            </Badge>
            <h1 className="font-display text-[clamp(3.35rem,9vw,7.4rem)] leading-[0.87] font-semibold tracking-[-0.06em] text-matcha-deep">
              One glance, then straight to the tea shop.
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Marukyu Koyamaen restock tracking and alerts
            </p>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              This interface currently uses fictional availability data. No
              live stock checks are running yet.
            </p>
          </div>
        </section>

        <section
          aria-label="Mock restock and availability signals"
          className="mt-12 grid gap-5 lg:mt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6"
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
                  Today&apos;s restock signal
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
                    <a
                      href={MOCK_CATALOG_URL}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {ctaLabel}
                      <ArrowUpRight
                        data-icon="inline-end"
                        aria-hidden="true"
                      />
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
                    Current availability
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
                    Last mock check
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    <time dateTime={MOCK_LAST_CHECKED_AT}>
                      {MOCK_LAST_CHECKED_LABEL}
                    </time>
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
                    {catalogScopeLabel}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </section>

        <Separator className="my-16 bg-border/70 sm:my-20" />

        <section aria-labelledby="restock-rhythm-heading">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <Badge
                variant="outline"
                className="border-matcha/25 bg-paper/60 text-matcha-deep"
              >
                Six-week mock sample
              </Badge>
              <h2
                id="restock-rhythm-heading"
                className="mt-4 font-display text-5xl leading-[0.95] font-semibold tracking-[-0.045em] text-matcha-deep sm:text-6xl"
              >
                Restock rhythm
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
                A simple view of when grouped restock events appeared—useful
                context for checking the real shop, never a guarantee.
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Activity className="size-4 text-matcha" aria-hidden="true" />
              {mockRestockPatternSummary.totalEvents} grouped mock events
            </div>
          </div>

          <div className="mt-8 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]">
            <Card className="min-w-0 gap-0 rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80">
              <CardHeader className="px-6 pt-6 pb-2 sm:px-8 sm:pt-8">
                <CardTitle className="font-display text-3xl tracking-[-0.03em] text-matcha-deep sm:text-4xl">
                  Detections by weekday
                </CardTitle>
                <CardDescription className="max-w-xl leading-6">
                  Counts represent grouped mock restock events, not individual
                  products.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-3 pt-4 pb-6 sm:px-6 sm:pb-8">
                <RestockWeekdayChart data={mockWeekdayRestocks} />
                <p className="px-3 text-xs leading-5 text-muted-foreground sm:px-2">
                  Tuesday is the busiest day in this fictional sample; days
                  without a bar had no observed mock events.
                </p>
              </CardContent>
            </Card>

            <PatternInsights summary={mockRestockPatternSummary} />
          </div>
        </section>

        <Separator className="my-16 bg-border/70 sm:my-20" />

        <section aria-labelledby="recent-activity-heading">
          <div className="mb-8 max-w-2xl">
            <Badge
              variant="outline"
              className="border-matcha/25 bg-paper/60 text-matcha-deep"
            >
              Recent activity
            </Badge>
            <h2
              id="recent-activity-heading"
              className="mt-4 font-display text-5xl leading-[0.95] font-semibold tracking-[-0.045em] text-matcha-deep sm:text-6xl"
            >
              A short restock history
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              Each row combines products discovered in the same monitoring run
              into one event, keeping the dashboard focused on the shop-level
              signal.
            </p>
          </div>

          <RecentRestockActivity events={mockRestockEvents} />
        </section>
      </main>

      <footer className="border-t border-border/70 px-5 py-8 sm:px-8 lg:px-10">
        <p className="mx-auto max-w-7xl text-xs leading-5 text-muted-foreground sm:text-sm sm:leading-6">
          MatchaMon is an independent project and is not affiliated with or
          endorsed by Marukyu Koyamaen.
        </p>
      </footer>
    </div>
  );
}
