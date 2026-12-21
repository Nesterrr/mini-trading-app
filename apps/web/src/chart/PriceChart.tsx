import type { PricePoint } from '@mini-trading/contracts';
import {
  AreaSeries,
  createChart,
  TickMarkType,
  type IChartApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useEffect, useRef } from 'react';

// The library works in UTC only. Labels are made here in the browser's own time zone, from
// the unshifted timestamps, so that every time on the chart is local.
const crosshairFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const darkScheme = '(prefers-color-scheme: dark)';

/** Tailwind's slate and blue, as the rest of the page uses them in each scheme. */
function colours(dark: boolean) {
  return dark
    ? { text: '#94a3b8', grid: '#1e293b', line: '#60a5fa', fill: 'rgba(96, 165, 250, 0.25)' }
    : { text: '#475569', grid: '#e2e8f0', line: '#2563eb', fill: 'rgba(37, 99, 235, 0.2)' };
}

function themeOptions(dark: boolean) {
  const { text, grid } = colours(dark);
  return {
    layout: { background: { color: 'transparent' }, textColor: text, attributionLogo: false },
    grid: { vertLines: { color: grid }, horzLines: { color: grid } },
  };
}

function seriesOptions(dark: boolean) {
  const { line, fill } = colours(dark);
  return { lineColor: line, topColor: fill, bottomColor: 'rgba(0, 0, 0, 0)' };
}

/** Our points carry UTC timestamps in seconds, never the library's other time forms. */
function toDate(time: Time): Date {
  if (typeof time !== 'number') throw new Error('Expected a UTC timestamp');
  return new Date(time * 1000);
}

function tickMarkLabel(time: Time, type: TickMarkType, locale: string): string {
  const options: Intl.DateTimeFormatOptions =
    type === TickMarkType.Year
      ? { year: 'numeric' }
      : type === TickMarkType.Month
        ? { month: 'short' }
        : type === TickMarkType.DayOfMonth
          ? { month: 'short', day: 'numeric' }
          : type === TickMarkType.Time
            ? { hour: 'numeric', minute: '2-digit' }
            : { hour: 'numeric', minute: '2-digit', second: '2-digit' };
  return toDate(time).toLocaleString(locale, options);
}

/**
 * An area chart of price points. The only module that knows about Lightweight Charts, so the
 * library can be replaced.
 */
export function PriceChart({ points }: { points: PricePoint[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi>(null);
  const seriesRef = useRef<ReturnType<IChartApi['addSeries']>>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const scheme = window.matchMedia(darkScheme);
    // The licence asks for a link to TradingView. Ours sits under the chart, where it
    // covers no prices and a screen reader finds it, so the logo is off in `themeOptions`.
    const chart = createChart(container, {
      ...themeOptions(scheme.matches),
      autoSize: true,
      localization: { timeFormatter: (time: Time) => crosshairFormat.format(toDate(time)) },
      timeScale: { timeVisible: true, tickMarkFormatter: tickMarkLabel },
    });
    const series = chart.addSeries(AreaSeries, seriesOptions(scheme.matches));
    chartRef.current = chart;
    seriesRef.current = series;
    const followScheme = () => {
      chart.applyOptions(themeOptions(scheme.matches));
      series.applyOptions(seriesOptions(scheme.matches));
    };
    scheme.addEventListener('change', followScheme);
    return () => {
      scheme.removeEventListener('change', followScheme);
      chartRef.current = null;
      seriesRef.current = null;
      chart.remove();
    };
  }, []);

  useEffect(() => {
    // The library counts time in seconds; our times are milliseconds.
    seriesRef.current?.setData(
      points.map((point) => ({ time: (point.time / 1000) as UTCTimestamp, value: point.price })),
    );
    // The whole period in view, rather than the library's default spacing between points.
    chartRef.current?.timeScale().fitContent();
  }, [points]);

  return (
    <div className="flex flex-col gap-1">
      <div ref={containerRef} className="h-72 w-full" />
      <p className="text-xs text-slate-600 dark:text-slate-400">
        <a
          href="https://www.tradingview.com/"
          className="underline hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Chart by TradingView
        </a>
      </p>
    </div>
  );
}
