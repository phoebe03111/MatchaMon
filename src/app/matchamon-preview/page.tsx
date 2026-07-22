import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FlaskConical } from "lucide-react";

import { RecentRestockActivity } from "@/components/dashboard/recent-restock-activity";
import { RestockStatusSection } from "@/components/dashboard/restock-status-section";
import { RestockTrendsSection } from "@/components/dashboard/restock-trends-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  dashboardPreviewScenarios,
  dashboardStatusScenarios,
  insufficientHistoryViewModel,
  isDashboardPreviewScenarioKey,
} from "@/lib/dashboard-preview-data";
import { mockRestockEvents } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Dashboard state preview · MatchaMon",
  robots: {
    index: false,
    follow: false,
  },
};

type MatchaMonPreviewPageProps = Readonly<{
  searchParams: Promise<{
    scenario?: string;
  }>;
}>;

export default async function MatchaMonPreviewPage({
  searchParams,
}: MatchaMonPreviewPageProps) {
  const requestedScenario = (await searchParams).scenario;
  const selectedKey = isDashboardPreviewScenarioKey(requestedScenario)
    ? requestedScenario
    : "restocked";
  const selectedScenario = dashboardPreviewScenarios.find(
    (scenario) => scenario.key === selectedKey,
  );

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b border-border/70 bg-paper/55">
        <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-3 rounded-full text-muted-foreground hover:text-matcha-deep"
          >
            <Link href="/">
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Back to dashboard
            </Link>
          </Button>

          <div className="mt-7 max-w-3xl">
            <Badge
              variant="outline"
              className="border-matcha/25 bg-paper text-matcha-deep"
            >
              <FlaskConical aria-hidden="true" />
              Developer preview
            </Badge>
            <h1 className="mt-4 font-display text-5xl leading-[0.95] font-semibold tracking-[-0.045em] text-matcha-deep sm:text-6xl">
              Dashboard states
            </h1>
            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              Inspect realistic UI states without changing the public dashboard
              or waiting for a live catalog check.
            </p>
          </div>

          <nav
            aria-label="Dashboard preview scenarios"
            className="mt-7 flex flex-wrap gap-2"
          >
            {dashboardPreviewScenarios.map((scenario) => {
              const isSelected = scenario.key === selectedKey;

              return (
                <Button
                  key={scenario.key}
                  asChild
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  className="rounded-full"
                >
                  <Link
                    href={{
                      pathname: "/matchamon-preview",
                      query: { scenario: scenario.key },
                    }}
                    aria-current={isSelected ? "page" : undefined}
                  >
                    {scenario.label}
                  </Link>
                </Button>
              );
            })}
          </nav>

          <p className="mt-4 text-sm text-muted-foreground">
            {selectedScenario?.description}
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-10">
        {selectedKey === "insufficient-history" ? (
          <RestockTrendsSection viewModel={insufficientHistoryViewModel} />
        ) : (
          <RestockStatusSection
            viewModel={dashboardStatusScenarios[selectedKey]}
          />
        )}

        {selectedKey === "restocked" ? (
          <section aria-labelledby="preview-recent-restocks" className="mt-12">
            <h2
              id="preview-recent-restocks"
              className="mb-6 font-display text-4xl font-semibold tracking-[-0.035em] text-matcha-deep"
            >
              Recent restock activity
            </h2>
            <RecentRestockActivity events={mockRestockEvents} />
          </section>
        ) : null}

        <Separator className="mt-12 bg-border/70" />
        <p className="mt-5 text-xs leading-5 text-muted-foreground">
          Preview-only controls. These scenario choices are not part of the
          public MatchaMon experience.
        </p>
      </main>
    </div>
  );
}
