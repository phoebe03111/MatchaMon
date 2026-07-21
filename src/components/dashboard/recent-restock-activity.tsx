import { Clock3, History, Layers3 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { RestockEventGroup } from "@/lib/types";

type RecentRestockActivityProps = Readonly<{
  events: readonly RestockEventGroup[];
}>;

export function RecentRestockActivity({
  events,
}: RecentRestockActivityProps) {
  const visibleEvents = events.slice(0, 5);

  if (visibleEvents.length === 0) {
    return (
      <Card className="gap-0 rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80">
        <CardContent className="grid gap-5 px-6 py-8 sm:grid-cols-[auto_1fr] sm:items-center sm:px-8">
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-3xl bg-matcha/10 text-matcha-deep"
          >
            <History className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <h3 className="font-display text-3xl leading-none font-semibold tracking-[-0.03em] text-matcha-deep">
              No restock events yet.
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              The availability baseline is ready. MatchaMon is waiting to
              observe the first sold-out-to-available transition.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80">
      <CardContent className="p-0">
        <ol aria-label="Five most recent restock events">
          {visibleEvents.map((event, index) => {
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
                      The catalog changed from fully sold out to at least one
                      available product during this check.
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
