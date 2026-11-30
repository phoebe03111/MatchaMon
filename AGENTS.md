# MatchaMon: instructions for AI coding assistants

MatchaMon checks the Marukyu Koyamaen matcha catalog, stores the results in Postgres,
shows a live dashboard, and sends a Pushover alert when a known product goes from
`sold_out` to `available`. The README explains the architecture in detail; read it
before changing monitoring behavior.

Scheduled monitoring is paused: the store no longer shows stock status to logged-out
visitors, and the hourly schedule in `.github/workflows/monitor-catalog.yml` is commented
out. Do not re-enable it or automate a signed-in session unless the owner asks.

## Commands

| Task | Command |
|---|---|
| Dev server | `npm run dev` |
| Type check | `npm run typecheck` |
| Lint | `npm run lint` |
| Tests (Vitest) | `npm test` |
| Production build | `npm run build` |
| Migration consistency | `npm run db:check` |
| Generate a migration | `npm run db:generate` |
| Full verification gate | `./scripts/verify.sh` (add `--full` to include the build) |

## Where things live

- `src/app/api/monitor/check/route.ts`: protected endpoint that runs one check (called by the GitHub Actions workflow; hourly while monitoring was live).
- `src/lib/catalog/`: fetches the catalog through Browserless/Playwright and parses it with Cheerio. Fixtures are in `__fixtures__/`.
- `src/lib/monitor/`: pure logic that compares snapshots and decides what counts as a restock.
- `src/lib/notifications/`: Pushover delivery and message building.
- `src/db/`: Drizzle schema, queries and notification outbox. Migrations are in `drizzle/`.
- `src/lib/dashboard/` and `src/components/dashboard/`: dashboard data, view model and UI.
- Tests sit next to the code as `*.test.ts`. Vitest runs in the `node` environment; the `@/` alias points to `src/`.

## Behavior that must not change by accident

- Only a known product changing from `sold_out` to `available` creates a restock event.
- The first snapshot is a baseline and sends no alerts.
- A failed or inconsistent check is recorded but must never overwrite the last trusted product state. A failure must never turn into fake availability data.
- Overlapping checks are serialized with a database advisory lock.
- The restock event and the notification outbox row are committed together. Pushover is called only after that transaction succeeds.
- Two products are excluded from alerts on purpose but stay in the history.
- The dashboard uses the `America/Vancouver` time zone.

## Rules

1. **Secrets:** never read, print, copy or commit `.env.local` or any real token, key or database URL. Only `.env.example` may be read.
2. **No live calls in tests:** mock Browserless, Pushover and the database. Never call the production endpoint or the real catalog from tests.
3. **Database changes** go through Drizzle migrations. Do not edit a migration that has already been applied. Keep Row Level Security enabled on every table.
4. **Source site:** do not add residential proxies or CAPTCHA solving. If the source cannot be trusted, the check should fail visibly.
5. **Keep changes small:** touch only the files the task needs. Do not reformat or refactor unrelated code.
6. **Versions:** this project uses Next.js 16 and React 19. Check the installed version's behavior instead of assuming older APIs.

## Definition of done

- `./scripts/verify.sh` passes (typecheck, lint, tests and the guards).
- New or changed behavior has a test, including edge cases (empty catalog, duplicate products, failed check).
- At the end, explain in plain language what changed, why, and what could break, so the owner can explain it too.
