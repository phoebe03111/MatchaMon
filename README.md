# MatchaMon

MatchaMon is a portfolio side project for monitoring Marukyu Koyamaen Principal
Matcha availability and visualizing its restock rhythm.

The current app includes a responsive live dashboard, preview-only UI states,
an hourly server-side catalog checker, aggregate plus product-level monitoring
persistence, and personal Pushover restock alerts.

## Requirements

- Node.js 20.9 or newer (Node.js 22 users should use 22.13 or newer for the
  current ESLint toolchain)
- npm 10 or newer

## Getting Started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser.

## Manual Catalog Probe

Set a long, random `MONITOR_SECRET` and a `BROWSERLESS_API_TOKEN` in the
deployment environment, then make an authorized request to run one catalog
check through Browserless stealth mode:

```bash
curl --request POST \
  --header "Authorization: Bearer $MONITOR_SECRET" \
  https://<deployment>/api/monitor/check
```

The endpoint opens one remote browser session, persists the aggregate result
and latest product snapshots, and returns them only after the database
transaction succeeds. It does not run on a schedule, enable a residential
proxy, solve CAPTCHAs automatically, or retry a blocked request.

## Browser Catalog Probe

When a server request is blocked by the source site's security challenge, use a
local Google Chrome window to verify that the catalog can still be checked by a
real browser:

```bash
npm run probe:catalog:browser
```

The probe opens Chrome with a dedicated MatchaMon profile. If a security check
appears, complete it in the opened window within two minutes. The terminal then
prints the aggregate availability and parsed product snapshots used by the
server checker.

The dedicated browser profile is stored in `.matchamon/`, is excluded from Git,
and is separate from the Chrome profile used for everyday browsing. This probe
does not persist a catalog result or run on a schedule.

### Remote Browserless Probe

To run the production checker from the command line, create a free
[Browserless](https://www.browserless.io/) account and copy the API token from
its dashboard. Load the token into the current shell without placing it in shell
history:

```bash
read -s "BROWSERLESS_API_TOKEN?Paste Browserless API token: "; echo
export BROWSERLESS_API_TOKEN
npm run probe:catalog:browserless
```

The remote probe and protected API endpoint use Browserless's San Francisco
stealth endpoint without a residential proxy or automatic CAPTCHA solving. They
close the remote session as soon as the catalog result or an error is returned.
The command-line probe does not persist its result; the protected API endpoint
does. Never commit the API token or place its value in `.env.example`.

## Database Foundation

The Drizzle schema keeps the public dashboard aggregate while preserving the
latest trusted state of each catalog product internally:

- `catalog_check_runs` keeps every successful or failed aggregate check.
- `catalog_product_states` stores each product's stable source ID, name, URL,
  latest availability, and first/last-seen timestamps.
- `catalog_state` separates the latest observation from the last known
  successful availability state.
- `stock_events` records grouped product restocks and catalog-wide sold-out
  transitions.
- `stock_event_products` preserves the product names and URLs attached to each
  grouped restock event.
- `notification_deliveries` is an outbox and delivery log for Pushover alerts,
  including skipped, failed, retried, and successful sends.

The first successful product snapshot establishes a baseline. A grouped
restock event is only created when one or more previously known products later
change from `sold_out` to `available`; newly discovered products are baselined
without creating an event. An `unknown` check never replaces the last known
successful aggregate or product state.

All six tables have Row Level Security enabled without browser-facing
policies. Database access is reserved for server-side code.

Copy `.env.example` to `.env.local` and provide two Supabase Postgres connection
strings when database access is needed:

- `DATABASE_URL` uses the transaction pooler for the Vercel runtime.
- `DIRECT_DATABASE_URL` uses the direct connection for migrations. If the local
  network cannot reach Supabase over IPv6, use the session pooler connection
  string instead.

After editing `src/db/schema.ts`, generate a migration:

```bash
npm run db:generate
npm run db:check
```

Apply committed migrations to the configured database:

```bash
npm run db:migrate
```

The protected catalog checker writes successful aggregate checks and their
product snapshots, grouped restock event items, and their notification outbox
record in one transaction. Concurrent checks share a transaction-level lock so
that state updates remain serialized. Failed checks are recorded without
updating the last trusted product snapshots.

## Pushover Restock Alerts

Set `PUSHOVER_APP_TOKEN` and `PUSHOVER_USER_KEY` in `.env.local` and in the
Vercel deployment environment. Both values stay server-only and must never be
committed.

An alert is queued only when a known product changes from `sold_out` to
`available`. Tenju (`1111020c1`) and Kiwami Choan (`1g36020c1`) remain in the
monitoring history but are excluded from personal alerts. If a grouped restock
contains other products, only those eligible products appear in the push; if
the grouped restock contains only excluded products, the delivery is recorded
as `skipped`.

The database transaction finishes before MatchaMon calls Pushover, so a
provider failure cannot erase a catalog result. Temporary network, rate-limit,
and server failures are retried on a later monitor run, up to five attempts.
Non-retryable API rejections remain visible as failed deliveries without being
sent repeatedly. The unique event/channel constraint prevents duplicate outbox
records for one restock event.

## Automatic Monitoring

The `Monitor Marukyu catalog` GitHub Actions workflow calls the protected
production checker at minute 23 of every hour. It can also be started manually
from the repository's Actions tab.

Add a GitHub Actions repository secret named `MONITOR_SECRET` with exactly the
same value as the Vercel environment variable. The workflow does not check out
the repository, receives no GitHub token permissions, does not retry a failed
request, and fails visibly for every non-2xx response.

The offset schedule avoids the busiest part of the hour, but GitHub does not
guarantee exact execution times. Scheduled workflows only run from the default
branch and may be disabled after 60 days without repository activity when the
repository is public.

An hourly schedule creates about 720 Browserless sessions per 30-day month.
Sessions are billed in 30-second units, so actual usage can exceed 720 units if
checks regularly take longer than 30 seconds. Monitor the Browserless usage
dashboard and reduce the frequency if needed.

## Live Dashboard

The public homepage reads one consistent Supabase snapshot on the server. It
shows aggregate availability, the latest trusted result, restocks detected
today, recent restock transitions, and weekday trends once enough history has
accumulated. Calendar-day and trend calculations use the
`America/Vancouver` time zone.

An unsuccessful catalog check is displayed as stale without replacing the last
known successful counts. A database read failure renders an explicit fallback
with a direct link to the official catalog instead of showing mock data.

The `/matchamon-preview` route remains available for inspecting restocked,
quiet, checking, error, and early-history UI states without changing production
data.

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
# MatchaMon
