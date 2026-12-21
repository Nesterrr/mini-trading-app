import type { StocksResponse } from '@mini-trading/contracts';
import { act, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { quote, renderLive, rowOf, snapshot, stocks, time, update } from './test-live.tsx';

function stockDetail() {
  return screen.getByRole('region', { name: 'Stock detail' });
}

/**
 * Whether the stock detail's price is highlighted. jsdom does not run CSS animations, so
 * the test reads the attribute the fading background is drawn from.
 */
function isDetailHighlighted() {
  return stockDetail().querySelector('[data-highlighted]') !== null;
}

/** The link in a stock's row, found by the stock's name. */
function linkOf(name: string) {
  return within(rowOf(name)).getByRole('link');
}

function findStockDetail() {
  return screen.findByRole('region', { name: 'Stock detail' });
}

it('shows the stock chosen from the list in the stock detail and the URL', async () => {
  await renderLive();

  await userEvent.click(linkOf('Microsoft Corporation'));

  expect(
    within(stockDetail()).getByRole('heading', { name: 'Microsoft Corporation' }),
  ).toBeInTheDocument();
  expect(window.location.search).toBe('?symbol=MSFT&period=1D');
});

it('links each row to its stock as a plain query string', async () => {
  await renderLive();

  expect(linkOf('Berkshire Hathaway Inc.')).toHaveAttribute('href', '/?symbol=BRK.B&period=1D');
});

it('marks only the selected row as current', async () => {
  await renderLive();

  await userEvent.click(linkOf('Microsoft Corporation'));

  expect(linkOf('Microsoft Corporation')).toHaveAttribute('aria-current', 'true');
  expect(linkOf('Apple Inc.')).not.toHaveAttribute('aria-current');
});

it('shows the ticker, the price and the daily change labelled 24h, and follows live quotes', async () => {
  const { serverSends } = await renderLive({ url: '/?symbol=MSFT' });
  serverSends(snapshot(quote('MSFT', 101.23)));

  const detail = within(stockDetail());
  expect(detail.getByText('MSFT')).toBeInTheDocument();
  expect(detail.getByText('$101.23')).toBeInTheDocument();
  expect(detail.getByText('+$1.23 (+1.23%)')).toHaveTextContent('▲ +$1.23 (+1.23%)');
  expect(detail.getByText('24h')).toBeInTheDocument();

  serverSends(update(quote('MSFT', 98.5, time + 500)));

  expect(detail.getByText('$98.50')).toBeInTheDocument();
  expect(detail.getByText('−$1.50 (−1.50%)')).toHaveTextContent('▼ −$1.50 (−1.50%)');
});

it('moves between chosen stocks with Back and Forward', async () => {
  await renderLive();
  await userEvent.click(linkOf('Microsoft Corporation'));
  await userEvent.click(linkOf('Berkshire Hathaway Inc.'));

  act(() => window.history.back());
  expect(
    await within(stockDetail()).findByRole('heading', { name: 'Microsoft Corporation' }),
  ).toBeInTheDocument();

  act(() => window.history.forward());
  expect(
    await within(stockDetail()).findByRole('heading', { name: 'Berkshire Hathaway Inc.' }),
  ).toBeInTheDocument();
  expect(window.location.search).toBe('?symbol=BRK.B&period=1D');
});

it('shows the first stock in the list on a first visit, without writing it to the URL', async () => {
  await renderLive();

  expect(within(stockDetail()).getByRole('heading', { name: 'Apple Inc.' })).toBeInTheDocument();
  expect(linkOf('Apple Inc.')).toHaveAttribute('aria-current', 'true');
  expect(window.location.search).toBe('');
});

it.each(['/?symbol=NOPE', '/?symbol=aapl', '/?symbol=123'])(
  'says an unknown stock is not found at %s, and the list still selects',
  async (url) => {
    await renderLive({ url });

    expect(within(stockDetail()).getByText(/not found/)).toBeInTheDocument();
    expect(within(stockDetail()).queryByRole('heading', { name: 'Apple Inc.' })).toBeNull();

    await userEvent.click(linkOf('Apple Inc.'));

    expect(within(stockDetail()).queryByText(/not found/)).toBeNull();
    expect(within(stockDetail()).getByRole('heading', { name: 'Apple Inc.' })).toBeInTheDocument();
  },
);

it('shows a skeleton while the list loads, and asks for a stock if it fails', async () => {
  const notFound = Response.json(
    { error: { code: 'NOT_FOUND', message: 'Not found' } },
    { status: 404 },
  );
  const first = Promise.withResolvers<Response>();
  const retried = Promise.withResolvers<Response>();
  vi.stubGlobal(
    'fetch',
    vi
      .fn<typeof fetch>()
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => retried.promise),
  );
  window.history.replaceState(null, '', '/?symbol=MSFT');
  render(<App />);

  expect(await within(await findStockDetail()).findByText('Loading stock…')).toBeInTheDocument();
  first.resolve(notFound);
  expect(
    await within(stockDetail()).findByText('Choose a stock once the list loads.'),
  ).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(within(stockDetail()).getByText('Loading stock…')).toBeInTheDocument();
  const body: StocksResponse = { stocks };
  retried.resolve(Response.json(body));

  expect(
    await within(stockDetail()).findByRole('heading', { name: 'Microsoft Corporation' }),
  ).toBeInTheDocument();
});

it('highlights the price of a newly chosen stock only when an update moves it', async () => {
  const { serverSends } = await renderLive({ url: '/?symbol=AAPL' });
  serverSends(snapshot(quote('AAPL', 100), quote('MSFT', 200)));
  serverSends(update(quote('MSFT', 201, time + 500)));
  serverSends(update(quote('MSFT', 202, time + 1000)));

  await userEvent.click(linkOf('Microsoft Corporation'));
  expect(isDetailHighlighted()).toBe(false);

  serverSends(update(quote('MSFT', 203, time + 1500)));
  expect(isDetailHighlighted()).toBe(true);
});
