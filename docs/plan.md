# Implementation plan

The design is in [decisions.md](decisions.md), the full specification in [.scratch/mini-trading-app/spec.md](../.scratch/mini-trading-app/spec.md).

The work is cut into vertical slices (see "Build order" in [decisions.md](decisions.md)). Each slice is one piece of user-visible behaviour, built through every layer it needs: the schema in `contracts`, the simulator and server, and the client. A slice is done when:

- the feature works in the running app;
- it has tests at the server and web-app seams;
- its own corner cases and accessibility basics (keyboard, focus, labels) are covered;
- `pnpm check` passes.

Shared parts (the store, the socket protocol, the layout) start in the first slice that needs them and grow with later ones. Numbers in brackets are user stories from the spec.

1. [x] **Scaffold:** git repository, pnpm monorepo, TypeScript, linting, formatting, Vitest, CI, the rest of `CLAUDE.md`, starter README. Commit `.scratch/`; do not add it to `.gitignore`.
2. [ ] **Stock list:** `Stock` schema, the simulator's stock set and its settings with validation, `GET /api/stocks`, the list with names and tickers, search with an empty state, loading placeholders and an error with Retry. [1, 7, 8, 44, 46, 62, 70]
3. [ ] **Live prices in the list:** `Quote` schema and the price function, `WS /ws` with subscribe, snapshot and batches, `PriceFeed` and the Redux store, price and daily change in each row, sign, arrow and colour, the change highlight, skeleton then dash, the "Simulated data" label. Playwright is set up here with the first scenario: a price updates. [2–6, 10, 45, 63, 64, 68, 69]
4. [ ] **Stock detail and chart:** the history endpoint, the detail panel, `PriceChart` with periods, the live last point, local time labels, the selected stock and period in the URL, the first-visit choice, an unknown symbol, fast switching, keeping the old chart when a refresh fails. [11–21, 30–33, 47]
5. [ ] **Watchlist:** the star in the list and the detail, the watchlist panel with live prices, the favourites filter, `localStorage` with sync between tabs, the empty state, blocked, full or damaged storage. [9, 22–29]
6. [ ] **Lost connection:** heartbeat, reconnect with random growing waits, stale prices dimmed with their time, "Retry now", offline, sleep and background tab, filling the chart gap after a reconnect, optional connection drops in the simulator. Playwright scenario: the connection drops, then recovers. [34–43, 65]
7. [ ] **Market hours:** `schedule` mode, market status in the snapshot and on change, the "Market closed" badge with the next opening, the 1D chart on the latest session, charts that skip nights and weekends. [48–52, 65]
8. [ ] **Phones and accessibility:** the one-column layout and tap-to-detail with return, the pause button, announcements of connection changes, a text summary of the chart, reduced motion, light and dark themes. [53–61]
9. [ ] **Finish:** visual polish, README with decisions and known limits, `ai-workflow.md`, a decision on the hosted demo. [66, 67]

## Tool versions

Checked on 2026-12-17.

- **Node 24 LTS.** Vitest 5 and ESLint 10 do not support Node 23.
- **TypeScript 6.0.** `typescript-eslint` 8.76 requires a version below 6.1, which rules out TypeScript 7.
