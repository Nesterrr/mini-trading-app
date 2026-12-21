import { useId, useMemo, useRef, useState } from 'react';
import { usePriceSubscription } from '../prices/price-feed-context.ts';
import { filterStocks, normaliseSearch, resultsMessage } from './search.ts';
import { PriceCell } from './PriceCell.tsx';
import { RowLink } from './RowLink.tsx';
import { skeletonClass } from './skeleton.ts';
import { useSelectedSymbol } from './selected-stock.ts';
import { useStocks } from './use-stocks.ts';

const skeletonRows = 8;

const buttonClass =
  'rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:hover:bg-slate-800';

export function StockList() {
  const stocks = useStocks();
  const selectedSymbol = useSelectedSymbol();
  const [searchText, setSearchText] = useState('');
  const searchId = useId();
  const searchBox = useRef<HTMLInputElement>(null);

  function clearSearch() {
    setSearchText('');
    searchBox.current?.focus();
  }

  // One subscription for the whole list, whatever the search shows, so prices are
  // current when a search is cleared.
  const symbols = useMemo(() => stocks.data?.map((stock) => stock.symbol) ?? [], [stocks.data]);
  usePriceSubscription(symbols);

  const search = normaliseSearch(searchText);
  const shown = stocks.isSuccess ? filterStocks(stocks.data, search) : [];

  return (
    <section aria-labelledby="all-stocks-heading" className="flex flex-col gap-3">
      <h2 id="all-stocks-heading" className="text-lg font-semibold">
        All stocks
      </h2>

      <div className="flex flex-col gap-1">
        <label htmlFor={searchId} className="text-sm font-medium">
          Search stocks
        </label>
        <input
          ref={searchBox}
          id={searchId}
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="Name or ticker"
          autoComplete="off"
          spellCheck={false}
          className="rounded-md border border-slate-300 bg-transparent px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700"
        />
      </div>

      <p role="status" className="sr-only">
        {stocks.isSuccess && search !== '' ? resultsMessage(shown.length) : ''}
      </p>

      {stocks.isPending ? (
        <>
          <p className="sr-only">Loading stocks…</p>
          <ul aria-hidden="true" className="flex flex-col gap-2">
            {Array.from({ length: skeletonRows }, (_, index) => (
              <li key={index} className={`${skeletonClass} h-12 rounded-md`} />
            ))}
          </ul>
        </>
      ) : stocks.isError ? (
        <div className="flex flex-col items-start gap-2 py-4">
          <p role="alert">Couldn't load the stocks.</p>
          <button type="button" onClick={() => void stocks.refetch()} className={buttonClass}>
            Retry
          </button>
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-start gap-2 py-4">
          <p>No stocks match “{searchText.trim()}”.</p>
          <button type="button" onClick={clearSearch} className={buttonClass}>
            Clear search
          </button>
        </div>
      ) : (
        <ul
          // Safari drops list semantics from a list without markers.
          role="list"
          aria-label="All stocks"
          className="flex flex-col"
        >
          {shown.map((stock) => {
            const selected = stock.symbol === selectedSymbol;
            return (
              <li
                key={stock.symbol}
                // The focus ring goes round the whole row, which the link covers.
                className={`relative flex items-center justify-between gap-3 border-b border-l-4 border-b-slate-200 py-2 pr-1 pl-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600 dark:border-b-slate-800 ${
                  selected
                    ? 'border-l-blue-600 bg-blue-50 dark:border-l-blue-400 dark:bg-blue-950'
                    : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-900'
                }`}
              >
                {/* The link's area covers the whole row; its name is only the stock's name and
                  ticker, so it does not change with every price. */}
                <RowLink
                  to="/"
                  search={{ symbol: stock.symbol }}
                  selected={selected}
                  className="flex min-w-0 flex-col outline-none after:absolute after:inset-0"
                >
                  <span className="truncate">{stock.name}</span>
                  <span className="font-mono text-sm text-slate-600 dark:text-slate-400">
                    {stock.symbol}
                  </span>
                </RowLink>
                <PriceCell symbol={stock.symbol} currency={stock.currency} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
