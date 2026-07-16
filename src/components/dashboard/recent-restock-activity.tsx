import { Clock3, Layers3 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { RestockEventGroup } from "@/lib/types";

type RecentRestockActivityProps = Readonly<{
  events: readonly RestockEventGroup[];
}>;

export function RecentRestockActivity({
  events,
}: RecentRestockActivityProps) {
  const visibleEvents = events.slice(0, 5);

  return (
    <Card className="gap-0 overflow-hidden rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80">
      <CardContent className="p-0">
        <ol aria-label="Five most recent mock restock events">
          {visibleEvents.map((event, index) => {
            const productCount = event.productIds.length;

            return (
              <li
                key={event.id}
                className="grid gap-4 border-b border-border/70 px-6 py-6 last:border-b-0 sm:grid-cols-[9.5rem_1fr] sm:gap-7 sm:px-8"
              >
                <div>
                  <time
                    dateTime={event.detectedAt}
                    className="font-display text-2xl leading-none font-semibold text-matcha-deep"
                  >
                    {event.dateLabel}
                  </time>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                    {event.timeLabel}
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-2xl ${
                      index === 0
                        ? "bg-butter text-matcha-deep"
                        : "bg-matcha/10 text-matcha-deep"
                    }`}
                  >
                    <Layers3 className="size-4" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      Restock detected
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {productCount} product{productCount === 1 ? "" : "s"}
                      {" "}appeared available in the same mock check.
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
