# Implementation plan

The design is in [decisions.md](decisions.md), the full specification in issue [#1](https://github.com/Nesterrr/mini-trading-app/issues/1).

The work is cut into vertical slices (see "Build order" in [decisions.md](decisions.md)). Each slice is one piece of user-visible behaviour, built through every layer it needs: the schema in `contracts`, the simulator and server, and the client. A slice is done when:

- the feature works in the running app;
- it has tests at the server and web-app seams;
- its own corner cases and accessibility basics (keyboard, focus, labels) are covered;
- `pnpm check` passes;
- the pull request has been reviewed against the issue and the repository's standards, and the findings against the issue are fixed (see "Picking up work" in the [README](../README.md));
- what the next person needs from the issue is in the repository: a changed or new decision in `decisions.md` or an ADR (see [agents/domain.md](agents/domain.md)), a new domain term in [GLOSSARY.md](../GLOSSARY.md), a new setting or known limit in the README, and the reason for anything surprising in a comment next to the code. Then the issue is closed.

Shared parts (the store, the socket protocol, the layout) start in the first slice that needs them and grow with later ones. Each slice has its own issue, a sub-issue of the spec, where its status is kept. Numbers in brackets are user stories from the spec.

1. **Scaffold:** git repository, pnpm monorepo, TypeScript, linting, formatting, Vitest, CI, the rest of `CLAUDE.md`, starter README.
2. **Stock list** ([#2](https://github.com/Nesterrr/mini-trading-app/issues/2)): `Stock` schema, the simulator's stock set and its settings with validation, `GET /api/stocks`, the list with names and tickers, search with an empty state, loading skeletons and an error with Retry. [1, 7, 8, 44, 46, 62, 70]
3. **Live prices in the list**, in four slices, because it brings up the socket, the store and Playwright at once:
   - **3a. Live price** ([#3](https://github.com/Nesterrr/mini-trading-app/issues/3)): `Quote` schema and the price function, `WS /ws` with subscribe, snapshot and batches, `PriceFeed` and the Redux store, the price in each row, the "Simulated data" label. [2, 4, 63, 64, 68, 69]
   - **3b. Price change** ([#10](https://github.com/Nesterrr/mini-trading-app/issues/10)): daily change in each row, sign, arrow and colour, the change highlight, rows that keep their order. [3, 5, 6, 10]
   - **3c. Before the first price** ([#11](https://github.com/Nesterrr/mini-trading-app/issues/11)): skeleton, then a dash when the price is unavailable. [45]
   - **3d. Playwright** ([#17](https://github.com/Nesterrr/mini-trading-app/issues/17)): set up locally and in CI, with the first scenario: a price updates.
4. **Stock detail and chart**, in five slices of about 500 lines or less, each adding the least that every layer needs:
   - **4a. Select a stock** ([#4](https://github.com/Nesterrr/mini-trading-app/issues/4)): TanStack Router, rows as links, the stock detail without a chart, the selected stock in the URL, the first-visit choice, an unknown symbol, the two-column layout. [11–14, 20, 21, 30–33]
   - **4b. 1D chart** ([#21](https://github.com/Nesterrr/mini-trading-app/issues/21)): the history endpoint for `1D` only, `PriceChart`, local time labels. [15, 18]
   - **4c. Periods** ([#22](https://github.com/Nesterrr/mini-trading-app/issues/22)): the other five periods on the server, the period switcher and `?period=`, fast switching, the cached chart while history reloads. [16, 19, 30, 31]
   - **4d. Live chart edge** ([#23](https://github.com/Nesterrr/mini-trading-app/issues/23)): the last point follows live quotes. [17]
   - **4e. Failed refresh** ([#24](https://github.com/Nesterrr/mini-trading-app/issues/24)): the old chart kept with a note. [47]
5. **Watchlist**, in three slices, done before 4d and 4e: it does not depend on them, and a reviewer sees more from it:
   - **5a. Star and panel** ([#5](https://github.com/Nesterrr/mini-trading-app/issues/5)): the star in the list and the detail, the watchlist panel with live prices, its empty state, `localStorage` with stored data validated on reading, the first-visit choice from the watchlist. Playwright scenario: select a stock, change the period, star it and reload. [22–27]
   - **5b. Favourites filter** ([#29](https://github.com/Nesterrr/mini-trading-app/issues/29)): the switch in the list of all stocks, together with search, and its empty states. [9]
   - **5c. Storage edge cases** ([#30](https://github.com/Nesterrr/mini-trading-app/issues/30)): sync between tabs; blocked or full storage, and the note that the watchlist will not be saved. [28, 29]
6. **Lost connection** ([#6](https://github.com/Nesterrr/mini-trading-app/issues/6)): heartbeat, reconnect with random growing waits, stale prices dimmed with their time, "Retry now", offline, sleep and background tab, filling the chart gap after a reconnect, optional connection drops in the simulator. Playwright scenario: the connection drops, then recovers. [34–43, 65]
7. **Market hours** ([#7](https://github.com/Nesterrr/mini-trading-app/issues/7)): `schedule` mode, market status in the snapshot and on change, the "Market closed" badge with the next opening, the 1D chart on the latest session, charts that skip nights and weekends. [48–52, 65]
8. **Phones and accessibility** ([#8](https://github.com/Nesterrr/mini-trading-app/issues/8)): the one-column layout and tap-to-detail with return, the pause button, announcements of connection changes, a text summary of the chart, reduced motion, light and dark themes. [53–61]
9. **Finish** ([#9](https://github.com/Nesterrr/mini-trading-app/issues/9)): visual polish, README with decisions and known limits, `ai-workflow.md`, a decision on the hosted demo. [66, 67]

## Tool versions

Checked on 2026-12-17.

- **Node 24 LTS.** Vitest 5 and ESLint 10 do not support Node 23.
- **TypeScript 6.0.** `typescript-eslint` 8.76 requires a version below 6.1, which rules out TypeScript 7.
- **Playwright 1.66** (checked on 2026-12-21). It needs Node 20 or later.
