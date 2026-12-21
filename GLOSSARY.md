# Mini Trading App

A web app for following stock prices: a live list of stocks, a stock's detail with a price chart, and a watchlist. The prices are simulated.

## Stocks and prices

**Stock**:
A company's shares that the app can follow, with a symbol, a name and a currency.
_Avoid_: instrument, security, asset

**Symbol**:
The short key that identifies a stock, such as `AAPL` or `BRK.B`. The user sees it as the ticker.
_Avoid_: code, id

**Quote**:
A stock's price at one moment, together with its reference price.
_Avoid_: tick, price update

**Reference price**:
The price that the daily change is measured from. Its meaning depends on the market mode.
_Avoid_: previous close, open price

**Daily change**:
The difference between a stock's price and its reference price, as an amount and a percentage.
_Avoid_: delta, gain, performance

**Rising**, **Falling**:
Said of a stock whose daily change, as shown, is above or below zero. A stock whose price has just moved up can still be falling.
_Avoid_: up, down, green, red

## History

**History**:
A stock's past prices over a period, as a series of price points that ends at the current price.
_Avoid_: chart data, candles

**Period**:
The stretch of time a chart covers: 1D, 1W, 1M, 3M, 1Y or 5Y.
_Avoid_: range, timeframe

**Period switcher**:
The control in the stock detail that chooses the chart's period.
_Avoid_: range selector, timeframe tabs

**Interval**:
The stretch of time that one price point stands for. Each period has a fixed interval.
_Avoid_: bucket, resolution, granularity

**Price point**:
The last price within one interval, placed at the start of that interval.
_Avoid_: candle, bar, tick

## Market hours

**Market mode**:
Whether the market ever closes: in `always` mode it never does, and in `schedule` mode it is open only during sessions.
_Avoid_: trading mode

**Session**:
One stretch of trading: 9:30 to 16:00 New York time, Monday to Friday.
_Avoid_: trading day

**Market status**:
Whether the market is open now and, while it is closed, when it opens next.

**Final price**:
A stock's price at the end of the latest session, shown while the market is closed. It is valid, not stale.
_Avoid_: closing price, last price

## Live prices

**Provider**:
The source of stocks, quotes and history. Today it is the simulator; a real market data service can take its place.
_Avoid_: feed, vendor, data source

**Simulator**:
The provider that makes up prices. For the same settings and the same moment it always gives the same price.
_Avoid_: mock, fake market

**Tick**:
One step of the simulator's clock for a stock. A price can change only when a new tick starts, and the tick rate sets how many ticks a second each stock has. A tick is a moment inside the simulator, not a message: what reaches the client is a quote, in a snapshot or an update.
_Avoid_: step, frame

**Subscription**:
A client's request to receive quotes for a set of symbols.

**Snapshot**:
One message with the current quote of every stock a client has just subscribed to.
_Avoid_: initial state, full refresh

**Update**:
One message with the latest quote of each subscribed stock that has changed since the last update.
_Avoid_: tick, delta

**Heartbeat**:
A message with no content that the server sends at a fixed rate, so a client can tell a quiet connection from a dead one.
_Avoid_: ping, keep-alive

**Live**:
The state in which quotes arrive over a working connection.
_Avoid_: online, connected, real-time

**Stale**:
Said of a price shown after the connection was lost, which may no longer be current. A stock that has not moved, and a final price, are not stale.
_Avoid_: old, outdated, frozen

**Unavailable price**:
Said of a stock that still has no price some seconds after the app first asked for it. It is shown as a dash, never as zero or an empty cell. A stock that had a price and lost its connection is stale, not unavailable.
_Avoid_: missing, empty, no data

**Pause**:
Holding the displayed prices still while quotes keep arriving, until the user resumes.
_Avoid_: freeze, stop

## The user's view

**Selected stock**:
The stock whose detail and chart are shown. It is part of the page address.
_Avoid_: active stock, current stock

**Stock detail**:
The panel that shows the selected stock: its name, symbol, price, daily change and chart.
_Avoid_: details page, info panel, card

**Watchlist**:
The stocks the user has starred, in the order they were added, kept in this browser.
_Avoid_: favourites, portfolio

**Star**:
The button on a stock that adds it to the watchlist or, pressed again, removes it. To star a stock is to add it; to unstar it is to remove it.
_Avoid_: favourite button, heart, pin

**Favourites filter**:
The switch that narrows the list of all stocks to those in the watchlist.
_Avoid_: watchlist filter

**Price highlight**:
A brief background on a stock's price that fades soon after the price changes. It looks the same whichever way the price moved.
_Avoid_: flash, tint, blink

**Skeleton**:
A grey shape that stands where content will appear while it loads.
_Avoid_: placeholder, shimmer, loader
