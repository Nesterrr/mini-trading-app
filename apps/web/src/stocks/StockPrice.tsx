import { formatPrice } from '../prices/format.ts';
import { useAppSelector } from '../store.ts';
import { skeletonClass } from './skeleton.ts';

/**
 * A stock's live price. It selects only its own quote, so a batch re-renders only the rows
 * that changed. It is not a live region: reading every change aloud would be noise.
 */
export function StockPrice({ symbol, currency }: { symbol: string; currency: string }) {
  const quote = useAppSelector((state) => state.quotes.bySymbol[symbol]);
  const unavailable = useAppSelector((state) => state.quotes.unavailable[symbol] === true);

  return (
    <span className="tabular-nums">
      {quote ? (
        formatPrice(quote.price, currency)
      ) : unavailable ? (
        <>
          <span aria-hidden="true">—</span>
          <span className="sr-only">Price unavailable</span>
        </>
      ) : (
        <>
          <span aria-hidden="true" className={`${skeletonClass} h-5 w-20 rounded`} />
          <span className="sr-only">Loading price</span>
        </>
      )}
    </span>
  );
}
