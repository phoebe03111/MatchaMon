# MatchaMon

> A small, cheerful restock monitor for Marukyu Koyamaen matcha.

[View the dashboard](https://matcha-mon.vercel.app) (shows the last trusted data; scheduled monitoring is currently paused, see [Project Status](#project-status))

After getting hooked on matcha, I found myself constantly checking Marukyu Koyamaen, one of my favorite matcha producers, only to find that many products were almost always sold out. I wanted a better way to know when something came back in stock, and I was curious whether the store's restock patterns followed any kind of rhythm.

So I built MatchaMon: a small web app that tracks Marukyu Koyamaen's inventory changes and turns restocking into something easier (and a little more fun) to follow.

The app features:

- 🍵 A responsive Next.js dashboard with an animated matcha mascot
- 🔍 Browser-based inventory monitoring on an hourly schedule
- 📦 Product-level restock and availability change detection
- 📈 Historical restock trend tracking
- 🔔 Personal Pushover notifications for restock alerts

Built out of curiosity, caffeine, and a little too much matcha obsession.

<p align="center">
  <img src="public/restock-alerts-screenshot.png" width="280" alt="A phone showing four MatchaMon restock alerts, each listing the teas that came back in stock on a given day." />
  <br />
  <sub>Real Pushover restock alerts from when monitoring was live.</sub>
</p>

## Project Status

**Scheduled monitoring is paused.** MatchaMon tracked the live catalog until the store stopped showing stock status to logged-out visitors. Today the 11 catalog cards carry no in-stock or sold-out marker unless you are signed in, while the same pages showed one earlier.

I confirmed this by loading the catalog in a logged-out browser and comparing it with the signed-in view. I could not find an official announcement, and I do not know the exact date of the change, so treat the cause as my best explanation rather than a confirmed fact.

The monitor reacted the way it was designed to: the parser refuses to guess, records a failed check, and leaves the last trusted state untouched. It did not report fake availability. I did not automate a signed-in session, because that would mean handling store credentials and working around the shop's own access rules. The code, tests, and architecture are unchanged, and the pipeline would work with any source that exposes stock publicly.

## Highlights

- Provides a clear shop-level status signal (**restocked**, **quiet**, **checking**, or **unavailable**) with an animated SVG mascot that reflects the monitor's live state.
- Detects newly available products during restocks and links directly to their official product pages.
- Generates weekday patterns and recent activity insights based on real inventory observations.
- Sends Pushover alerts only for meaningful `sold_out → available` transitions, with support for personal product exclusions.
- Separates failed checks, trusted inventory state, restock events, and notification delivery attempts for easier monitoring and debugging.

## The Monitoring Experiment

The most interesting part of this project was not the dashboard. It was getting a trustworthy signal from the source site.

The first checker used a normal HTTP request and Cheerio. It worked against a saved catalog page, but the production request was intercepted by Cloudflare. A local Playwright browser confirmed that the catalog itself was still reachable, although it sometimes required a human security check. The first remote Browserless attempt hit the same challenge. Browserless stealth mode finally rendered the real catalog successfully: 11 products, with individual availability states that matched the site.

I kept the useful part of the original approach. Playwright handles the browser session, then Cheerio parses the rendered HTML deterministically. MatchaMon does not use a residential proxy or automatic CAPTCHA solving; if the source cannot be trusted, the check fails visibly and the last known-good state stays intact.

That try-and-error shaped the rest of the architecture: external services are allowed to fail, but a failure should never silently become fake availability data.

The full story, with commits for each attempt, is in [Case study: getting a trustworthy signal from a protected store page](docs/case-study-reaching-the-catalog.md).

## How It Works

```mermaid
flowchart LR
  A[GitHub Actions<br/>hourly schedule] --> B[Protected Next.js<br/>monitor endpoint]
  B --> C[Browserless stealth<br/>Playwright session]
  C --> D[Marukyu Koyamaen<br/>official catalog]
  C --> E[Cheerio parser<br/>product snapshots]
  E --> F[(Supabase Postgres)]
  F --> G[Live Next.js<br/>dashboard]
  F --> H[Notification<br/>outbox]
  H --> I[Pushover<br/>iPhone alert]
```

Every successful check is compared with the previous trusted snapshot:

- The first product snapshot creates a baseline and sends no false alerts.
- Only a known product changing from `sold_out` to `available` creates a restock event.
- Multiple products changing in one check are grouped into one event.
- A failed or unknown check is recorded without overwriting trusted product state.
- An advisory database lock serializes overlapping checks.
- The restock event and notification outbox row are committed together.
- Pushover is called only after that transaction succeeds, so notification downtime cannot erase monitoring data.

Two products outside my personal budget still remain in the history but do not trigger a push notification. This keeps monitoring truth separate from notification preference. It was a tiny decision that made the data model much cleaner.

## Engineering Practices

- Unit tests for the parser, state transitions, and notification outbox (Vitest).
- `scripts/verify.sh` runs typecheck, lint, tests, and change-size guards in one command; add `--full` to include the production build.
- `AGENTS.md` documents the commands and architecture rules for AI coding assistants (`CLAUDE.md` imports it), so AI-assisted changes go through the same verification gate.

## Tech Stack

| Area                          | Tools                                                               |
| ----------------------------- | ------------------------------------------------------------------- |
| UI                            | Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, Radix UI |
| Motion and data visualization | Motion, inline SVG, Recharts                                        |
| Monitoring                    | Playwright Core, Browserless stealth, Cheerio                       |
| Data                          | Supabase Postgres, Drizzle ORM                                      |
| Automation and hosting        | GitHub Actions, Vercel                                              |
| Notifications                 | Pushover Message API                                                |
| Quality                       | Vitest, ESLint, strict TypeScript                                   |

## Data Model

The server-side schema uses six Row Level Security-enabled tables with no browser-facing policies:

- `catalog_check_runs` records every successful and failed check.
- `catalog_product_states` holds the latest trusted state for each product.
- `catalog_state` provides the current shop-level dashboard snapshot.
- `stock_events` records grouped restock and sold-out transitions.
- `stock_event_products` snapshots the products attached to each restock.
- `notification_deliveries` tracks queued, sent, failed, retried, and skipped Pushover deliveries.

## Running Locally

Requirements:

- Node.js 20.9 or newer
- npm 10 or newer

Install dependencies, create a local environment file, and start the app:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The [`/matchamon-preview`](http://localhost:3000/matchamon-preview) route provides restocked, quiet, checking, error, and early-history UI states without changing production data.

### Environment variables

| Variable                | Purpose                                          |
| ----------------------- | ------------------------------------------------ |
| `DATABASE_URL`          | Supabase transaction-pooler URL used at runtime  |
| `DIRECT_DATABASE_URL`   | Direct or session-pooler URL used for migrations |
| `BROWSERLESS_API_TOKEN` | Authenticates the remote browser session         |
| `MONITOR_SECRET`        | Protects `POST /api/monitor/check`               |
| `PUSHOVER_APP_TOKEN`    | Identifies the MatchaMon Pushover application    |
| `PUSHOVER_USER_KEY`     | Identifies the notification recipient            |

All credentials are server-only. Do not commit `.env.local` or real values in `.env.example`.

## Production Monitoring

The `Monitor Marukyu catalog` GitHub Actions workflow calls the protected Vercel endpoint. While monitoring was live it ran at minute 23 of every hour; the schedule is now commented out (see [Project Status](#project-status)), so the workflow only runs when triggered manually. `MONITOR_SECRET` must have the same value in GitHub Actions and Vercel; the remaining runtime credentials live only in Vercel.

GitHub treats scheduled workflows as best effort, so real run times drift by hours under load. The offset avoids the busiest part of the hour, but the monitor is intentionally not real-time. An hourly schedule uses roughly 720 Browserless sessions in a 30-day month, so frequency is a cost and source-load decision rather than just a cron expression.

Temporary Pushover network, rate-limit, and server failures are retried on a later monitor run, up to five attempts. Permanent API rejections are recorded without being sent repeatedly. A unique event/channel constraint prevents two outbox records for the same restock event.

## Current Scope

MatchaMon is a personal tool and portfolio project, not a general-purpose inventory platform. It monitors one catalog, has one notification recipient, and links users to the official store for purchasing. If the source exposes public stock again, the useful next chapter is collecting enough real history to see whether the restock schedule has a pattern.

MatchaMon is an independent project and is not affiliated with or endorsed by Marukyu Koyamaen.
