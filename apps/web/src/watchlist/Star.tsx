import type { Stock } from '@mini-trading/contracts';
import { useNavigate } from '@tanstack/react-router';
import { useSelectedPeriod } from '../chart/selected-period.ts';
import { useSelectedSymbol } from '../stocks/selected-stock.ts';
import { useAppDispatch, useAppSelector } from '../store.ts';
import { starToggled } from './watchlist-slice.ts';

/**
 * The button that adds a stock to the watchlist or removes it. Its name says which stock, as
 * a screen reader lists it among many stars. Starring keeps the selected stock but, like any
 * user action, writes it and the period to the URL in place, so a reload keeps a stock that
 * the first visit chose.
 */
export function Star({ stock, onToggled }: { stock: Stock; onToggled?: (() => void) | undefined }) {
  const starred = useAppSelector((state) => state.watchlist.symbols.includes(stock.symbol));
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const selectedSymbol = useSelectedSymbol();
  const period = useSelectedPeriod();
  const label = `${stock.name} (${stock.symbol})`;

  return (
    <button
      type="button"
      aria-pressed={starred}
      aria-label={starred ? `Remove ${label} from watchlist` : `Add ${label} to watchlist`}
      onClick={() => {
        dispatch(starToggled(stock.symbol));
        void navigate({ to: '/', search: { symbol: selectedSymbol, period }, replace: true });
        onToggled?.();
      }}
      className="relative shrink-0 rounded p-1 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-pressed:text-amber-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:aria-pressed:text-amber-400"
    >
      <StarIcon filled={starred} />
    </button>
  );
}

/** The star's shape: an outline, or filled for a stock in the watchlist. Decorative. */
export function StarIcon({
  filled,
  className = 'size-5',
}: {
  filled: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinejoin="round"
    >
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
    </svg>
  );
}
