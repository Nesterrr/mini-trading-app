import type { Stock } from '@mini-trading/contracts';
import { useSelectedPeriod } from '../chart/selected-period.ts';
import { Star } from '../watchlist/Star.tsx';
import { PriceCell } from './PriceCell.tsx';
import { RowLink } from './RowLink.tsx';

/** A stock's row, in the list of all stocks and in the watchlist. */
export function StockRow({
  stock,
  selected,
  onStarToggled,
}: {
  stock: Stock;
  selected: boolean;
  onStarToggled?: () => void;
}) {
  const period = useSelectedPeriod();

  return (
    <li
      data-symbol={stock.symbol}
      // The focus ring goes round the whole row when the link, which covers it, has focus;
      // the star draws its own.
      className={`relative flex items-center gap-3 border-b border-l-4 border-b-slate-200 py-2 pr-1 pl-2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-blue-600 dark:border-b-slate-800 ${
        selected
          ? 'border-l-blue-600 bg-blue-50 dark:border-l-blue-400 dark:bg-blue-950'
          : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-900'
      }`}
    >
      {/* The link's area covers the whole row; its name is only the stock's name and
        ticker, so it does not change with every price. */}
      <RowLink
        to="/"
        // The period belongs to the page, so another stock keeps it.
        search={{ symbol: stock.symbol, period }}
        selected={selected}
        className="flex min-w-0 flex-1 flex-col outline-none after:absolute after:inset-0"
      >
        <span className="truncate">{stock.name}</span>
        <span className="font-mono text-sm text-slate-600 dark:text-slate-400">{stock.symbol}</span>
      </RowLink>
      <PriceCell symbol={stock.symbol} currency={stock.currency} />
      {/* A separate button, never inside the link; `relative` lifts it above the link's
        overlay so that it takes its own clicks. */}
      <Star stock={stock} onToggled={onStarToggled} />
    </li>
  );
}
