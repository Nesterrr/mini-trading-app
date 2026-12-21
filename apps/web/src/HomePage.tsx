import { StockDetail } from './stocks/StockDetail.tsx';
import { StockList } from './stocks/StockList.tsx';
import { WatchlistPanel } from './watchlist/WatchlistPanel.tsx';

/**
 * The stock detail, the watchlist and the list of all stocks. From 1024 px the detail sits on
 * the left and a column on the right holds the watchlist, at most 40% of its height, above
 * the list; each list scrolls on its own. Below, they stack. The HTML order is the same at
 * every width.
 */
export function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 lg:grid lg:min-h-0 lg:max-w-6xl lg:flex-1 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
      <StockDetail />
      <div className="flex flex-col gap-6 lg:min-h-0">
        {/* The padding keeps a row's focus ring inside the scrolling column, which clips it. */}
        <div className="lg:max-h-[40%] lg:shrink-0 lg:overflow-y-auto lg:p-1">
          <WatchlistPanel />
        </div>
        <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:p-1">
          <StockList />
        </div>
      </div>
    </main>
  );
}
