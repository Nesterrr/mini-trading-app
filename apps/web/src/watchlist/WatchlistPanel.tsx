import { useEffect, useId, useRef } from 'react';
import { usePriceSubscription } from '../prices/price-feed-context.ts';
import { useSelectedSymbol } from '../stocks/selected-stock.ts';
import { skeletonClass } from '../stocks/skeleton.ts';
import { StockRow } from '../stocks/StockRow.tsx';
import { useStocks } from '../stocks/use-stocks.ts';
import { useAppSelector } from '../store.ts';
import { StarIcon } from './Star.tsx';

/** Where focus goes once an unstarred row has left: a row's star, or the heading. */
type FocusTarget = { symbol: string } | { heading: true };

/** The starred stocks with live prices, in the order they were added. */
export function WatchlistPanel() {
  const symbols = useAppSelector((state) => state.watchlist.symbols);
  const stocks = useStocks();
  const selectedSymbol = useSelectedSymbol();
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const focusTarget = useRef<FocusTarget>(null);

  const shown = symbols.flatMap((symbol) => {
    const stock = stocks.data?.find((candidate) => candidate.symbol === symbol);
    return stock ? [stock] : [];
  });
  // Its own subscription, so the prices stay live whatever the list of all stocks shows.
  usePriceSubscription(shown.map((stock) => stock.symbol));

  // Unstarring here removes the row with the focused star, so focus would fall to the page.
  // The click sets the target; it is used once the row has gone.
  useEffect(() => {
    const target = focusTarget.current;
    if (!target) return;
    focusTarget.current = null;
    if ('heading' in target) heading.current?.focus();
    else {
      const row = [...(list.current?.children ?? [])].find(
        (item) => item instanceof HTMLElement && item.dataset['symbol'] === target.symbol,
      );
      row?.querySelector('button')?.focus();
    }
  });

  /** The next row's star, else the previous row's, else the heading. */
  function focusAfterRemoving(index: number) {
    const neighbour = shown[index + 1] ?? shown[index - 1];
    focusTarget.current = neighbour ? { symbol: neighbour.symbol } : { heading: true };
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 ref={heading} id={headingId} tabIndex={-1} className="text-lg font-semibold outline-none">
        Watchlist
      </h2>
      {symbols.length > 0 && stocks.isPending ? (
        // One row per saved stock: some may turn out not to be in the list, but most will.
        <>
          <p className="sr-only">Loading watchlist…</p>
          <ul aria-hidden="true" className="flex flex-col gap-2">
            {symbols.map((symbol) => (
              <li key={symbol} className={`${skeletonClass} h-12 rounded-md`} />
            ))}
          </ul>
        </>
      ) : symbols.length > 0 && stocks.isError ? (
        // The list of all stocks shows the error and its Retry; a second one would be noise.
        <p className="py-2">Choose a stock once the list loads.</p>
      ) : symbols.length === 0 || (stocks.isSuccess && shown.length === 0) ? (
        // Shown at once, as an empty watchlist needs nothing from the list. Saved stocks that
        // the list does not hold count as none.
        <p className="flex items-center gap-2 py-2 text-slate-600 dark:text-slate-400">
          <StarIcon filled={false} className="size-5 shrink-0" />
          No stocks yet. Star a stock to follow it here.
        </p>
      ) : (
        <ul ref={list} role="list" aria-label="Watchlist" className="flex flex-col">
          {shown.map((stock, index) => (
            <StockRow
              key={stock.symbol}
              stock={stock}
              selected={stock.symbol === selectedSymbol}
              // Every row here is starred, so its star always removes it.
              onStarToggled={() => focusAfterRemoving(index)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
