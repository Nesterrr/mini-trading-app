import { useId } from 'react';
import { StockChart } from '../chart/StockChart.tsx';
import { usePriceSubscription } from '../prices/price-feed-context.ts';
import { PriceCell } from './PriceCell.tsx';
import { skeletonClass } from './skeleton.ts';
import { useSelectedSymbol } from './selected-stock.ts';
import { useStocks } from './use-stocks.ts';
import { Star } from '../watchlist/Star.tsx';

/** The selected stock's name, ticker and price. */
export function StockDetail() {
  const symbol = useSelectedSymbol();
  const stocks = useStocks();
  const headingId = useId();
  const stock = stocks.data?.find((candidate) => candidate.symbol === symbol);
  // Its own subscription, so the price stays live whatever the list shows.
  usePriceSubscription(stock ? [stock.symbol] : []);

  return (
    <section aria-label="Stock detail" className="flex flex-col gap-2">
      {stocks.isPending && (
        <>
          <p className="sr-only">Loading stock…</p>
          <div aria-hidden="true" className="flex flex-col gap-2">
            <span className={`${skeletonClass} h-8 w-64 rounded`} />
            <span className={`${skeletonClass} h-5 w-16 rounded`} />
            <span className={`${skeletonClass} h-10 w-40 rounded`} />
          </div>
        </>
      )}
      {stocks.isError && (
        // The list shows the error and its Retry; saying it twice would be noise.
        <p className="py-4">Choose a stock once the list loads.</p>
      )}
      {stocks.isSuccess && !stock && (
        // A symbol is an opaque key, so "aapl" is not "AAPL".
        <p className="py-4">Stock “{symbol}” not found. Choose a stock from the list.</p>
      )}
      {stock && (
        <>
          <div className="flex items-start gap-2">
            <div className="flex flex-col">
              <h2 id={headingId} className="text-2xl font-semibold">
                {stock.name}
              </h2>
              <span className="font-mono text-slate-600 dark:text-slate-400">{stock.symbol}</span>
            </div>
            <Star stock={stock} />
          </div>
          {/* "24h" until market hours arrive in #7. The key gives each stock a fresh cell,
              so moves and highlights of the stock shown before are not carried over. */}
          <PriceCell
            key={stock.symbol}
            symbol={stock.symbol}
            currency={stock.currency}
            variant="detail"
            changeLabel="24h"
          />
          <StockChart key={`chart-${stock.symbol}`} symbol={stock.symbol} />
        </>
      )}
    </section>
  );
}
