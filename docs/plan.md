# Implementation plan

The design is in [decisions.md](decisions.md). Each step ends with its tests passing.

1. [x] **Scaffold:** git repository, pnpm monorepo, TypeScript, linting, formatting, Vitest, CI, the rest of `CLAUDE.md`, starter README. Commit `.scratch/`; do not add it to `.gitignore`.
2. [ ] **Contracts and simulator:** Zod schemas, price function, market sessions, settings.
3. [ ] **Server:** REST endpoints and the WebSocket.
4. [ ] **Client:** `PriceFeed`, stock list, watchlist, detail and chart.
5. [ ] **Failures and edge cases:** lost connection, closed market, the rest of the corner-case list.
6. [ ] **Finish:** Playwright tests, visual polish, README, `ai-workflow.md`.

## Tool versions

Checked on 2026-12-17.

- **Node 24 LTS.** Vitest 5 and ESLint 10 do not support Node 23.
- **TypeScript 6.0.** `typescript-eslint` 8.76 requires a version below 6.1, which rules out TypeScript 7.
