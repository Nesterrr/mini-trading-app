// A stand-in for `lightweight-charts`, which draws on a canvas that jsdom does not have.
// `test-setup.ts` puts it in place of the library for every web app test. It records what
// the app hands the library, so a test can check which points the chart ends up showing.
// Real drawing is checked by the browser tests.

interface FakeSeries {
  data: unknown[];
}

interface FakeChartRecord {
  container: HTMLElement;
  options: Record<string, unknown>;
  series: FakeSeries[];
  removed: boolean;
}

export const charts: FakeChartRecord[] = [];

export const AreaSeries = { type: 'Area' };

/** The library's kinds of time scale label, with its values. */
export const TickMarkType = { Year: 0, Month: 1, DayOfMonth: 2, Time: 3, TimeWithSeconds: 4 };

export function createChart(container: HTMLElement, options: Record<string, unknown> = {}) {
  const record: FakeChartRecord = { container, options, series: [], removed: false };
  charts.push(record);
  return {
    addSeries() {
      const series: FakeSeries = { data: [] };
      record.series.push(series);
      return {
        setData(data: unknown[]) {
          series.data = [...data];
        },
      };
    },
    // A shallow merge, while the library merges deeply: enough while the app always passes
    // whole option groups such as `localization` and `timeScale`.
    applyOptions(options: Record<string, unknown>) {
      record.options = { ...record.options, ...options };
    },
    timeScale: () => ({ fitContent() {} }),
    remove() {
      record.removed = true;
    },
  };
}

/** Clears the record between tests. */
export function resetCharts() {
  charts.length = 0;
}

/** The chart on the page now: the last one created and not removed. */
export function shownChart(): FakeChartRecord | undefined {
  return charts.findLast((chart) => !chart.removed);
}

/** The points the chart on the page shows, as the library received them. */
export function shownPoints(): unknown[] | undefined {
  return shownChart()?.series[0]?.data;
}

type TimeFormatter = (seconds: number) => string;
type TickMarkFormatter = (seconds: number, type: number, locale: string) => string | null;

/** The label the chart on the page gives a time under the crosshair, in seconds. */
export function crosshairLabel(seconds: number): string {
  const localization = shownChart()?.options['localization'] as
    { timeFormatter?: TimeFormatter } | undefined;
  if (!localization?.timeFormatter) throw new Error('The chart has no time formatter');
  return localization.timeFormatter(seconds);
}

/** The label the chart on the page puts on its time scale at `seconds`. */
export function timeScaleLabel(seconds: number, type: keyof typeof TickMarkType): string | null {
  const timeScale = shownChart()?.options['timeScale'] as
    { tickMarkFormatter?: TickMarkFormatter } | undefined;
  if (!timeScale?.tickMarkFormatter) throw new Error('The chart has no tick mark formatter');
  return timeScale.tickMarkFormatter(seconds, TickMarkType[type], 'en-US');
}
