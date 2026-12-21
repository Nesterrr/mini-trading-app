import { act, fireEvent, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { priceCellOf, quote, renderLive, rowOf, snapshot, time, update } from './test-live.tsx';
/** The daily change in a stock's row, as the user sees it, arrow included. */
function changeOf(name: string) {
  return within(rowOf(name)).getByText(/%$/).textContent;
}

it('shows each stock’s daily change in percent, with sign and arrow', async () => {
  const { serverSends } = await renderLive();

  serverSends(
    snapshot(
      quote('AAPL', 101.23, undefined, 100),
      quote('MSFT', 98.77, undefined, 100),
      quote('BRK.B', 100, undefined, 100),
    ),
  );

  expect(changeOf('Apple Inc.')).toBe('▲ +1.23%');
  expect(changeOf('Microsoft Corporation')).toBe('▼ −1.23%');
  expect(changeOf('Berkshire Hathaway Inc.')).toBe('0.00%');
  expect(within(rowOf('Apple Inc.')).getByText('▲')).toHaveAttribute('aria-hidden', 'true');
});

it('shows a change that rounds to zero as flat, with no sign or arrow', async () => {
  const { serverSends } = await renderLive();

  // +0.0002%: a cent on 5,000.
  serverSends(snapshot(quote('AAPL', 5000.01, undefined, 5000)));

  expect(changeOf('Apple Inc.')).toBe('0.00%');
});

/**
 * Whether a stock's price is highlighted. jsdom does not run CSS animations, so the test
 * reads the attribute the fading background is drawn from.
 */
function isHighlighted(name: string) {
  return priceCellOf(name).hasAttribute('data-highlighted');
}

it('highlights a price that an update changes, for about 600 ms', async () => {
  const { serverSends } = await renderLive();
  vi.useFakeTimers();

  serverSends(snapshot(quote('AAPL', 187.3), quote('MSFT', 400)));
  expect(isHighlighted('Apple Inc.')).toBe(false);

  serverSends(update(quote('AAPL', 188, time + 250)));
  expect(isHighlighted('Apple Inc.')).toBe(true);
  expect(isHighlighted('Microsoft Corporation')).toBe(false);

  act(() => {
    vi.advanceTimersByTime(600);
  });
  expect(isHighlighted('Apple Inc.')).toBe(false);
});

it('does not highlight a first price, even when it comes in an update', async () => {
  const { serverSends } = await renderLive();

  serverSends(update(quote('AAPL', 188, time + 250)));

  expect(isHighlighted('Apple Inc.')).toBe(false);
});

it('does not highlight a row that reappears when the search is cleared', async () => {
  const { serverSends } = await renderLive();
  // Synchronous events: Testing Library's async wrapper waits on a real timeout.
  vi.useFakeTimers();
  serverSends(snapshot(quote('AAPL', 187.3), quote('MSFT', 400)));
  serverSends(update(quote('MSFT', 410, time + 250)));
  act(() => {
    vi.advanceTimersByTime(600);
  });
  const search = screen.getByRole('searchbox', { name: 'Search stocks' });

  fireEvent.change(search, { target: { value: 'apple' } });
  fireEvent.change(search, { target: { value: '' } });

  expect(isHighlighted('Microsoft Corporation')).toBe(false);
});

it('highlights a row at most once a second', async () => {
  const { serverSends } = await renderLive();
  vi.useFakeTimers();
  serverSends(snapshot(quote('AAPL', 187.3)));

  serverSends(update(quote('AAPL', 188, time + 250)));
  act(() => {
    vi.advanceTimersByTime(500);
  });
  serverSends(update(quote('AAPL', 189, time + 750)));
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(isHighlighted('Apple Inc.')).toBe(false);

  act(() => {
    vi.advanceTimersByTime(400);
  });
  serverSends(update(quote('AAPL', 190, time + 1250)));
  expect(isHighlighted('Apple Inc.')).toBe(true);
});

it('does not highlight a price that a snapshot changes', async () => {
  const { serverSends } = await renderLive();
  serverSends(snapshot(quote('AAPL', 187.3)));

  serverSends(snapshot(quote('AAPL', 190, time + 250)));

  expect(isHighlighted('Apple Inc.')).toBe(false);
});

it('keeps the rows in their order while prices move', async () => {
  const { serverSends } = await renderLive();
  serverSends(snapshot(quote('AAPL', 100), quote('MSFT', 100), quote('BRK.B', 100)));

  serverSends(update(quote('AAPL', 90, time + 250), quote('BRK.B', 120, time + 250)));
  serverSends(update(quote('MSFT', 130, time + 500)));

  const rows = within(screen.getByRole('list', { name: 'All stocks' })).getAllByRole('listitem');
  expect(rows.map((row) => row.firstElementChild?.firstElementChild?.textContent)).toEqual([
    'Apple Inc.',
    'Microsoft Corporation',
    'Berkshire Hathaway Inc.',
  ]);
});
