# 01: Stock list

Status: ready-for-agent

Slice 2 of [docs/plan.md](../../../docs/plan.md). Spec: [spec.md](../spec.md), user stories 1, 7, 8, 44, 46, 62 and 70.

## What it delivers

The page shows every stock with its name and ticker. The user can search by name or ticker, sees placeholders while the list loads, a clear message with a Clear button when nothing matches, and an error with Retry when the list fails to load. The server lists the simulator's stocks and refuses to start with an invalid setting. Prices are not part of this slice.

## Decisions for this slice

- **Stocks:** real US companies with their real tickers, all in USD. The simulator has a fixed catalogue of 100, in a fixed order; `STOCK_COUNT` takes the first N. The prices stay simulated, and the "Simulated data" label arrives with prices in slice 3.
- **Settings:** only the ones this slice uses, `PORT` and `STOCK_COUNT`. Seed, tick rate, volatility, batch interval, market hours and connection drops arrive with the slices that use them.
- **Provider interface:** `MarketDataProvider` starts with `listStocks()` only. Later slices add quotes, history and subscriptions.
- **Errors:** the `{ error: ApiError }` body starts here, for 500 and unknown routes, because this is the first endpoint that can fail.

## Acceptance criteria

### Contracts

- [x] `SymbolSchema`, `StockSchema`, `StocksResponseSchema` and `ApiErrorSchema` as in the spec's Data section.

### Server

- [x] `GET /api/stocks` returns `{ stocks }` with the first `STOCK_COUNT` stocks of the catalogue, in catalogue order. Every stock passes `StockSchema`, and symbols are unique.
- [x] Two apps built with the same settings return the same list.
- [x] If the provider fails, the response is 500 with `{ error: { code: "INTERNAL", message } }`, where the message is generic and does not leak the cause. The cause is logged.
- [x] An unknown route returns 404 with `{ error: { code: "NOT_FOUND", message } }`.
- [x] Settings are read from the environment and validated at startup:
  - `PORT`: whole number from 1 to 65535, default 3001.
  - `STOCK_COUNT`: whole number from 1 to 100, default 50.
  - An empty value counts as not set.
- [x] An invalid setting stops the server before it listens, with exit code 1 and a message that names each invalid variable, the expected value and the value it got.
- [x] Only `main.ts` wires the simulator into the app; the lint rule already enforces this.
- [x] `GET /api/health` and its test stay.

### Web app

- [x] TanStack Query is added. Each rendered `<App />` gets its own query client, so tests do not share a cache.
- [x] One REST helper: requests time out after 10 s; the body is parsed with the contract schema; network errors, timeouts, invalid bodies and 5xx responses are retried twice; 4xx responses are not retried.
- [x] The page has a header with the app name and an "All stocks" section with a labelled search box and the list. Each row shows the name and the ticker.
- [x] While the list loads, the section shows placeholder rows, and assistive technology hears that stocks are loading.
- [x] If loading fails after the retries, the section shows an error in place with a Retry button. Retry loads the list again and shows the placeholders meanwhile.
- [x] Search matches the name or the ticker, ignoring case and surrounding spaces. Typing filters the list at once.
- [x] When nothing matches, the section says so, quoting the search, and offers Clear. Clear empties the search, shows the full list and moves focus back to the search box.
- [x] A polite status area announces the number of results while a search is active.
- [x] Every control is reachable by keyboard and has a visible focus ring.
- [x] The placeholder page and its tests are removed.

### Running it

- [x] `pnpm dev` starts both apps with no setup, and the list shows in the browser.
- [x] The README lists the server settings with their defaults.
- [x] `pnpm check` passes.

## Tests

- **Server seam:** build the app with the simulator and test settings, send real requests with `inject`. A fake provider that throws covers the 500. The settings parser is tested with sample environments, and one test starts `main.ts` with an invalid value to check the exit code and the message.
- **Web seam:** render `<App />` with a fake `fetch` and fake timers. Cover loading, success, search with and without results, Clear, failure after retries, a 4xx without retries, and Retry.

## Out of scope

Prices, daily change and the socket (slice 3); selecting a stock and the detail (slice 4); the star and the favourites filter (slice 5); the final two-column layout, which grows as its panels arrive.

## Comments

**2026-12-18, server and web app done.** The web app also depends on `zod` (for the schema type in the request helper) and `@testing-library/user-event`. The 100-stock limit in the settings is a number, not the catalogue's length, because the lint rules keep the simulator out of server modules; the test that lists 100 unique stocks ties the two together. Checked in the browser with `pnpm dev`: the list loads through the proxy, search, the empty state and the focus ring work.
