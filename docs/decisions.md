# Design decisions

Each entry gives the decision, the reason and what we give up. Points to confirm with the author of the brief are in [open-questions.md](open-questions.md).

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
- `GET /api/stocks/:symbol/history?period=1D`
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

### Delivery: runs locally with one command

This is the required minimum. A hosted demo is optional and comes last.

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

### Simulator settings: environment variables with working defaults

Seed, number of stocks, tick rate, volatility, batch interval and periodic connection drops. Drops are off by default.

**Why:** The app runs with no setup, tests can repeat the same prices, and a reviewer can turn on drops to see recovery.

### Layout: one page

- **Desktop:** stock detail with the chart on the left; a column on the right with the watchlist above the list of all stocks.
- **Mobile:** one vertical column in the order detail, watchlist, all stocks. Tapping a stock scrolls to its detail.
- **First visit:** the first stock in the watchlist is selected, or the first in the list if the watchlist is empty.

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

**Why:** Reload, the Back button and shared links keep the selected stock and chart period. Query parameters fit because there is one page, and the selection only changes what its widgets show.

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

The first load shows a skeleton. If there is still no price after 5 s, the app shows "—" and the connection status. A known price is never replaced by a skeleton.

**Why:** A zero or an empty cell could be read as a real value.

### Default volatility: higher than in real markets

**Why:** With realistic volatility, a $100 stock changes its displayed price in only about 9% of batches, so the app would look frozen. The README says this, and the setting can be changed.

### Pause button for live updates

It stops prices from changing on the screen. The connection keeps running, so current prices appear as soon as the user resumes.

**Why:** WCAG 2.2.2 asks for a way to pause content that updates by itself.

## Pending

- Hosted demo: decided at the end, once the local version works
