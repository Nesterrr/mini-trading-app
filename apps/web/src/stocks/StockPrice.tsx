import { formatPrice } from '../prices/format.ts';
import { useAppSelector } from '../store.ts';

/**
 * A stock's live price. It selects only its own quote, so a batch re-renders only the rows
 * that changed. It is not a live region: reading every change aloud would be noise.
 */
export function StockPrice({ symbol, currency }: { symbol: string; currency: string }) {
  const quote = useAppSelector((state) => state.quotes.bySymbol[symbol]);

  return (
    <span className="tabular-nums">
      {quote ? (
        formatPrice(quote.price, currency)
      ) : (
        <>
          <span aria-hidden="true">—</span>
          <span className="sr-only">No price yet</span>
        </>
      )}
    </span>
  );
}
