# Mini Trading App: full specification

Status: ready-for-agent

This spec covers the whole app. The reasons behind the design are in `docs/decisions.md`.

## Problem Statement

A person who follows the stock market wants to see current prices, understand how a stock has moved over time, and keep an eye on the few stocks they care about. They need this in one place, on a computer or a phone.

Live data also fails in ways that mislead. A connection can drop without any sign, and an old price looks exactly like a current one. The person needs to know whether a price is live, final because the market is closed, or out of date.

There is a second audience: a reviewer who runs the project locally. They need it to start with no setup, show moving prices at any hour, and make failure handling easy to see.

## Solution

A one-page web app with three parts:

- **Stock detail:** the selected stock's name, ticker, live price, daily change and a chart for six periods.
- **Watchlist:** the stocks the user has starred, kept in the browser.
- **All stocks:** every stock with its live price and daily change, with search and a favourites filter.

Prices update by themselves. The app always shows the state of the connection and of the market. When the connection drops, it keeps the last prices, marks them as out of date, reconnects by itself and fills the gap in the chart.

Prices come from a simulator, and the app says so. One command starts everything.

## User Stories

### Stock list

1. As a user, I want to see every available stock with its name and ticker, so that I know what I can follow.
2. As a user, I want to see each stock's current price in its currency, so that I know what it is worth now.
3. As a user, I want to see each stock's daily change in percent, so that I can spot what is moving.
4. As a user, I want prices to update without reloading, so that I always see current values.
5. As a user, I want rising and falling stocks to differ by sign, arrow and colour, so that I can tell them apart even if I cannot distinguish the colours.
6. As a user, I want a brief highlight when a price changes, so that I notice movement without being distracted.
7. As a user, I want to search by name or ticker, so that I can find a stock quickly.
8. As a user, I want a clear message and a Clear button when nothing matches, so that I can get back to the full list.
9. As a user, I want to filter the list to my favourites, so that I can focus on them.
10. As a user, I want rows to keep their order while prices change, so that a row does not move as I click it.
11. As a user, I want the selected stock highlighted in both lists, so that I know which one I am looking at.

### Stock detail and chart

12. As a user, I want to select a stock from either list, so that I can see its details.
13. As a user, I want to see the name, ticker, price, and daily change as an amount and a percentage, so that I have the full picture in one place.
14. As a user, I want to know what period the daily change covers, so that I do not misread it.
15. As a user, I want a chart of past prices, so that I can see how the stock has moved.
16. As a user, I want to switch between 1D, 1W, 1M, 3M, 1Y and 5Y, so that I can look at short and long trends.
17. As a user, I want the end of the chart to follow the live price, so that the chart and the price agree.
18. As a user, I want chart times in my local time zone, so that I do not have to convert them.
19. As a user, I want only my latest choice shown when I switch stocks or periods quickly, so that I never see the wrong chart.
20. As a user, I want a stock to be selected on my first visit, so that the app does not open on an empty screen.
21. As a user, I want the chart to change in place on a desktop, so that I can keep browsing the list.

### Watchlist

22. As a user, I want to star a stock in the list or in its detail, so that I can follow it.
23. As a user, I want to remove a stock from the watchlist with the same star, so that I can keep the list short.
24. As a user, I want the watchlist in its own panel with live prices, so that I can check my stocks at a glance.
25. As a user, I want the watchlist to survive a reload and a browser restart, so that I do not have to rebuild it.
26. As a user, I want an empty watchlist to explain how to add a stock, so that I know what to do.
27. As a user, I want starring a stock to leave the selected stock unchanged, so that my view does not jump.
28. As a user with several tabs open, I want the watchlist to match in all of them, so that I do not see different lists.
29. As a user whose browser blocks storage, I want the watchlist to work until I close the page, and to be told it will not be saved, so that I am not surprised later.

### Links and navigation

30. As a user, I want a reload to keep my stock and period, so that I do not lose my place.
31. As a user, I want to share a link to a stock and period, so that someone else sees the same view.
32. As a user, I want the Back button to return to the previous stock, so that navigation works as I expect.
33. As a user, I want a "not found" message for a link to an unknown stock, with the list still working, so that I can choose another.

### Connection and stale data

34. As a user, I want to see whether prices are live, so that I know whether to trust them.
35. As a user, I want the last prices to stay when the connection drops, so that I still have something to look at.
36. As a user, I want old prices dimmed and labelled with their time, so that I do not mistake them for current ones.
37. As a user, I want the app to reconnect by itself, so that I do not have to reload.
38. As a user, I want a "Retry now" button, so that I do not have to wait for the next attempt.
39. As a user, I want the app to notice a connection that has gone silent, so that frozen prices are not shown as live.
40. As a user returning from sleep or another tab, I want current prices straight away, so that I do not act on old ones.
41. As a user, I want to be told when my device is offline, so that I know where the problem is.
42. As a user, I want the chart gap filled after a reconnect, so that the history is complete.
43. As a user, I want a stock that has simply not moved to look normal, so that I do not think it is broken.

### Loading and errors

44. As a user, I want placeholders while data loads, so that I can see something is coming.
45. As a user, I want a dash when a price is unavailable, so that I do not read an empty cell or a zero as a price.
46. As a user, I want an error shown in the part that failed, with a Retry button, so that the rest stays usable.
47. As a user, I want the old chart kept when a refresh fails, with a note, so that I do not lose what I had.

### Market hours

48. As a user, I want to see that the market is closed and when it opens next, so that I understand why prices are not moving.
49. As a user, I want the final prices to look normal while the market is closed, so that I know they are valid.
50. As a user, I want the 1D chart to show the latest session while the market is closed, so that it is not empty.
51. As a user, I want charts to skip nights and weekends, so that there are no long flat lines.
52. As a user, I want the app to switch when the market opens or closes, so that I do not have to reload.

### Phones and accessibility

53. As a phone user, I want everything in one column, so that I can read it without zooming.
54. As a phone user, I want a tap on a stock to take me to its detail, so that I see the result of my tap.
55. As a phone user, I want to return to the row I tapped, so that I can continue from there.
56. As a keyboard user, I want to reach every control and see where the focus is, so that I can use the app without a mouse.
57. As a screen-reader user, I want connection changes announced but not every price change, so that I am informed and not flooded.
58. As a screen-reader user, I want a text summary of the chart, so that I get its main facts.
59. As a user who is distracted by movement, I want to pause live updates, so that I can read the numbers.
60. As a user who prefers reduced motion, I want no flashes or smooth scrolling, so that the app is comfortable to use.
61. As a user, I want light and dark themes that follow my system, so that the app suits my surroundings.

### Reviewers and developers

62. As a reviewer, I want to start everything with one command and no API keys, so that I can try it at once.
63. As a reviewer, I want a permanent "Simulated data" label, so that I do not take the prices for real ones.
64. As a reviewer, I want moving prices at any hour, so that I can judge the live behaviour.
65. As a reviewer, I want to turn on connection drops and market hours through settings, so that I can see those states.
66. As a reviewer, I want the README to explain the decisions, trade-offs and known limits, so that I can follow the reasoning.
67. As a reviewer, I want to see how AI was used, so that I can assess the process.
68. As a developer, I want the same settings to give the same prices at the same time, so that tests can be repeated.
69. As a developer, I want to replace the simulator with a real provider without changing the API or the client, so that the app can grow.
70. As a developer, I want an invalid setting to stop the server with a clear message, so that I do not debug strange behaviour.

## Implementation Decisions

### Modules

| Module | Responsibility |
| --- | --- |
| Contracts | Zod schemas and types for everything that crosses the network |
| Market data provider | Interface for stocks, quotes, history and market status. The simulator implements it |
| Server app | REST endpoints, socket subscriptions, batching, heartbeat. Knows nothing about how prices are made |
| `PriceFeed` | Plain class that owns the client's socket, reconnection, silence check and subscriptions |
| Client store | Redux: quotes, connection status, market status, pause state, watchlist |
| REST queries | TanStack Query: stock list and history |
| `PriceChart` | The only component that knows about Lightweight Charts |

- The function that builds the server app takes the settings and a clock (current time and timers). The entry point reads the environment and passes them in.
- The client's store and `PriceFeed` are created together by one function, so each test gets a fresh app.
- Each piece of data has one home. Query results are never copied into Redux, and live prices never into the query cache.
- The URL is the only source for the selected stock and period.

### Data

| Shape | Fields |
| --- | --- |
| `Stock` | `symbol`, `name`, `currency` (ISO 4217) |
| `Quote` | `symbol`, `price`, `referencePrice`, `time` |
| `PricePoint` | `time` (start of the interval), `price` (last price in the interval) |
| `MarketStatus` | `mode` (`always` or `schedule`), `isOpen`, `nextOpenTime` (null while open) |
| `ApiError` | `code` (`INVALID_REQUEST`, `UNKNOWN_SYMBOL`, `NOT_FOUND`, `INTERNAL`), `message` |

- Prices are positive numbers, rounded to two decimals once, in the provider. The client only formats them.
- Times are UTC epoch milliseconds. `PriceChart` converts to the seconds its library expects.
- A symbol is an opaque key of 1–15 characters: capital letters, digits, dots and hyphens, starting with a letter or digit. It is encoded in URLs.
- One shared client function calculates the daily change from `price` and `referencePrice`. Sign and colour are chosen after rounding, so a zero never appears red or with a minus.

### REST

| Request | Success | Errors |
| --- | --- | --- |
| `GET /api/health` | Already exists | |
| `GET /api/stocks` | `{ stocks }`, without prices | 500 |
| `GET /api/stocks/:symbol/history?period=` | `{ symbol, period, intervalMs, asOf, points }` | 400, 404, 500 |

- Every error, including an unknown route, has the body `{ error: ApiError }`. A 500 carries a generic message.
- `points` are in ascending order with unique times. `asOf` is the time of the last point's price.

| Period | Length | Interval |
| --- | --- | --- |
| 1D | 24 hours, or the latest session in `schedule` mode | 5 minutes |
| 1W | 7 days | 30 minutes |
| 1M | 30 days | 2 hours |
| 3M | 90 days | 6 hours |
| 1Y | 365 days | 1 day |
| 5Y | 1,825 days | 1 week, from Monday |

- Intervals are aligned to UTC. Each includes its start and excludes its end.
- History covers the period's length up to `asOf`, including the interval in progress.

### Socket

| Direction | Type | Content |
| --- | --- | --- |
| Client | `subscribe` | `symbols` (1–200) |
| Client | `unsubscribe` | `symbols` (1–200) |
| Server | `snapshot` | `quotes` for the symbols just requested, and `marketStatus` |
| Server | `update` | `quotes`: the latest quote of each subscribed stock that changed |
| Server | `marketStatus` | `marketStatus`, sent to every client when the market opens or closes |
| Server | `error` | `error` |
| Server | `heartbeat` | Nothing |

- The socket is at `/ws`, on the same port as REST. The development proxy forwards it.
- The server takes the snapshot and adds the subscription in one step, so no change is lost between them.
- Every valid `subscribe` gets one snapshot. If some symbols are unknown, the snapshot holds the others, possibly none, and an `UNKNOWN_SYMBOL` error names the unknown ones.
- Subscribing twice is harmless. Unsubscribing from a symbol that is not subscribed does nothing.
- An invalid client message gets an `INVALID_REQUEST` error. The connection stays open.
- Updates go out in one batch per batch interval, and only if something changed.
- The server sends a heartbeat every 2 s. It also sends a protocol ping every 30 s and drops a client that did not answer the previous one.

### Simulator

- Each price is calculated from seed, symbol and time. Nothing is stored. Live prices, reference prices and history all use the same function, so history ends at the live price and any two periods give the same price at the same moment.
- The function adds layers of smooth noise to the logarithm of a base price. The fastest layer changes over 1 second, and each next layer is twice as slow, up to about 4 years. Each layer's values come from a hash of seed, symbol, layer and position, blended smoothly between neighbouring positions. A layer's size grows with the square root of its duration, which gives roughly the spread of a random walk.
- A finished history point is the price at the last millisecond of its interval. The last point is the price at `asOf`.
- Each stock produces between one and five quotes a second, depending on the tick-rate setting.
- In `always` mode, `referencePrice` is the price 24 hours before the quote.

Market sessions in `schedule` mode:

- A session runs from 9:30 to 16:00 New York time, Monday to Friday, including the start and excluding the end. Daylight saving changes are handled.
- While the market is closed, the price is the one from the last millisecond of the latest session, and the quote carries that time. This keeps the final quote inside the session's last interval.
- `referencePrice` is the final price of the session before the one being shown. On a Saturday that is Thursday's close.
- History leaves out intervals with no trading time. An interval that is only partly inside a session uses its last trading price.
- At the close, the server sends the final quotes and then the new market status. At the opening, it sends the status first.

### Settings

Environment variables, validated at startup. An invalid value stops the server and names the variable.

| Setting | Default |
| --- | --- |
| Port | 3001 |
| Seed | A fixed value |
| Number of stocks | 50, at most 100 |
| Tick rate | Within 1–5 quotes a second per stock |
| Volatility | Higher than real markets; see Further Notes |
| Batch interval | 250 ms |
| Market hours | `always` |
| Connection drops | Off. When on, the server closes all sockets at the given interval |

### `PriceFeed` and reconnection

- Components ask for symbols and get back a release function. The feed counts requests per symbol, and sends one combined message for a group of changes.
- The stock list holds a subscription for all its stocks. Search and the favourites filter do not change it. This is cheap at our scale and avoids outdated prices when a filter is cleared.
- Each message is validated. An invalid or unknown one is logged and skipped, and the connection stays open.
- Each snapshot or update becomes one store action. A quote in an update is ignored unless it is newer than the stored one. A quote in a snapshot always replaces the stored one.
- Events from a closed socket are ignored.
- Quotes of symbols that nobody needs any more are removed.

| Rule | Value |
| --- | --- |
| Connection counted as lost | No message for 6 s, judged by comparing times and not by counting timer ticks |
| Connection attempt given up | After 10 s |
| Wait before retrying | Random from 0 to 1 s, then up to 2, 4, 8, 16 and 30 s; never below 250 ms; no limit on attempts |
| Retry at once | On "Retry now", when the network returns, or when the tab becomes visible while disconnected |
| Wait reset to the start | After a valid snapshot, not when the socket opens |
| Prices dimmed | 2 s after the connection is lost |

After a reconnect, the feed subscribes to everything in use, and history is loaded again.

| State | Status text |
| --- | --- |
| First connection | "Connecting…" |
| Live, after the first snapshot | "Live" |
| Connection lost | "Reconnecting… Prices from 14:32:05", with "Retry now" |
| Browser offline | "You're offline. Prices from 14:32:05", with "Retry now" |

"Prices from" is the time of the last message received. If no price has arrived yet, that part is left out. Losing the connection dims prices even when the market is closed, because the app can no longer tell whether it has opened.

### REST requests in the client

- Requests time out after 10 s. Network errors and 5xx responses are retried twice automatically; 4xx responses are not.
- The stock list is loaded once. History is cached by stock and period, and loaded again each time it is selected. The cached chart is shown meanwhile.
- A request for an earlier choice is cancelled or ignored.
- If the stock list fails, the list shows an error with Retry, and the detail asks the user to choose a stock once it loads.

### Chart

- An area chart that receives history in full, and then live quotes without a React render.
- After history loads, the latest quote is applied if it is not older than `asOf`. A quote in the last interval replaces the last point. A later one adds a point at `last.time + n × intervalMs`. An older one is ignored.
- When the market opens or closes, history is loaded again.
- Labels use local time through the library's formatters; timestamps are not shifted. 1Y and 5Y show UTC dates, so that nobody sees the previous day.
- The TradingView attribution stays visible.
- The official accessibility plugin is used, with its live announcements tuned so that price updates are not read aloud. A short text summary gives the period, start, end, low and high.
- Swiping vertically over the chart scrolls the page on a phone.

### Layout and navigation

- **From 1024 px:** detail on the left; a column of about 360 px on the right with the watchlist above all stocks. The watchlist takes at most 40% of the height, and each list scrolls on its own.
- **Below 1024 px:** one column in the order detail, watchlist, all stocks, with the header always visible. The page scrolls as a whole.
- The HTML order is the same in both.
- The header holds the app name, "Simulated data", the market badge when closed, the connection status and the Pause button.
- On a phone, a tap on a stock scrolls to its detail and moves focus to the detail heading. "Back to list" returns to the same row and restores focus. On a desktop, selecting a stock moves neither.
- Choosing a stock adds a browser history entry. Changing the period replaces the current one.
- With no stock in the URL, the app picks the first stock in the watchlist, or the first in the list. It decides once, when the list loads, and does not write it to the URL. Editing the watchlist later does not change it.
- An unknown stock shows "not found" in the detail. A missing or invalid period means 1D.

### Display

- Before the first price there is a skeleton. After 5 s without one, the app shows "—". A known price never turns back into a skeleton.
- The daily change is labelled "24h" in `always` mode. In `schedule` mode it is "Today" while the market is open and "Last session" while it is closed.
- The closed badge reads "Market closed" with the next opening in the user's local time.
- A changed price gets a light tint that fades in about 600 ms, at most once a second per row. There is no flash on a first price, a snapshot, a stock switch or a resume, or while prices are stale.
- The theme follows the system setting. Text contrast meets WCAG AA.
- Digits have equal width, so columns do not shift.

### Pause

- While paused, displayed prices, daily changes and the end of the chart stay still. The connection keeps running, and the connection and market status stay current.
- The latest quote of each stock is held back and applied in one step on resume.
- A stock with no price yet still receives its first one.
- The app shows clearly that it is paused. A reload ends the pause.
- History loaded while paused runs up to the moment it was loaded, so the chart may end at a newer price than the one displayed.

### Watchlist storage

- `localStorage` holds a version number and an ordered list of symbols. New stocks go to the end.
- Stored data is validated on reading and duplicates are removed. Invalid content or an unknown version gives an empty watchlist, and is not overwritten until the user makes a change.
- If reading or writing fails, the watchlist stays in memory and the app says once that it will not be saved.
- A saved symbol that is not in the stock list is hidden but kept.
- Changes made in another tab are picked up. If two tabs write at the same moment, the last one wins.

### Accessibility

- Rows use real buttons or links. The star is a separate button with a pressed state and a name that includes the stock.
- One polite status area announces connection changes that last longer than 2 s, and the number of search results. Prices are not in a live region.

## Testing Decisions

A good test uses the app the way its user does and checks what that user can observe. For the server, the user is a client that sends requests and messages. For the web app, it is a person looking at the page. A test does not inspect the store, call internal functions or count renders, so the inside can change without breaking it.

There are three seams, agreed with the project owner:

1. **The server as a whole.** Build the app with test settings and a controlled clock, then use real REST requests and a real socket. This covers:
   - responses and errors;
   - the same prices after a restart;
   - history that ends at the live price, and periods that agree with each other;
   - sessions, weekends and daylight saving changes;
   - subscriptions, snapshots, batching, unknown symbols, invalid messages and heartbeats;
   - invalid settings.
2. **The web app as a whole.** Render the app with fake `fetch`, `WebSocket` and clock, then act and check through the page. This covers:
   - the list, search, filter, detail, watchlist and URL;
   - loading and error states;
   - every reconnection rule, stale prices, and late, duplicate and invalid messages;
   - pause, the closed market and broken storage.
3. **The real system in a browser.** One or two Playwright scenarios:
   - a price updates; the server stops, and the page says it is reconnecting; the server starts again, and prices return to live;
   - select a stock, change the period, star the stock and reload; everything is kept, and the chart is visible.

Notes:

- The simulator and `PriceFeed` have no tests of their own. They are tested through seams 1 and 2.
- The chart library draws on a canvas, which the simulated browser does not support. In seam 2 a fake replaces the library, and tests check which points it ends up showing. This is a third-party boundary, like `fetch`. Real drawing is checked in seam 3.
- Fake server messages in seam 2 are built with the contracts' types, so they cannot drift from the real ones.
- Tests control time and random waits. They do not sleep.
- Stopping the server in seam 3 is more reliable than the connection-drops setting, because a random retry can succeed before the test sees the lost state.

Prior art: the server's health test already builds the app and sends it a request, and the web app's test already renders the whole app with a fake `fetch`. The placeholder page and its tests are replaced. The health endpoint and its test stay.

All tests run in GitHub Actions. `pnpm check` runs everything except Playwright, which has its own command.

## Out of Scope

- Orders, portfolio, balances, news and alerts.
- User accounts, and a watchlist shared between devices.
- Real market data.
- Holidays, shortened days, and pre-market and after-hours trading.
- Candles, volume, indicators and drawing tools.
- Sorting the lists and reordering the watchlist.
- A theme switch inside the app.
- Server-side search, pagination, several server instances and a database.
- Native mobile apps and server rendering.
- A hosted demo. It is decided once the local version works.

## Further Notes

**Build order.** `docs/plan.md` lists the steps. The scaffold is done. The README and `docs/ai-workflow.md` are part of the last step.

**Working assumptions.** The five points in `docs/open-questions.md` are still open with the author of the brief. This spec follows the assumption recorded for each.

**Volatility needs care.** A prototype measured five-year prices between 28 and 301 from a base of 100, at a daily volatility of 1.5%. Tripling that setting for every time scale would widen the range to roughly 2–2,700, which makes the 5Y chart look absurd. Aim for a $100 stock to change its displayed price about once a second while long periods stay plausible. If one setting cannot do both, raise only the short time scales and record the change in `docs/decisions.md`.

**Details settled in this spec.** The earlier documents left these open:

- the fields of the market status, and its own socket message;
- how prices, reference prices and history behave at the edges of a session;
- the daily change labels in `schedule` mode;
- one subscription for the whole list, whatever the filter;
- the default stock being chosen only once;
- what pausing means for new stocks and for the chart;
- no sorting and no theme switch.
