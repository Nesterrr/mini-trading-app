import { PeriodSchema } from '@mini-trading/contracts';
import { useNavigate } from '@tanstack/react-router';
import { useSelectedPeriod } from './selected-period.ts';

/**
 * Buttons rather than links: a period changes the chart, not the page. Choosing one writes
 * the stock too, so a reload keeps a stock that the first visit chose, and replaces the
 * current history entry, so Back does not step through periods.
 */
export function PeriodSwitcher({ symbol }: { symbol: string }) {
  const current = useSelectedPeriod();
  const navigate = useNavigate();

  return (
    <div role="group" aria-label="Chart period" className="flex gap-1">
      {PeriodSchema.options.map((period) => (
        <button
          key={period}
          type="button"
          aria-pressed={period === current}
          onClick={() => void navigate({ to: '/', search: { symbol, period }, replace: true })}
          className="rounded-md px-2.5 py-1 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-pressed:bg-slate-200 dark:hover:bg-slate-800 dark:aria-pressed:bg-slate-700"
        >
          {period}
        </button>
      ))}
    </div>
  );
}
