import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { crosshairLabel, shownPoints, timeScaleLabel } from './test-chart.ts';
import { history, renderLive, rowOf, time } from './test-live.tsx';

function stockDetail() {
  return screen.getByRole('region', { name: 'Stock detail' });
}

it("shows the selected stock's 1D history in seconds", async () => {
  await renderLive({
    url: '/?symbol=MSFT',
    respondToHistory: (symbol) =>
      Promise.resolve(Response.json(history(symbol, symbol === 'MSFT' ? [310, 312.5, 311] : [1]))),
  });

  const seconds = time / 1000;
  await waitFor(() =>
    expect(shownPoints()).toEqual([
      { time: seconds - 600, value: 310 },
      { time: seconds - 300, value: 312.5 },
      { time: seconds, value: 311 },
    ]),
  );
});

it('shows the history of the stock chosen next, never the one before', async () => {
  const msft = Promise.withResolvers<Response>();
  await renderLive({
    url: '/?symbol=AAPL',
    respondToHistory: (symbol) =>
      symbol === 'MSFT'
        ? msft.promise
        : Promise.resolve(Response.json(history(symbol, [190, 191]))),
  });
  await waitFor(() => expect(shownPoints()).toHaveLength(2));

  await userEvent.click(within(rowOf('Microsoft Corporation')).getByRole('link'));

  // Until Microsoft's history arrives, Apple's must not be shown under Microsoft's name.
  expect(within(stockDetail()).getByText('Loading chart…')).toBeInTheDocument();
  expect(shownPoints()).toBeUndefined();
  msft.resolve(Response.json(history('MSFT', [310, 311, 312])));
  await waitFor(() => expect(shownPoints()).toHaveLength(3));
});

it('offers Retry when the history fails, and Retry loads it', async () => {
  const serverError = () =>
    Promise.resolve(
      Response.json(
        { error: { code: 'INTERNAL', message: 'Something went wrong' } },
        { status: 500 },
      ),
    );
  const responses = [serverError, serverError, serverError];
  await renderLive({
    fakeTimers: true,
    url: '/?symbol=MSFT',
    respondToHistory: (symbol) =>
      (responses.shift() ?? (() => Promise.resolve(Response.json(history(symbol, [1, 2])))))(),
  });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  // Two automatic retries first, as for every REST request.
  await vi.advanceTimersByTimeAsync(10_000);
  const detail = within(stockDetail());
  expect(await detail.findByRole('alert')).toHaveTextContent("Couldn't load the chart.");
  expect(shownPoints()).toBeUndefined();

  await user.click(detail.getByRole('button', { name: 'Retry' }));

  await waitFor(() => expect(shownPoints()).toHaveLength(2));
  expect(detail.queryByRole('alert')).not.toBeInTheDocument();
});

it('labels times in the local time zone', async () => {
  await renderLive({ url: '/?symbol=MSFT' });
  await waitFor(() => expect(shownPoints()).toBeDefined());

  // 2026-03-02 14:30 UTC is 20:00 in Kolkata, where the tests run.
  const seconds = time / 1000;
  // Intl may put a narrow no-break space before AM and PM.
  const plain = (label: string | null) => label?.replace(/\s/g, ' ');
  expect(plain(crosshairLabel(seconds))).toBe('Mar 2, 2026, 8:00 PM');
  expect(plain(timeScaleLabel(seconds, 'Time'))).toBe('8:00 PM');
  expect(plain(timeScaleLabel(seconds, 'DayOfMonth'))).toBe('Mar 2');
  // 23:00 UTC on 2 March is already 3 March in Kolkata.
  expect(plain(timeScaleLabel(Date.UTC(2026, 2, 2, 23) / 1000, 'DayOfMonth'))).toBe('Mar 3');
});

it('credits TradingView with a visible link', async () => {
  await renderLive({ url: '/?symbol=MSFT' });

  const link = await within(stockDetail()).findByRole('link', { name: 'Chart by TradingView' });

  expect(link).toHaveAttribute('href', 'https://www.tradingview.com/');
});
