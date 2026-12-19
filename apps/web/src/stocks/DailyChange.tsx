import { dailyChange, formatPercentChange, type Direction } from '../prices/daily-change.ts';
import { useAppSelector } from '../store.ts';

const arrows: Record<Direction, string> = { rising: '▲', falling: '▼', flat: '' };

// Colour only repeats what the sign and arrow say (story 5). Contrast on the plain row and
// on the price highlight (WCAG AA needs 4.5:1): light emerald-700 5.4 / 4.8, red-700
// 6.4 / 5.8; dark emerald-400 10.4 / 8.5, red-400 7.0 / 5.7.
const colours: Record<Direction, string> = {
  rising: 'text-emerald-700 dark:text-emerald-400',
  falling: 'text-red-700 dark:text-red-400',
  flat: '',
};

/** A stock's daily change in percent. Not a live region, like the price. */
export function DailyChange({ symbol }: { symbol: string }) {
  const quote = useAppSelector((state) => state.quotes.bySymbol[symbol]);
  if (!quote) return null;

  const change = dailyChange(quote);
  const arrow = arrows[change.direction];

  return (
    <span className={`text-sm tabular-nums ${colours[change.direction]}`}>
      {arrow && <span aria-hidden="true">{arrow}</span>}
      {arrow && ' '}
      {formatPercentChange(change)}
    </span>
  );
}
