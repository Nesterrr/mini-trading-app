import { StockDetail } from './stocks/StockDetail.tsx';
import { StockList } from './stocks/StockList.tsx';

/**
 * The stock detail and the list. From 1024 px they sit side by side and the list scrolls on
 * its own; below, they stack. The HTML order is the same at every width.
 */
export function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 lg:grid lg:min-h-0 lg:max-w-6xl lg:flex-1 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
      <StockDetail />
      {/* The padding keeps a row's focus ring inside the scrolling column, which clips it. */}
      <div className="lg:min-h-0 lg:overflow-y-auto lg:p-1">
        <StockList />
      </div>
    </main>
  );
}
