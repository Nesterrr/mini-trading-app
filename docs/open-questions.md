# Open questions

Points the brief leaves open. Each has a working assumption, so nothing here blocks development.

## 1. Where should the watchlist live?

**Question:** Should a watchlist be tied to a user and follow them across devices, or is keeping it in one browser enough?

| Option | Pros | Cons |
| --- | --- | --- |
| Browser (`localStorage`) | Simplest; survives a reload and a browser restart; no user identity needed | One browser only; lost when site data is cleared |
| Session (`sessionStorage`) | Equally simple | Lost when the tab is closed |
| Server | Can sync across devices; can feed server-side features such as alerts | Needs a user identity, an API and persistent storage |

**Working assumption:** Browser, `localStorage`.

**If the answer is different:** Moving to the server adds user identity, watchlist endpoints and a database.

**Status:** Open

## 2. What scale should the app be designed for?

**Question:** How many stocks, concurrent users and price updates per second should we expect?

**Working assumption:** One server process, about 50–100 stocks, 1–5 updates per second per stock.

**If the answer is different:** Thousands of stocks would need server-side search and pagination. Many concurrent users would need several server instances sharing one price feed, for example through Redis pub/sub.

**Status:** Open

## 3. What should the stock list show?

**Question:** Beyond name and current price, which fields matter to the user: ticker, daily change, volume, market cap, a mini chart?

**Working assumption:** Name, ticker, price and daily change. The watchlist has its own panel on the main screen rather than a separate page, and the list can also be filtered to favourites.

**If the answer is different:** Extra fields extend the stock contract and the simulator. Fields that change live also add to the socket traffic.

**Status:** Open

## 4. Should the project follow the stack in the job posting?

**Question:** The posting lists React, TypeScript, Redux and TanStack Query, among others. Should the assignment use that stack, or is the choice free?

**Working assumption:** Follow it where it fits a web app, so client state uses Redux Toolkit.

**If the answer is different:** Only the client state layer is affected. The server, the contracts and most of the UI stay the same.

**Status:** Open

## 5. Should the app model market opening hours?

**Question:** Should the market open and close as a real exchange does, or should prices move at all times? If it closes, are holidays, shortened days, and pre-market and after-hours trading in scope?

**Working assumption:** The app supports a closed market, and a setting controls whether the market closes. Holidays, shortened days and extended hours are out of scope.

**If the answer is different:** If prices always move, the setting stays on "always open". Extended hours would need more market states and separate prices for them.

**Status:** Open
