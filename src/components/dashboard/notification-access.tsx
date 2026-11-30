import { BellRing } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type NotificationAccessProps = Readonly<{
  className?: string;
}>;

export function NotificationAccess({ className }: NotificationAccessProps) {
  return (
    <section
      aria-labelledby="notification-access-heading"
      className={cn(className)}
    >
      <Card className="rounded-[2rem] border-0 bg-paper/82 py-0 shadow-none ring-1 ring-border/80">
        <CardContent className="grid gap-9 px-6 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-14 lg:px-10">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-matcha/12 text-matcha-deep"
              >
                <BellRing className="size-5" strokeWidth={1.75} />
              </span>
              <Badge
                variant="outline"
                className="border-matcha/25 bg-paper/60 text-matcha-deep"
              >
                Push notifications
              </Badge>
              <Badge
                variant="outline"
                className="border-butter/70 bg-butter/22 text-matcha-deep"
              >
                Paused
              </Badge>
            </div>
            <h2
              id="notification-access-heading"
              className="mt-5 font-display text-3xl leading-[0.98] font-semibold tracking-[-0.04em] text-matcha-deep sm:text-4xl"
            >
              Restock alerts, straight to your phone.
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              While monitoring was live, MatchaMon pushed an alert the moment a
              sold-out tea came back, so there was no need to keep the
              dashboard open. Alerts reached a single test device, and they
              will return if the store shows stock publicly again.
            </p>
          </div>

          <figure className="mx-auto w-full max-w-72 lg:mx-0">
            <div className="overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-border/80 shadow-[0_18px_45px_rgba(72,88,58,0.14)]">
              <Image
                src="/restock-alerts-screenshot.png"
                alt="A phone showing four MatchaMon restock alerts, each listing the teas that came back in stock on a given day."
                width={640}
                height={869}
                sizes="18rem"
                className="h-auto w-full"
              />
            </div>
            <figcaption className="mt-3 text-center text-xs leading-5 text-muted-foreground lg:text-left">
              Real alerts from when monitoring was live.
            </figcaption>
          </figure>
        </CardContent>
      </Card>
    </section>
  );
}
