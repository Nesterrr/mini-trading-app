import { cleanup, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { quote, renderLive, rowOf, snapshot, time, update } from './test-live.tsx';

const storageKey = 'mini-trading:watchlist';

function watchlist() {
  return screen.getByRole('region', { name: 'Watchlist' });
}

/** A stock's row in the watchlist panel, found by the stock's name. */
function watchlistRowOf(name: string): HTMLElement {
  const row = within(watchlist()).getByText(name).closest('li');
  if (!row) throw new Error(`No watchlist row for ${name}`);
  return row;
}

/** Closes the app and opens it again at `url`, on the same storage. */
async function reload(url = window.location.pathname + window.location.search) {
  cleanup();
  await renderLive({ url });
}

/** The names of the stocks in the watchlist panel, in order. */
function watchlistNames() {
  return within(watchlist())
    .queryAllByRole('link')
    .map((link) => link.firstChild?.textContent);
}

it('adds a stock starred in the list of all stocks to the watchlist', async () => {
  await renderLive();

  const star = within(rowOf('Microsoft Corporation')).getByRole('button', {
    name: 'Add Microsoft Corporation (MSFT) to watchlist',
  });
  expect(star).toHaveAttribute('aria-pressed', 'false');

  await userEvent.click(star);

  expect(watchlistNames()).toEqual(['Microsoft Corporation']);
  expect(
    within(rowOf('Microsoft Corporation')).getByRole('button', {
      name: 'Remove Microsoft Corporation (MSFT) from watchlist',
    }),
  ).toHaveAttribute('aria-pressed', 'true');
});

it('adds a stock starred in the stock detail to the end of the watchlist', async () => {
  await renderLive({ url: '/?symbol=AAPL' });
  await userEvent.click(
    within(rowOf('Microsoft Corporation')).getByRole('button', { name: /^Add/ }),
  );

  await userEvent.click(
    within(screen.getByRole('region', { name: 'Stock detail' })).getByRole('button', {
      name: 'Add Apple Inc. (AAPL) to watchlist',
    }),
  );

  expect(watchlistNames()).toEqual(['Microsoft Corporation', 'Apple Inc.']);
});

it('removes a stock unstarred in the watchlist from every place', async () => {
  await renderLive({ url: '/?symbol=AAPL' });
  await userEvent.click(within(rowOf('Apple Inc.')).getByRole('button', { name: /^Add/ }));

  await userEvent.click(
    within(watchlist()).getByRole('button', { name: 'Remove Apple Inc. (AAPL) from watchlist' }),
  );

  expect(watchlistNames()).toEqual([]);
  expect(within(rowOf('Apple Inc.')).getByRole('button', { name: /^Add/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  expect(
    within(screen.getByRole('region', { name: 'Stock detail' })).getByRole('button', {
      name: 'Add Apple Inc. (AAPL) to watchlist',
    }),
  ).toHaveAttribute('aria-pressed', 'false');
});

it('keeps the selected stock when starring, and writes it and the period to the URL in place', async () => {
  await renderLive();
  const entries = window.history.length;

  await userEvent.click(
    within(rowOf('Microsoft Corporation')).getByRole('button', { name: /^Add/ }),
  );

  expect(
    within(screen.getByRole('region', { name: 'Stock detail' })).getByRole('heading', {
      name: 'Apple Inc.',
    }),
  ).toBeInTheDocument();
  expect(window.location.search).toBe('?symbol=AAPL&period=1D');
  expect(window.history.length).toBe(entries);
});

it('keeps the watchlist and its order after a reload', async () => {
  await renderLive();
  await userEvent.click(
    within(rowOf('Berkshire Hathaway Inc.')).getByRole('button', { name: /^Add/ }),
  );
  await userEvent.click(within(rowOf('Apple Inc.')).getByRole('button', { name: /^Add/ }));

  await reload();

  expect(watchlistNames()).toEqual(['Berkshire Hathaway Inc.', 'Apple Inc.']);
});

describe.each([
  ['not JSON', '{"version": 1, "symbols": ['],
  ['not a watchlist', '["AAPL"]'],
  ['an invalid symbol', '{"version": 1, "symbols": ["AAPL", "not a symbol"]}'],
  ['an unknown version', '{"version": 2, "symbols": ["AAPL"]}'],
])('with %s in storage', (_, stored) => {
  it('shows an empty watchlist and leaves the stored value until the user stars a stock', async () => {
    localStorage.setItem(storageKey, stored);
    await renderLive();

    expect(watchlistNames()).toEqual([]);
    expect(localStorage.getItem(storageKey)).toBe(stored);

    await userEvent.click(within(rowOf('Apple Inc.')).getByRole('button', { name: /^Add/ }));

    expect(JSON.parse(localStorage.getItem(storageKey) ?? '')).toEqual({
      version: 1,
      symbols: ['AAPL'],
    });
  });
});

it('shows a stock stored twice once, where it was first added', async () => {
  localStorage.setItem(storageKey, '{"version": 1, "symbols": ["MSFT", "AAPL", "MSFT"]}');

  await renderLive();

  expect(watchlistNames()).toEqual(['Microsoft Corporation', 'Apple Inc.']);
});

it('keeps the watchlist in memory, with no message, when storage throws', async () => {
  const blocked = () => {
    throw new DOMException('Storage is blocked', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  await renderLive();

  await userEvent.click(within(rowOf('Apple Inc.')).getByRole('button', { name: /^Add/ }));

  expect(watchlistNames()).toEqual(['Apple Inc.']);
});

it('opens a first visit on the first watchlist stock that the list holds, and keeps it', async () => {
  const stored = '{"version": 1, "symbols": ["GONE", "MSFT", "BRK.B"]}';
  localStorage.setItem(storageKey, stored);
  await renderLive();

  const detail = within(screen.getByRole('region', { name: 'Stock detail' }));
  expect(detail.getByRole('heading', { name: 'Microsoft Corporation' })).toBeInTheDocument();
  expect(watchlistNames()).toEqual(['Microsoft Corporation', 'Berkshire Hathaway Inc.']);
  expect(localStorage.getItem(storageKey)).toBe(stored);

  await userEvent.click(
    within(watchlist()).getByRole('button', { name: /^Remove Microsoft Corporation/ }),
  );

  expect(detail.getByRole('heading', { name: 'Microsoft Corporation' })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem(storageKey) ?? '')).toEqual({
    version: 1,
    symbols: ['GONE', 'BRK.B'],
  });
});

it('shows live prices and daily changes in the watchlist, highlighting a moved price', async () => {
  localStorage.setItem(storageKey, '{"version": 1, "symbols": ["MSFT"]}');
  const { serverSends } = await renderLive();

  serverSends(snapshot(quote('MSFT', 101.23)));
  const row = within(watchlistRowOf('Microsoft Corporation'));
  expect(row.getByText('$101.23')).toBeInTheDocument();
  expect(row.getByText(/%$/)).toHaveTextContent('▲ +1.23%');

  serverSends(update(quote('MSFT', 98.5, time + 250)));
  expect(row.getByText('$98.50')).toBeInTheDocument();
  expect(row.getByText(/%$/)).toHaveTextContent('▼ −1.50%');
  expect(
    watchlistRowOf('Microsoft Corporation').querySelector('[data-highlighted]'),
  ).not.toBeNull();
});

it('selects a stock chosen in the watchlist and marks it selected in both lists', async () => {
  localStorage.setItem(storageKey, '{"version": 1, "symbols": ["AAPL", "MSFT"]}');
  await renderLive();

  await userEvent.click(within(watchlistRowOf('Microsoft Corporation')).getByRole('link'));

  expect(
    within(screen.getByRole('region', { name: 'Stock detail' })).getByRole('heading', {
      name: 'Microsoft Corporation',
    }),
  ).toBeInTheDocument();
  expect(within(watchlistRowOf('Microsoft Corporation')).getByRole('link')).toHaveAttribute(
    'aria-current',
    'true',
  );
  expect(within(rowOf('Microsoft Corporation')).getByRole('link')).toHaveAttribute(
    'aria-current',
    'true',
  );
  expect(within(watchlistRowOf('Apple Inc.')).getByRole('link')).not.toHaveAttribute(
    'aria-current',
  );
});

it('moves focus to the next star, else the previous one, else the heading, when a row is unstarred', async () => {
  localStorage.setItem(storageKey, '{"version": 1, "symbols": ["AAPL", "MSFT", "BRK.B"]}');
  await renderLive();
  const panel = within(watchlist());

  await userEvent.click(panel.getByRole('button', { name: /^Remove Microsoft Corporation/ }));
  expect(panel.getByRole('button', { name: /^Remove Berkshire Hathaway/ })).toHaveFocus();

  await userEvent.keyboard('{Enter}');
  expect(panel.getByRole('button', { name: /^Remove Apple Inc./ })).toHaveFocus();

  await userEvent.keyboard('{Enter}');
  expect(panel.getByRole('heading', { name: 'Watchlist' })).toHaveFocus();
});

/** Renders the app with the stock list still loading, or failing with `failWith`. */
async function renderWithoutList(failWith?: number) {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      failWith === undefined
        ? new Promise<Response>(() => undefined)
        : Promise.resolve(new Response(null, { status: failWith })),
    ),
  );
  render(<App />);
  return screen.findByRole('region', { name: 'Watchlist' });
}

it('explains how to add a stock to an empty watchlist, without waiting for the list', async () => {
  const panel = await renderWithoutList();

  expect(panel).toHaveTextContent('No stocks yet. Star a stock to follow it here.');
});

it('shows a skeleton row for each saved stock while the list loads', async () => {
  localStorage.setItem(storageKey, '{"version": 1, "symbols": ["AAPL", "MSFT"]}');

  const panel = await renderWithoutList();

  expect(within(panel).getByText('Loading watchlist…')).toBeInTheDocument();
  expect(within(panel).getAllByRole('listitem', { hidden: true })).toHaveLength(2);
});

it('asks to wait for the list, with no Retry of its own, when the list fails', async () => {
  localStorage.setItem(storageKey, '{"version": 1, "symbols": ["AAPL"]}');
  // A client error is not retried, so the list fails at once.
  const panel = await renderWithoutList(404);

  expect(await within(panel).findByText('Choose a stock once the list loads.')).toBeInTheDocument();
  expect(within(panel).queryByRole('button')).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Retry' })).toHaveLength(1);
});
