import { useEffect, useRef, useState } from 'react';
import { useAppSelector } from '../store.ts';
import { DailyChange } from './DailyChange.tsx';
import { StockPrice } from './StockPrice.tsx';

const highlightMs = 600;
const minHighlightGapMs = 1000;

/**
 * A stock's price and daily change, with a price highlight when an update moves the price.
 * The highlight is the same whichever way the price moved: a falling stock can tick up.
 */
export function PriceCell({ symbol, currency }: { symbol: string; currency: string }) {
  const moves = useAppSelector((state) => state.quotes.moves[symbol] ?? 0);
  // Moves made before this cell was shown, such as while a search hid the row, are not news.
  const shownMoves = useRef(moves);
  const [highlighted, setHighlighted] = useState(false);
  const lastHighlightAt = useRef(-Infinity);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Leading edge only: a move within a second of the last highlight changes the price
  // quietly, and no highlight is added when that second ends.
  useEffect(() => {
    if (moves <= shownMoves.current) return;
    shownMoves.current = moves;
    const now = Date.now();
    if (now - lastHighlightAt.current < minHighlightGapMs) return;
    lastHighlightAt.current = now;
    setHighlighted(true);
    timer.current = setTimeout(() => setHighlighted(false), highlightMs);
  }, [moves]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <span
      data-highlighted={highlighted || undefined}
      className="flex flex-col items-end rounded px-1 [--price-highlight:var(--color-amber-100)] data-highlighted:animate-price-highlight dark:[--price-highlight:color-mix(in_oklab,var(--color-amber-900)_40%,transparent)]"
    >
      <StockPrice symbol={symbol} currency={currency} />
      <DailyChange symbol={symbol} />
    </span>
  );
}
