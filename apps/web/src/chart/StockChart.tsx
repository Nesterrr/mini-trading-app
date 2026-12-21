import { buttonClass } from '../stocks/button.ts';
import { skeletonClass } from '../stocks/skeleton.ts';
import { PeriodSwitcher } from './PeriodSwitcher.tsx';
import { PriceChart } from './PriceChart.tsx';
import { useSelectedPeriod } from './selected-period.ts';
import { useHistory } from './use-history.ts';

const day = 24 * 60 * 60_000;

/** The selected stock's chart over the selected period, with the period switcher. */
export function StockChart({ symbol }: { symbol: string }) {
  return (
    <div className="flex flex-col gap-2">
      <PeriodSwitcher symbol={symbol} />
      <ChartBody symbol={symbol} />
    </div>
  );
}

function ChartBody({ symbol }: { symbol: string }) {
  const period = useSelectedPeriod();
  const history = useHistory(symbol, period);

  if (history.isPending) {
    return (
      <>
        <p className="sr-only">Loading chart…</p>
        <div aria-hidden="true" className={`${skeletonClass} h-72 w-full rounded`} />
      </>
    );
  }
  if (history.isError) {
    // As tall as the chart, so the page does not jump when it appears.
    return (
      <div className="flex h-72 flex-col items-start justify-center gap-2">
        <p role="alert">Couldn't load the chart.</p>
        <button type="button" onClick={() => void history.refetch()} className={buttonClass}>
          Retry
        </button>
      </div>
    );
  }
  // Points a day or more apart start at midnight UTC (1Y and 5Y), so they are labelled with UTC
  // dates. Taken from the history rather than a list of periods, which only the server keeps.
  const dates = history.data.intervalMs >= day ? 'utc' : 'local';
  return <PriceChart points={history.data.points} dates={dates} />;
}
