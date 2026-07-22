import { ArrowUpRight, Leaf } from "lucide-react";

import { DashboardUnavailable } from "@/components/dashboard/dashboard-unavailable";
import { RecentRestockActivity } from "@/components/dashboard/recent-restock-activity";
import { RestockStatusSection } from "@/components/dashboard/restock-status-section";
import { RestockTrendsSection } from "@/components/dashboard/restock-trends-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { loadLiveDashboardData } from "@/db/dashboard";
import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";
import { createLiveDashboardViewModels } from "@/lib/dashboard/live-dashboard-view-model";

export const dynamic = "force-dynamic";

async function getDashboardViewModels() {
  try {
    return createLiveDashboardViewModels(await loadLiveDashboardData());
  } catch (error) {
    console.error("Failed to load the live MatchaMon dashboard.", error);
    return null;
  }
}

export default async function Home() {
  const dashboard = await getDashboardViewModels();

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
                Hourly Marukyu Koyamaen availability monitoring
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full border-matcha/25 bg-paper/70 px-4 text-matcha-deep shadow-none hover:bg-paper"
          >
            <a
              href={MARUKYU_KOYAMAEN_CATALOG_URL}
              target="_blank"
              rel="noreferrer"
            >
              <span className="hidden sm:inline">Official catalog</span>
              <span className="sm:hidden">Catalog</span>
              <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <section className="mx-auto max-w-4xl text-center">
          <Badge
            variant="outline"
            className="mb-5 border-matcha/25 bg-paper/60 px-3 py-1 text-[0.68rem] font-semibold tracking-[0.18em] text-matcha-deep uppercase"
          >
            Live hourly monitoring
          </Badge>
          <h1 className="font-display text-[clamp(3.35rem,9vw,7.4rem)] leading-[0.87] font-semibold tracking-[-0.06em] text-matcha-deep">
            One glance, then straight to the tea shop.
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            A simple shop-level signal for Marukyu Koyamaen matcha
            availability and restock rhythm.
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Checks run about once an hour and can be delayed. Always confirm
            availability on the official catalog before ordering.
          </p>
        </section>

        {dashboard ? (
          <>
            <RestockStatusSection
              viewModel={dashboard.status}
              className="mt-12 lg:mt-16"
            />

            <Separator className="my-16 bg-border/70 sm:my-20" />

            <RestockTrendsSection viewModel={dashboard.trends} />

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
                  A growing restock history
                </h2>
                <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
                  Each row groups the products that changed from sold out to
                  available during one monitoring check—without turning the
                  dashboard into a full inventory grid.
                </p>
              </div>

              <RecentRestockActivity events={dashboard.recentRestocks} />
            </section>
          </>
        ) : (
          <DashboardUnavailable className="mt-12 lg:mt-16" />
        )}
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
