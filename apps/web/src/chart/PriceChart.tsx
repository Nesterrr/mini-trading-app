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

/**
 * How the chart labels times. The library works in UTC only, so labels are made here from the
 * unshifted timestamps: `local` in the browser's own time zone, `utc` as UTC dates, for daily
 * and weekly points that start at midnight UTC and would otherwise show as the day before
 * west of Greenwich.
 */
export type ChartDates = 'local' | 'utc';

const crosshairFormats: Record<ChartDates, Intl.DateTimeFormat> = {
  local: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
  utc: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }),
};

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

/** What a time scale label shows, for each kind of label. */
const tickMarkFormats: Record<TickMarkType, Intl.DateTimeFormatOptions> = {
  [TickMarkType.Year]: { year: 'numeric' },
  [TickMarkType.Month]: { month: 'short' },
  [TickMarkType.DayOfMonth]: { month: 'short', day: 'numeric' },
  [TickMarkType.Time]: { hour: 'numeric', minute: '2-digit' },
  [TickMarkType.TimeWithSeconds]: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
};

function labelOptions(dates: ChartDates) {
  const timeZone = dates === 'utc' ? 'UTC' : undefined;
  return {
    localization: { timeFormatter: (time: Time) => crosshairFormats[dates].format(toDate(time)) },
    timeScale: {
      timeVisible: dates === 'local',
      tickMarkFormatter: (time: Time, type: TickMarkType, locale: string) =>
        toDate(time).toLocaleString(locale, { ...tickMarkFormats[type], timeZone }),
    },
  };
}

/**
 * An area chart of price points. The only module that knows about Lightweight Charts, so the
 * library can be replaced.
 */
export function PriceChart({ points, dates }: { points: PricePoint[]; dates: ChartDates }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi>(null);
  const seriesRef = useRef<ReturnType<IChartApi['addSeries']>>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    // Chosen when the chart is made, so the page stays readable in either scheme. Following a
    // change of scheme while the page is open belongs to the themes in #8.
    const dark = window.matchMedia(darkScheme).matches;
    // The licence asks for a link to TradingView. Ours sits under the chart, where it
    // covers no prices and a screen reader finds it, so the logo is off in `themeOptions`.
    const chart = createChart(container, {
      ...themeOptions(dark),
      autoSize: true,
    });
    chartRef.current = chart;
    seriesRef.current = chart.addSeries(AreaSeries, seriesOptions(dark));
    return () => {
      chartRef.current = null;
      seriesRef.current = null;
      chart.remove();
    };
  }, []);

  useEffect(() => {
    // After the chart is made, and again when another period needs other labels.
    chartRef.current?.applyOptions(labelOptions(dates));
  }, [dates]);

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
