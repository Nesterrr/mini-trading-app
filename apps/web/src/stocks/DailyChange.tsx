import {
  dailyChange,
  formatAmountChange,
  formatPercentChange,
  type Direction,
} from '../prices/daily-change.ts';
import { useAppSelector } from '../store.ts';
import { skeletonClass } from './skeleton.ts';

const arrows: Record<Direction, string> = { rising: '▲', falling: '▼', flat: '' };

// Colour only repeats what the sign and arrow say (story 5).
const colours: Record<Direction, string> = {
  rising: 'text-emerald-700 dark:text-emerald-400',
  falling: 'text-red-700 dark:text-red-400',
  flat: '',
};

/**
 * A stock's daily change in percent or, with `withAmount`, as an amount in its currency and
 * a percent.
 * Not a live region, like the price.
 */
export function DailyChange({
  symbol,
  currency,
  withAmount = false,
}: {
  symbol: string;
  currency: string;
  withAmount?: boolean;
}) {
  const quote = useAppSelector((state) => state.quotes.bySymbol[symbol]);
  // An unavailable price shows one dash, under the price's own label; a second would be noise.
  const unavailable = useAppSelector((state) => state.quotes.unavailable[symbol] === true);
  if (!quote && unavailable) return null;
  if (!quote)
    return <span aria-hidden="true" className={`${skeletonClass} mt-1 h-4 w-14 rounded`} />;

  const change = dailyChange(quote);
  const arrow = arrows[change.direction];

  return (
    <span className={`text-sm tabular-nums ${colours[change.direction]}`}>
      {arrow && <span aria-hidden="true">{arrow}</span>}
      {arrow && ' '}
      {withAmount
        ? `${formatAmountChange(change, currency)} (${formatPercentChange(change)})`
        : formatPercentChange(change)}
    </span>
  );
}
