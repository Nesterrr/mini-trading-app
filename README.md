# Mini Trading App

A small trading app: live stock prices, historical charts and a watchlist. Prices are simulated.

> **Status:** handed in with slices 1–5a of [docs/plan.md](docs/plan.md) built. The stock list has search and live prices with their daily change. Choosing a stock shows it in the stock detail with a chart over six periods, kept in the URL. Starred stocks go into a watchlist panel that survives a reload. Reconnection, market hours, the phone and accessibility slice and a few smaller ones are not built; see [Known limits](#known-limits).
>
> How the project was built with an AI agent is in [docs/ai-workflow.md](docs/ai-workflow.md).

## Run it

You need [pnpm](https://pnpm.io/installation) 12. It downloads the right Node version into the project, so your own Node version does not change.

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173 (use `localhost`, not `127.0.0.1`: Vite may listen only on the IPv6 address). The server runs on port 3001. The output of both is also written to `dev.log`, which git ignores.

## Server settings

Environment variables, all optional. An invalid value stops the server with a message that names it.

| Variable            | Default | Allowed                                                               |
| ------------------- | ------- | --------------------------------------------------------------------- |
| `PORT`              | `3001`  | 1–65535                                                               |
| `STOCK_COUNT`       | `50`    | 1–100: how many stocks the simulator lists                            |
| `SEED`              | `1`     | 0–4294967295: the same seed gives the same prices at the same time    |
| `TICK_RATE`         | `2`     | 1–5: quotes a second per stock                                        |
| `VOLATILITY`        | `1`     | 0.1–10, decimals allowed: multiplies the size of every price movement |
| `BATCH_INTERVAL_MS` | `250`   | 50–5000: how often the socket sends changed prices                    |

Prices come from a simulator: a sum of sine waves with a little noise per tick, calculated from the seed, the symbol and the time, so nothing is stored and a restart gives the same prices. The movement is periodic and does not look like a real market.

If the server runs on another port, start the web app with `SERVER_PORT` set to it, so that its proxy for `/api` and `/ws` follows. The browser tests do this to run next to `pnpm dev`.

## API

The server's REST endpoints, all under `/api`. Every response is defined by a Zod schema in `packages/contracts`, and every error has the body `{ error: { code, message } }`.

| Request                                   | Answer                                                                                                                                                                                                                                                                                          |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/stocks`                         | `{ stocks }`: symbol, name and currency of each stock, without prices                                                                                                                                                                                                                           |
| `GET /api/stocks/:symbol/history?period=` | `{ symbol, period, intervalMs, asOf, points }`: price points over `1D`, `1W`, `1M`, `3M`, `1Y` or `5Y` (5 minutes, 30 minutes, 2 hours, 6 hours, 1 day or 1 week from Monday), aligned to UTC, ending at the current price. 400 for another period or an invalid symbol, 404 for an unknown one |

Live prices come over the socket at `/ws`; the messages are in `packages/contracts/src/socket.ts`.

## Known limits

The slices below are designed in the spec ([#1](https://github.com/Nesterrr/mini-trading-app/issues/1)) and [docs/decisions.md](docs/decisions.md) but not built. Each is its own issue.

- **No reconnection** ([#6](https://github.com/Nesterrr/mini-trading-app/issues/6)). If the socket closes, for example when the server restarts, prices stop changing and nothing says so; reload the page. The heartbeat, stale prices, "Retry now", offline and the connection-drop setting arrive with this slice.
- **No market hours** ([#7](https://github.com/Nesterrr/mini-trading-app/issues/7)). The market never closes, and chart history covers the whole period, nights and weekends included.
- **The end of the chart does not follow live prices** ([#23](https://github.com/Nesterrr/mini-trading-app/issues/23)), so it can differ from the price above it by the moves since the history loaded.
- **A failed chart refresh shows the error in place of the old chart** ([#24](https://github.com/Nesterrr/mini-trading-app/issues/24)), rather than keeping it with a note.
- **No favourites filter in the list of all stocks** ([#29](https://github.com/Nesterrr/mini-trading-app/issues/29)); the watchlist panel shows them instead.
- **The watchlist does not sync between tabs, and blocked or full storage is not reported** ([#30](https://github.com/Nesterrr/mini-trading-app/issues/30)). With storage blocked, the watchlist works until the page closes.
- **Phones and accessibility are partial** ([#8](https://github.com/Nesterrr/mini-trading-app/issues/8)). The layout is one column below 1024 px and every control has a label and a visible focus, but a tap does not scroll to the detail, there is no pause button, no text summary of the chart and no reduced-motion handling. Light and dark follow the system; the chart takes the scheme it opens in and follows a change on the next reload or stock choice.
- **Prices are simulated** and move more than real ones, so that the screen visibly changes; `VOLATILITY` sets how much. The movement is periodic.
- **One server process** for about 50–100 stocks, with no user accounts: the watchlist lives in one browser.
- **No hosted demo**: the app runs locally (see "Delivery" in [docs/decisions.md](docs/decisions.md)).

## Commands

| Command       | What it does                                          |
| ------------- | ----------------------------------------------------- |
| `pnpm dev`    | Runs the web app and the server, logging to `dev.log` |
| `pnpm check`  | Runs lint, type checks, tests and the build           |
| `pnpm test`   | Runs the tests once                                   |
| `pnpm e2e`    | Builds the app and runs the browser tests             |
| `pnpm format` | Formats the code                                      |

## Structure

| Folder                | Contents                                                  |
| --------------------- | --------------------------------------------------------- |
| `apps/web`            | React client                                              |
| `apps/server`         | Fastify server                                            |
| `packages/contracts`  | Zod schemas and types shared by the client and the server |
| `e2e`                 | Playwright browser tests                                  |
| `docs`                | Decisions, open questions and the plan                    |
| `GLOSSARY.md`         | The domain terms and the words to avoid                   |
| `CODING_STANDARDS.md` | The rules a review checks, and where each is written      |

## Architecture

```text
apps/web                                        apps/server
React components                                Fastify app
  ├── TanStack Query ──── REST /api/* ────────►   routes
  └── Redux store ◄── PriceFeed ◄── WS /ws ───   subscriptions, batches, heartbeat
                                                    │
                                                    ▼
                                                MarketDataProvider (interface)
                                                    ▲
                                                simulator (wired in by main.ts)

packages/contracts: Zod schemas for everything that crosses the network
```

The diagram shows the target design. The heartbeat, reconnection, market status and pause arrive with later slices of [docs/plan.md](docs/plan.md); see [Known limits](#known-limits).

| Module               | Where                             | Responsibility                                                                                                      |
| -------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Contracts            | `packages/contracts`              | Zod schemas and types for every REST response and socket message                                                    |
| Server app           | `apps/server/src/app.ts`          | REST routes and the socket. Knows nothing about how prices are made                                                 |
| Market data provider | `apps/server/src/market-data.ts`  | The interface for stocks, quotes and history. The simulator implements it; a real provider can replace it           |
| Simulator            | `apps/server/src/simulator`       | Calculates every price from seed, symbol and time, so nothing is stored and a restart gives the same prices         |
| REST queries         | `apps/web/src/api`, feature hooks | TanStack Query: the stock list and history                                                                          |
| `PriceFeed`          | `apps/web/src/prices`             | A plain class that owns the client's socket, reconnection and subscriptions, and dispatches each batch to the store |
| Client store         | `apps/web/src/store.ts`           | Redux: quotes, connection and market status, pause, watchlist                                                       |
| `PriceChart`         | `apps/web/src/chart`              | The only component that knows about Lightweight Charts                                                              |

### Rules

**Each piece of data has one home.** Nothing is copied from one home to another; components read from both and combine them when they render.

| Data                                                        | Home           |
| ----------------------------------------------------------- | -------------- |
| Stock list, chart history                                   | TanStack Query |
| Live quotes, connection and market status, pause, watchlist | Redux          |
| Selected stock and period                                   | The URL        |

**The receiver parses what crosses the network.** Every REST response and socket message has a schema in `contracts`. The client parses responses with it, and the server parses incoming messages. Types alone are not trusted at runtime.

**The server does not know where prices come from.** Routes talk to `MarketDataProvider`. Only `main.ts` creates the simulator and passes it in.

**Everything is built from its dependencies.** `buildApp` on the server, and the store with `PriceFeed` on the client, take what they need as arguments. `main.ts` and `main.tsx` wire in the real ones; tests pass fakes and a controlled clock, so each test starts with a fresh app.

**Some dependencies have a single owner.** Only `PriceChart` imports `lightweight-charts`, only `PriceFeed` uses `WebSocket`, and only the watchlist storage module uses `localStorage`. `apps/web` and `apps/server` never import each other.

**The server and `contracts` run as TypeScript directly in Node,** with no build step. Relative imports use `.ts` extensions, and only erasable syntax is allowed: no enums or parameter properties.

The import and ownership rules are lint errors, set in `eslint.config.js`. `eslint-disable` comments have no effect, so a real exception goes in that file, where review sees it.

## Contributing

### Picking up work

Work is tracked in GitHub Issues. The spec for the whole app is [#1](https://github.com/Nesterrr/mini-trading-app/issues/1), and each slice of [docs/plan.md](docs/plan.md) is one of its sub-issues. The next slice is the open one with no open blockers.

1. Assign the issue to yourself.
2. Estimate the slice's size before planning it. If it is much bigger than [#2](https://github.com/Nesterrr/mini-trading-app/issues/2) (about 900 lines), or brings up several new layers at once, split it first: new sub-issues of the spec, each blocked by the one before, and the split in [docs/plan.md](docs/plan.md). Slice 3 was split this way into #3, #10, #11 and #17; #17 was split out of #11 to keep the platform work apart from the feature.
3. A slice issue starts short. Before writing code, add the slice's decisions, acceptance criteria and tests to it, and change the label from `needs-triage` to `ready-for-human` or `ready-for-agent`. [#2](https://github.com/Nesterrr/mini-trading-app/issues/2) shows the expected level of detail. Names in the decisions come from [GLOSSARY.md](GLOSSARY.md), as they do in code. Check each decision against the ADR rule in [docs/agents/domain.md](docs/agents/domain.md): one that is hard to reverse, surprising without context and the result of a real trade-off gets an ADR in the same pull request.
4. Work on a branch from `main`, test-first: one failing test at a seam (see "Tests" below), then the code that makes it pass, one behaviour at a time. With Claude Code, `/mattpocock-skills:tdd` runs this loop.
5. A change to what the user sees is looked at in the running app (`pnpm dev`) before the pull request: jsdom runs no CSS, so green tests do not show it. The screenshot goes in the template's evidence. [docs/agents/browser-check.md](docs/agents/browser-check.md) shows how an agent reaches states such as a dead socket, and where its screenshots go.
6. Open a pull request with `Closes #<n>`; the template asks for a summary, evidence and the merge danger. `main` is protected: changes reach it only through a pull request with green CI, and force pushes are blocked. The branch must also be up to date with `main`, so after another pull request lands, run `gh pr update-branch <n> --rebase` and wait for CI again. Pull requests are merged with rebase.
7. Before merging, review the branch against `main` on two separate axes: **Standards**, whether the code follows the rules listed in [CODING_STANDARDS.md](CODING_STANDARDS.md), and **Spec**, whether it does what the issue asks, no more and no less. Behaviour that [docs/plan.md](docs/plan.md) gives to a later slice waits for that slice, even when it is small: in #3 the review removed a reconnect that belongs to #6. A pull request that needs part of a later slice says so in its summary. Fix the Spec findings in the same pull request. With Claude Code, `/mattpocock-skills:code-review` runs both axes in separate agents; type the full name, because Claude Code has a built-in `/code-review` that only looks for bugs.
8. Notes found during the work go in comments on the issue.

A slice is done when it meets the "done" list in [docs/plan.md](docs/plan.md).

### Tests

Tests use the app the way its user does and check what that user can see. They do not inspect the store, call internal functions or count renders, so the inside can change without breaking them.

- **Server:** build the app with `buildApp` and test settings, then send real requests (`app.inject`) and, from #3, real socket messages. Example: `apps/server/src/stocks.test.ts`.
- **Web app:** render `<App />` with fake `fetch`, `WebSocket` and timers, then act and check through the page with Testing Library. Example: `apps/web/src/stock-list.test.tsx`.
- **Browser:** one or two Playwright scenarios in `e2e/`, against the built web app and a real server. They find elements by role and accessible name, as the web-app tests do. `pnpm e2e` starts both on their own ports (3101 and 4173), so it runs next to `pnpm dev`. Run `pnpm exec playwright install chromium` once first. Example: `e2e/live-prices.spec.ts`.

Fake data is typed with the contracts, so it cannot drift from the real messages. The server and web-app tests control time; they never sleep. The browser tests run in real time and wait for what the page shows, never for a fixed delay.

### Checks

| When                         | What runs                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------- |
| `git commit`                 | ESLint and Prettier on the staged files; a blank line after the message subject |
| `git push`                   | Type checks and all tests                                                       |
| Pull request, push to `main` | CI: lint, type checks, tests and the build; the browser tests in their own job  |

Run `pnpm check` to run the CI checks locally. Focused, skipped and assertion-free tests fail the lint.

### Decisions and questions

- If a change goes against [docs/decisions.md](docs/decisions.md), update that entry in the same pull request and say why it changed. A new decision that is hard to reverse gets an ADR in `docs/adr/`; the rule is in [docs/agents/domain.md](docs/agents/domain.md).
- Questions for the author of the brief go in [docs/open-questions.md](docs/open-questions.md), each with a working assumption so that nothing blocks.
- Domain terms are defined in [GLOSSARY.md](GLOSSARY.md). Use them in code, tests, issues and the UI, and add a term there when a new concept appears.
- Everything in the repository is written in English.

### Working with an AI agent

Optional. [docs/ai-workflow.md](docs/ai-workflow.md) describes how the project was built with Claude Code. [CLAUDE.md](CLAUDE.md) holds the instructions for Claude Code, and `docs/agents/` tells its skills how this repo tracks issues and documents the domain. A Claude Code hook runs `pnpm check` at the end of every turn that changed code. None of this is needed to work on the project without an agent.

## Decisions and trade-offs

The main choices, with what each costs. [docs/decisions.md](docs/decisions.md) gives the reasons and alternatives for each; decisions made after it would be ADRs in `docs/adr/`. Points the brief leaves open, each with the assumption taken, are in [docs/open-questions.md](docs/open-questions.md).

| Decision                                                                              | Why                                                                                                     | Trade-off                                                             |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Three features done well: list, detail with chart, watchlist                          | The brief stresses quality; a small finished app shows more than a wide partial one                     | No orders, portfolio or news                                          |
| A real Fastify server with REST and a WebSocket, not mocks                            | The brief says "end to end"; a real socket can show real disconnects                                    | More to run and test than a mocked client                             |
| REST for the stock list and history, the socket for live prices                       | Lists and history suit HTTP caching and retries; prices arrive without a request                        | Two transports to keep consistent                                     |
| One socket batch about every 250 ms, latest price per stock                           | Network and rendering load stay predictable however fast prices tick                                    | Intermediate prices are dropped                                       |
| A simulator behind `MarketDataProvider`, prices calculated from seed, symbol and time | No API keys, repeatable tests, no jump where history meets live prices, the same prices after a restart | Prices are not real; changing the seed or formula changes all history |
| Zod schemas in `packages/contracts`, parsed by the receiver                           | One source of types, and bad data is caught at runtime                                                  | Every message pays for a parse                                        |
| TanStack Query for REST data, Redux Toolkit for live data, the URL for the selection  | Each piece of data has one home; Redux is named in the job posting                                      | Two caches instead of RTK Query's one                                 |
| `PriceFeed`, a plain class that owns the socket                                       | The connection is testable with a fake socket, and the store holds only data                            | One more module beside the store                                      |
| Lightweight Charts, used only inside `PriceChart`                                     | Small, accessible, widely used, and replaceable behind one component                                    | UTC-only times, so local labels are our own                           |
| The watchlist in `localStorage`, validated on reading                                 | Survives a reload with no accounts or database                                                          | One browser only                                                      |
| Vertical slices, each with its own issue, test-first, reviewed on two axes            | Every slice ends with a working app, and the layers meet from the first feature                         | The first slices cost more                                            |
| Tests at three seams from the outside: server, web app, browser                       | Most risk is where layers meet; internals can change freely                                             | A failing test says less about where the fault is                     |
| Runs locally with one command, no hosted demo                                         | A reviewer can start it in a minute, with every setting                                                 | Nothing to see without cloning                                        |
