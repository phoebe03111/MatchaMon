# MatchaMon

MatchaMon is a portfolio side project for monitoring Marukyu Koyamaen Principal
Matcha availability and visualizing its restock rhythm.

The current prototype includes a responsive dashboard, preview-only UI states,
and a server-side catalog checker. Dashboard data remains mocked until the
checker is connected to persistence in a later phase.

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

Set a long, random `MONITOR_SECRET` in the deployment environment, then make an
authorized request to test whether that environment can reach the catalog:

```bash
curl --request POST \
  --header "Authorization: Bearer $MONITOR_SECRET" \
  https://<deployment>/api/monitor/check
```

The endpoint performs one uncached catalog request and returns only aggregate
availability. It does not persist results, run on a schedule, or retry a blocked
request.

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
# MatchaMon
