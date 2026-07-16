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

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
# MatchaMon
