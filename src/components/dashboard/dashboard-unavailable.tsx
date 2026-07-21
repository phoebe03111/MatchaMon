import { ArrowUpRight, TriangleAlert } from "lucide-react";

import { MatchaMon } from "@/components/matchamon";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MARUKYU_KOYAMAEN_CATALOG_URL } from "@/lib/catalog/constants";
import { cn } from "@/lib/utils";

type DashboardUnavailableProps = Readonly<{
  className?: string;
}>;

export function DashboardUnavailable({
  className,
}: DashboardUnavailableProps) {
  return (
    <section
      aria-labelledby="dashboard-unavailable-heading"
      className={cn(className)}
    >
      <Card className="overflow-hidden rounded-[2rem] border-0 bg-matcha-deep py-0 text-paper shadow-[0_24px_70px_rgba(72,88,58,0.16)] ring-0">
        <CardContent className="relative grid min-h-96 gap-8 px-6 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-center lg:px-10">
          <div className="relative z-10 max-w-2xl">
            <span className="flex w-fit items-center gap-2 rounded-full border border-blush/45 bg-blush/12 px-3 py-1 text-xs font-semibold text-paper/85">
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              Dashboard data unavailable
            </span>
            <h2
              id="dashboard-unavailable-heading"
              className="mt-5 font-display text-5xl leading-[0.94] font-semibold tracking-[-0.045em] text-paper sm:text-6xl"
            >
              MatchaMon lost the trail.
            </h2>
            <p className="mt-5 max-w-xl text-sm leading-6 text-paper/70 sm:text-base sm:leading-7">
              The monitoring history could not be loaded right now. The
              official catalog still has the freshest source-of-truth status.
            </p>
            <Button
              asChild
              size="lg"
              className="mt-7 rounded-full bg-butter px-5 text-matcha-deep hover:bg-butter/90"
            >
              <a
                href={MARUKYU_KOYAMAEN_CATALOG_URL}
                target="_blank"
                rel="noreferrer"
              >
                Open the official catalog
                <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
              </a>
            </Button>
          </div>
          <MatchaMon
            state="error"
            size={240}
            label="MatchaMon reacting to unavailable dashboard data"
            loop
            className="pointer-events-none mx-auto h-auto w-48 drop-shadow-[0_18px_32px_rgba(24,31,18,0.2)] lg:w-60"
          />
        </CardContent>
      </Card>
    </section>
  );
}
