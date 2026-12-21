# Design decisions

Each entry is titled `Topic: decision` and gives the decision, the reason and what we give up. Points to confirm with the author of the brief are in [open-questions.md](open-questions.md).

This is the design agreed before implementation, kept current by editing entries in place. A new decision that is hard to reverse gets an ADR in `docs/adr/` instead; see [agents/domain.md](agents/domain.md).

## Accepted

### Scope: the three features in the brief

Stock list, stock detail and watchlist, finished to a high standard, including failure handling, tests and a README. No orders, portfolio or news.

**Why:** The role is frontend and the brief stresses quality. A small, finished app shows more than a wide, partial one.

### Platform: responsive web app

**Why:** The brief does not ask for a mobile app, and a web app is the easiest for a reviewer to run.

### Frontend: React, TypeScript, Vite

**Why Vite:** We need a client-side app with a development server and a production build. Vite provides both with little configuration, and Vitest can share its setup.

**Alternatives:** Next.js adds server rendering and its own server layer. Live prices gain little from server rendering, and we already have a server for the socket. A hand-written webpack setup is more configuration to maintain for the same result.

**Trade-off:** No server rendering, so no SEO benefit. If public stock pages had to be indexed, we would reconsider Next.js.

### Backend: a real Node server with Fastify and WebSocket

**Why a real server:** The brief says "end to end" and allows mocks only if a backend is not possible. A real socket also lets us show real disconnects and recovery.

**Why Fastify:** It has schema-based validation, structured logging and TypeScript support built in, and its `inject` method tests routes without opening a port. Its WebSocket plugin lets REST and the socket share one server and port.

**Alternatives:** Express would work, but validation and logging are add-ons. NestJS brings more structure than two endpoints and a socket need. Plain Node would mean writing routing and validation ourselves.

### Repository: pnpm monorepo

`apps/web`, `apps/server` and `packages/contracts`.

**Why:** `contracts` holds the Zod schemas for REST and socket messages. Both sides take their types from one source and check incoming data at runtime.

### Runtime: Node 24 LTS, pinned in the project

pnpm downloads it into the project. The server runs TypeScript directly in Node, and `contracts` has no build step.

**Why:** Everyone gets the same Node version without changing their own. Running TypeScript directly means no build to keep in sync between packages.

**Trade-off:** TypeScript features that need compiling, such as enums, are not available.

### API: REST for lists and history, WebSocket for live prices

- `GET /api/stocks`
- `GET /api/stocks/:symbol/history?period=`, with `1D`, `1W`, `1M`, `3M`, `1Y` or `5Y`
- `WS /ws`: the client subscribes to symbols; the server replies with a snapshot, then sends updates

**Why split them:** The stock list and history are requested once and then reused, which suits HTTP: status codes, caching, retries and easy debugging. Prices change without a request, which suits a socket. Sending history over the socket would mean building request matching, timeouts and retries ourselves.

**Why subscribe by symbol:** The client receives only the prices it shows, and the same protocol still works with a much longer list.

**Why a snapshot:** A snapshot is one message with the current price of every subscribed stock. Without it, a stock would show no live price until its next change. It also makes recovery simple: after a reconnect the client subscribes again and gets current prices, with no need to replay missed updates.

### Socket updates: one batch about every 250 ms

Each batch holds only the latest price of each stock that changed.

**Why:** Network and rendering load stay predictable however fast the source ticks.

**Trade-off:** Intermediate prices are dropped. That is fine for display, but not for a full trade feed.

### Price source: a simulator behind a `MarketDataProvider` interface

**Why:** No API keys or rate limits, it works when real markets are closed, and it is repeatable in tests. A real provider can replace it without changing the API or the client.

**Trade-off:** Prices are not real. The UI and README say so.

### Trading hours: configurable, with a closed-market state

- `always` (default): the market never closes. Daily change compares with the price 24 hours ago.
- `schedule`: open 9:30–16:00 New York time, Monday to Friday. Daily change compares with the previous session's close.

When the market is closed, the app shows a "Market closed" badge with the next opening time. The last prices stay visible and are not dimmed. The 1D chart shows the latest session, and charts skip nights and weekends.

The server sends the market status over the socket: in the snapshot and whenever the market opens or closes.

**Why:** Real stock markets close, and users expect the app to show it. A closed market also differs from a lost connection: the prices are final, not stale. `always` is the default so that a reviewer sees live prices at any hour. See open question 5.

**Trade-off:** The simulator, the socket contract and the chart all need to know about sessions. Holidays, shortened days and extended hours are not covered.

### Watchlist: stored in the browser

`localStorage`, shown in its own panel on the main screen, plus a favourites filter on the list.

**Why:** The simplest option that survives a reload. It needs no user identity or database.

**Trade-off:** It does not follow the user across devices. See open question 1.

### Scale: one process, 50–100 stocks, 1–5 updates per second per stock

**Why:** Enough to show the design without building infrastructure nobody asked for. See open question 2.

### Delivery: runs locally with one command, no hosted demo

`pnpm install` and `pnpm dev` start the web app and the server, with no API keys. There is no hosted demo. Before this, the demo was left optional and pending until the end; slice 9 (#9) decided against it.

**Why:** A reviewer can run the app in a minute, and the server settings in the README work only on a server the reviewer starts. A host that keeps WebSockets open needs an account, a deploy pipeline and a running cost.

**Trade-off:** Someone who will not clone the repository cannot see the app. Adding a demo later means hosting the server and the built web app, with the web app's `/api` and `/ws` pointed at the server.

### Client state: Redux Toolkit

**Why:** The job posting names Redux, and one well-known store with good developer tools suits a codebase a team will extend. See open question 4.

### Live prices: a `PriceFeed` service that dispatches to the store

`PriceFeed` is a plain TypeScript class, created once next to the store. It owns the socket, reconnection, the heartbeat check and subscriptions, and counts how many components need each symbol. It validates each batch and dispatches it as one Redux action. A row selects only its own quote. The chart listens to the store and updates its last point without a React render.

**Why:** The store holds only data, and the connection can be tested with a fake socket. There is no single industry standard: the Redux docs recommend middleware but also accept a separate module.

**Alternatives:** Custom middleware would work, but subscriptions need a cleanup function, which a plain action does not give. RxJS suits combining many streams; we have one.

### REST data: TanStack Query

**Why:** It handles caching, retries and loading states, and the job posting names it.

**Trade-off:** There are two caches, so each piece of data has one home. The stock list and history live only in TanStack Query. Quotes, connection status and the watchlist live only in Redux. RTK Query would avoid the second cache.

### Chart library: TradingView Lightweight Charts

Used only inside our own `PriceChart` component, so it can be replaced.

**Why:** It is about half the size of DXcharts Lite, has an official accessibility plugin and a much larger user base.

**Trade-off:** It requires a visible TradingView link, and it handles time in UTC only, so local-time labels are our job.

Labels are made by our own formatters from unshifted timestamps: local time, except where points are a day or more apart (1Y and 5Y), which show UTC dates. Those points start at midnight UTC, and in local time west of Greenwich they would show as the day before. Before this, the entry implied every label was local; slice 4c (#22) added the UTC dates the spec asks for.

### Simulator settings: environment variables with working defaults

Seed, number of stocks, tick rate, volatility, batch interval and periodic connection drops. Drops are off by default.

**Why:** The app runs with no setup, tests can repeat the same prices, and a reviewer can turn on drops to see recovery.

### Layout: one page

- **Desktop:** stock detail with the chart on the left; a column on the right with the watchlist above the list of all stocks.
- **Mobile:** one vertical column in the order detail, watchlist, all stocks. Tapping a stock scrolls to its detail.
- **First visit:** the first stock in the watchlist that the list holds is selected, or the first in the list if there is none. It is chosen once, when the list first loads, so starring, unstarring or a change from another tab does not move it. Starring writes the selected stock and period to the URL, as any user action does, so a reload keeps the stock the user was looking at. Before this, the entry did not say when the choice is made; slice 5a (#5) settled it.

Styling uses Tailwind, with light and dark themes.

**Why:** On desktop, the user keeps the list in view while looking at a stock.

### Tests

Three seams, each as high as possible:

- **Server:** the whole app with test settings and a controlled clock, through real REST requests and a real socket.
- **Web app:** the whole app rendered with Testing Library, with fake `fetch`, `WebSocket` and clock.
- **Real system:** one or two Playwright scenarios. The main one: a price updates, the connection drops, then it recovers.

The first two use Vitest. All run in GitHub Actions. The simulator and `PriceFeed` are tested through these seams, not separately.

**Why:** Most of the risk is in live data and recovery, so most of the tests go there. Testing from the outside lets the internals change without breaking the tests.

**Trade-off:** A failing test says less about where the fault is.

### AI setup committed with the project

`CLAUDE.md`, the project skills we actually use, permissions, and `docs/ai-workflow.md` describing the process. No personal data or local settings.

**Why:** The brief asks to see how AI was used, not only the result.

### Prices after a server restart: calculated, not stored

The simulator calculates each price as a function of seed, symbol and time. It does not keep a running random walk, and nothing is saved.

**Why:** History and live prices come from the same function, so the chart has no jump where they meet. After a restart with the same settings, the server produces the same history and the correct current price, as if it had never stopped. No storage is needed.

**Trade-off:** Changing the seed, the volatility, a base price or the formula changes the whole history.

### URL: the selected stock and period are query parameters

For example, `/?symbol=AAPL&period=1M`.

TanStack Router reads and writes them: one code-based route, with the search parsed by a Zod schema. The search is read and written as plain strings rather than the router's default JSON values, so a symbol such as `123` stays a string and stays an opaque key. Before this, the entry did not say how the search is read; slice 4a (#4) found that the default turns `?symbol=123` into a number, which the schema then rejects. The period belongs to the page, not to a stock, so choosing another stock keeps it. Once the user chooses a stock or a period, both go into the URL.

**Why:** Reload, the Back button and shared links keep the selected stock and chart period. Query parameters fit because there is one page, and the selection only changes what its widgets show. The router turns each list row into a real link, so "open in new tab" works, and it parses the search like any other input. Writing both parameters means a reload after changing the period keeps the stock that the first visit chose.

**Alternatives:** A small hand-written module over the History API would cover two parameters with no dependency, but without typed search parameters or links.

### Lost connection: keep the prices, mark them stale, reconnect

- The server sends a heartbeat every 2 s. After 6 s of silence the client reconnects.
- The wait between attempts is random and grows to at most 30 s. The client retries at once when the network returns or the tab becomes visible. A "Retry now" button does the same.
- Prices are dimmed 2 s after the connection is lost. A stock that simply has not changed is not stale.
- After a reconnect the client takes a new snapshot and reloads the chart history.
- A failed REST request shows an error in place, with a retry button.

**Why:** Old prices are more useful than an empty screen, as long as they cannot be mistaken for live ones. Random waits stop all clients from reconnecting at the same moment. Browser code cannot see WebSocket pings, so the heartbeat is an ordinary message.

**Trade-off:** The exact values are our judgement, not an industry standard.

### Corner cases covered from the start

- **Connection:** server restart, silent connection, laptop sleep, background tab, offline.
- **Data:** unknown symbol, fast switching between stocks, late, duplicate and invalid messages, the point where history meets live prices, REST errors.
- **Interface:** empty watchlist, empty search, blocked, full or damaged `localStorage`.

**Why:** These are likely in normal use. Other known limits are listed in the README.

### Data model

- `Stock`: `symbol`, `name`, `currency`. REST, loaded once.
- `Quote`: `symbol`, `price`, `referencePrice`, `time`. Socket only.
- `PricePoint`: `time`, `price`. History over REST.

Prices are numbers, times are UTC in milliseconds, and the client calculates the daily change from `referencePrice`.

**Why:** Data that rarely changes is kept apart from data that changes all the time, and quotes have a single source. An area chart needs one price per point, so full candles would carry unused fields.

**Trade-off:** The list has no prices until the first snapshot arrives. Candles would need a wider history contract.

**`referencePrice`:** the price the daily change is measured from. Its meaning depends on the market mode; see "Trading hours".

### Before the first price: a skeleton, then a dash

The first load shows a skeleton. If there is still no price 5 s after the app first asked for a stock, its price is unavailable: the app shows "—", and the connection status in the header (from #6) says why. Before this, the entry read as if the status sat next to the dash; it is the one header indicator, so that a row stays one price wide and the status is not repeated in every row. A known price is never replaced by a skeleton.

The 5 s run per stock, not per row, so a row shown again after a search keeps its dash instead of starting a new skeleton. Before this, the entry did not say when the 5 s start; slice 3c (#11) chose per stock, so the detail and the watchlist in later slices get the same dash as the list.

**Why:** A zero or an empty cell could be read as a real value.

### Display: the daily change and a neutral price highlight

One client function calculates the daily change. Its direction, rising, falling or flat, comes from the percentage after rounding to two decimals, and the amount follows it: whatever shows "0.00%" is flat, with no sign, arrow or colour, in the list and the detail alike. Rising is `emerald-700` in light and `emerald-400` in dark, falling `red-700` and `red-400`.

A price that an update changes gets a price highlight: the same neutral background whichever way the price moved, fading in about 600 ms, at most once a second per row. A change within that second updates the price without one, and none is added when the second ends. Only a change the user could have seen happen highlights: a first price and a snapshot do not, and neither do moves made while a row was hidden, such as by a search.

**Why:** Taking the direction after rounding means a zero never shows red or with a minus, and the list and the detail cannot disagree. The highlight says only that the price moved: a falling stock can tick up, and a green or red highlight next to a red daily change would give colour two meanings in one row. A highlight at the start of the second, not the end, shows the change the user is looking at.

**Trade-off:** The highlight does not tell which way the price went, and moves inside the second go unmarked. A tiny change on an expensive stock, such as a cent on $5,000, shows as flat even though the price moved.

### Default volatility: higher than in real markets

**Why:** With realistic volatility, a $100 stock changes its displayed price in only about 9% of batches, so the app would look frozen. The README says this, and the setting can be changed.

### Pause button for live updates

It stops prices from changing on the screen. The connection keeps running, so current prices appear as soon as the user resumes.

**Why:** WCAG 2.2.2 asks for a way to pause content that updates by itself.

### Build order: vertical slices

The work is cut into slices of user-visible behaviour, each built through every layer it needs: schema, simulator and server, client. The order is in [plan.md](plan.md). Before this, the plan was cut by layer: contracts, then the server, then the client.

**Why:** Most of the risk is where the layers meet: the Zod schema, the server, `PriceFeed`, the store and the UI. A slice tests those joins from the first feature, instead of at the end when mistakes cost more. Every slice ends with something that works and can be shown, so the project can stop after any of them with a smaller but finished app. It also matches the tests, which run through the whole app at each seam, and the tickets, which are cut as tracer bullets.

**Alternatives:** Building layer by layer lets each layer be designed in one go, with fewer switches between packages. But nothing works until the last layer, and the schemas and endpoints risk holding things the client never needs.

**Trade-off:** The first slices cost more, because they bring up each layer's skeleton. Shared parts such as the store and the socket protocol grow piece by piece and may need reworking as later slices arrive.

### Work tracking: GitHub Issues

The spec is a parent issue, and each slice in [plan.md](plan.md) is a sub-issue with a `Blocked by` link to the slice before it. A slice issue starts short; its decisions and acceptance criteria are written in when the slice starts. Conventions: [agents/issue-tracker.md](agents/issue-tracker.md).

**Why:** The project is meant to be handed to a team. Issues give assignees, links to pull requests, comments and a visible backlog in the same place as the code, and the agent skills work with them through `gh`. Before this, the spec and issues were Markdown files in `.scratch/`, which suited one person working with an agent but showed nobody who was doing what.

**Trade-off:** The spec and tickets live outside the repository, so they need network access and are not versioned with the code.

### Quality checks: deterministic checks before every commit and push

A Husky pre-commit hook runs lint-staged on the staged files (ESLint with `--max-warnings 0`, then Prettier). A commit-msg hook rejects a message with no blank line after its subject, or a subject over 80 characters: git would read a glued first paragraph as the subject, and the fix would mean rewriting a pushed branch. A pre-push hook runs `pnpm typecheck` and `pnpm test` on the whole project. Build and Playwright run only in CI.

**Why:** Code is checked on the developer's machine, not only after a push, and the hooks live in the repository, so they work for anyone who clones it, human or agent. They hold only deterministic checks: they give the same answer for the same code. Judgement, such as whether a slice matches the spec, belongs in review. ESLint runs without `--fix`, so a lint error stops the commit and gets fixed on purpose rather than silently. Types and tests run on the whole project, because a change in one file can break another.

**Why types and tests run at push, not at commit:** The commit hook has to stay fast as the test suite and the team grow, or people start skipping it with `--no-verify`, and then lint goes too. Lint on staged files stays fast at any size. A push is where a change leaves the machine, so that is where the whole project has to be green. It also allows a commit with a failing test, such as the red step of a TDD cycle. Before this, types and tests ran at every commit.

**Trade-off:** A commit can hold code that does not type-check or pass the tests, so a single commit in the history is not guaranteed green; a pushed branch is. `--no-verify` skips both hooks, so CI stays the last line of defence. In a Claude session, the `Stop` hook still runs `pnpm check` on every turn that changed code.

### Quality checks: `pnpm check` when Claude finishes a turn that changed code

A Claude Code `Stop` hook in `.claude/settings.json` runs `.claude/hooks/check-on-stop.sh`. At the start of each turn the script records a fingerprint of the working tree. When Claude finishes, it runs `pnpm check` only if the tree changed during the turn and that exact tree has not been checked before. On failure it blocks once and gives Claude the end of the output. On the retry, or on a tree that already failed, it only warns the user.

**Why:** `CLAUDE.md` asks Claude to run `pnpm check` before calling work done; the harness now makes sure it happens. Most turns are discussion, so checking only changed trees keeps them fast, and Claude is not sent to fix edits it did not make in that turn. Blocking once and never twice on the same tree means the hook cannot loop.

**Alternatives:** Running the check on every stop, as in Anthropic's own example, is simpler but slows every turn. A marker set by a `PostToolUse` hook on file edits misses changes made through shell commands.

**Trade-off:** A deliberately red test, as in the first step of a TDD cycle, costs one extra attempt before Claude may stop. A change made outside the session during a turn is checked as if Claude had made it.

### Quality checks: architecture and test rules in ESLint

`eslint.config.js` turns these decisions into lint errors:

- `apps/web` and `apps/server` do not import each other; they share code through `contracts`.
- `contracts` imports only `zod` and its own files.
- Only `PriceChart` imports `lightweight-charts`.
- In the web app, only `PriceFeed` uses `WebSocket`, and only the watchlist storage module uses `localStorage`. Tests may fake both.
- In the server, only the entry point and the simulator itself import the simulator. Tests may use it.
- `eslint-disable` comments have no effect and fail the lint (`noInlineConfig`).
- Test files follow `@vitest/eslint-plugin`'s recommended rules: no `only`, no `skip`, no test without an assertion, no assertion inside a condition. The browser tests in `e2e/` follow `eslint-plugin-playwright`'s recommended rules, which cover the same ground.

Owning modules are listed in `owners` at the top of the config. Until a module exists, its dependency is banned everywhere; the slice that creates it adds its path.

**Why:** Lint runs in the Stop hook, the pre-commit hook and CI, so a rule there is checked every time, while a rule that lives only in text depends on someone noticing. Without `noInlineConfig`, one comment would switch any rule off. Agents under pressure to reach green have been seen skipping or weakening tests, and the test rules catch the common forms.

**Alternatives:** dependency-cruiser checks module boundaries in more depth, but these rules are about single libraries and browser APIs, which ESLint already covers.

**Trade-off:** A genuine exception has to be written in `eslint.config.js`, not next to the code. The rules match import paths and names, not resolved files, so an unusual path could slip through. Changes to `eslint.config.js` itself are not blocked; review has to catch them.
