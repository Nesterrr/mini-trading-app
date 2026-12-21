import { buttonClass } from '../stocks/button.ts';
import { skeletonClass } from '../stocks/skeleton.ts';
import { PriceChart } from './PriceChart.tsx';
import { useHistory } from './use-history.ts';

/** The selected stock's chart: its 1D history until #22 adds the period switcher. */
export function StockChart({ symbol }: { symbol: string }) {
  const history = useHistory(symbol, '1D');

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
  return <PriceChart points={history.data.points} />;
}
