import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { crosshairLabel, shownPoints, timeScaleLabel } from './test-chart.ts';
import type { Period } from '@mini-trading/contracts';
import { history, renderLive, rowOf, time, type HistoryResponder } from './test-live.tsx';

const hour = 60 * 60_000;
const day = 24 * hour;

/** Each period's interval, as the spec gives it. */
const intervals: Record<Period, number> = {
  '1D': 5 * 60_000,
  '1W': hour / 2,
  '1M': 2 * hour,
  '3M': 6 * hour,
  '1Y': day,
  '5Y': 7 * day,
};

/** Answers each period with two points at that period's interval. */
const historyAtIntervals: HistoryResponder = (symbol, period) =>
  Promise.resolve(
    Response.json(history(symbol, [1, 2], { period, intervalMs: intervals[period] })),
  );

function periodSwitcher() {
  return within(screen.getByRole('region', { name: 'Stock detail' })).getByRole('group', {
    name: 'Chart period',
  });
}

function periodButton(period: string) {
  return within(periodSwitcher()).getByRole('button', { name: period });
}

it('offers six periods with 1D current, and shows the period chosen', async () => {
  await renderLive({
    url: '/?symbol=MSFT',
    respondToHistory: (symbol, period) =>
      Promise.resolve(
        Response.json(
          period === '1W'
            ? history(symbol, [300, 305], { period, intervalMs: hour / 2 })
            : history(symbol, [310, 312.5, 311]),
        ),
      ),
  });
  await waitFor(() => expect(shownPoints()).toHaveLength(3));

  const buttons = within(periodSwitcher()).getAllByRole('button');
  expect(buttons.map((button) => button.textContent)).toEqual(['1D', '1W', '1M', '3M', '1Y', '5Y']);
  expect(periodButton('1D')).toHaveAttribute('aria-pressed', 'true');
  expect(periodButton('1W')).toHaveAttribute('aria-pressed', 'false');

  await userEvent.click(periodButton('1W'));

  const seconds = time / 1000;
  await waitFor(() =>
    expect(shownPoints()).toEqual([
      { time: seconds - 1800, value: 300 },
      { time: seconds, value: 305 },
    ]),
  );
  expect(periodButton('1W')).toHaveAttribute('aria-pressed', 'true');
  expect(periodButton('1D')).toHaveAttribute('aria-pressed', 'false');
});

it('writes the stock and the period to the URL, replacing the current entry', async () => {
  // No stock in the URL, so the first visit chooses Apple without writing it.
  await renderLive({ url: '/' });
  await waitFor(() => expect(shownPoints()).toBeDefined());
  const entries = window.history.length;

  await userEvent.click(periodButton('1M'));

  await waitFor(() => expect(window.location.search).toBe('?symbol=AAPL&period=1M'));
  expect(window.history.length).toBe(entries);
});

it.each([
  ['a period in the URL', '/?symbol=MSFT&period=1M', '1M'],
  ['no period', '/?symbol=MSFT', '1D'],
  ['an unknown period', '/?symbol=MSFT&period=2X', '1D'],
  ['a lowercase period', '/?symbol=MSFT&period=1m', '1D'],
])('opens on the right period with %s', async (_case, url, expected) => {
  await renderLive({
    url,
    respondToHistory: (symbol, period) =>
      Promise.resolve(Response.json(history(symbol, period === expected ? [1, 2, 3] : [9]))),
  });

  await waitFor(() => expect(shownPoints()).toHaveLength(3));
  expect(periodButton(expected)).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('heading', { name: 'Microsoft Corporation' })).toBeInTheDocument();
});

it('keeps the period when another stock is chosen', async () => {
  await renderLive({ url: '/?symbol=MSFT&period=1W' });
  await waitFor(() => expect(shownPoints()).toBeDefined());

  await userEvent.click(within(rowOf('Apple Inc.')).getByRole('link'));

  await screen.findByRole('heading', { name: 'Apple Inc.' });
  expect(window.location.search).toBe('?symbol=AAPL&period=1W');
  expect(periodButton('1W')).toHaveAttribute('aria-pressed', 'true');
});

it('shows only the latest period when an earlier answer arrives late', async () => {
  const answers = {
    '1W': Promise.withResolvers<Response>(),
    '1M': Promise.withResolvers<Response>(),
  };
  await renderLive({
    url: '/?symbol=MSFT',
    respondToHistory: (symbol, period) =>
      period === '1W' || period === '1M'
        ? answers[period].promise
        : Promise.resolve(Response.json(history(symbol, [1]))),
  });
  await waitFor(() => expect(shownPoints()).toHaveLength(1));

  await userEvent.click(periodButton('1W'));
  await userEvent.click(periodButton('1M'));
  const late = Response.json(history('MSFT', [5, 5], { period: '1W' }));
  answers['1W'].resolve(late);
  // The app has read 1W's late answer, which must not be shown while 1M is the period chosen.
  await waitFor(() => expect(late.bodyUsed).toBe(true));
  await act(() => Promise.resolve());

  const detail = within(screen.getByRole('region', { name: 'Stock detail' }));
  expect(detail.getByText('Loading chart…')).toBeInTheDocument();
  expect(shownPoints()).toBeUndefined();
  answers['1M'].resolve(Response.json(history('MSFT', [7, 7, 7], { period: '1M' })));
  await waitFor(() => expect(shownPoints()).toHaveLength(3));
  expect(periodButton('1M')).toHaveAttribute('aria-pressed', 'true');
});

it('shows the cached chart of a period chosen again while it reloads', async () => {
  const reload = Promise.withResolvers<Response>();
  const dailyAnswers = [
    () => Promise.resolve(Response.json(history('MSFT', [1, 2, 3]))),
    () => reload.promise,
  ];
  await renderLive({
    url: '/?symbol=MSFT',
    respondToHistory: (symbol, period) =>
      period === '1D'
        ? (dailyAnswers.shift() ?? (() => reload.promise))()
        : Promise.resolve(Response.json(history(symbol, [5, 5], { period }))),
  });
  await waitFor(() => expect(shownPoints()).toHaveLength(3));
  await userEvent.click(periodButton('1W'));
  await waitFor(() => expect(shownPoints()).toHaveLength(2));

  await userEvent.click(periodButton('1D'));

  // The 1D chart from before, at once, while the new 1D history is on its way.
  const detail = within(screen.getByRole('region', { name: 'Stock detail' }));
  await waitFor(() => expect(shownPoints()).toHaveLength(3));
  expect(detail.queryByText('Loading chart…')).not.toBeInTheDocument();
  reload.resolve(Response.json(history('MSFT', [1, 2, 3, 4])));
  await waitFor(() => expect(shownPoints()).toHaveLength(4));
});

// 20:00 UTC on 2 March is already 3 March in Kolkata, where the tests run.
const lateEvening = Date.UTC(2026, 2, 2, 20) / 1000;

it.each(['1Y', '5Y'])('labels %s with UTC dates', async (period) => {
  await renderLive({
    url: `/?symbol=MSFT&period=${period}`,
    respondToHistory: historyAtIntervals,
  });
  await waitFor(() => expect(shownPoints()).toBeDefined());

  expect(crosshairLabel(lateEvening)).toBe('Mar 2, 2026');
  expect(timeScaleLabel(lateEvening, 'DayOfMonth')).toBe('Mar 2');
});

it('labels a cached period in local time again after 1Y', async () => {
  await renderLive({ url: '/?symbol=MSFT&period=3M', respondToHistory: historyAtIntervals });
  await waitFor(() => expect(shownPoints()).toBeDefined());
  await userEvent.click(periodButton('1Y'));
  await waitFor(() => expect(timeScaleLabel(lateEvening, 'DayOfMonth')).toBe('Mar 2'));

  // 3M is cached, so its chart appears at once, without loading first.
  await userEvent.click(periodButton('3M'));

  await waitFor(() => expect(timeScaleLabel(lateEvening, 'DayOfMonth')).toBe('Mar 3'));
});

it('switches the period from the keyboard', async () => {
  await renderLive({ url: '/?symbol=MSFT' });
  await waitFor(() => expect(shownPoints()).toBeDefined());

  periodButton('1D').focus();
  await userEvent.tab();
  expect(periodButton('1W')).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(periodButton('1W')).toHaveAttribute('aria-pressed', 'true'));

  await userEvent.tab();
  await userEvent.keyboard(' ');
  await waitFor(() => expect(periodButton('1M')).toHaveAttribute('aria-pressed', 'true'));
  expect(window.location.search).toBe('?symbol=MSFT&period=1M');
});
