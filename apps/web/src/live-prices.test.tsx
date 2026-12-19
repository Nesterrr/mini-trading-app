import type { Quote, ServerMessage, Stock, StocksResponse } from '@mini-trading/contracts';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { FakeSocket } from './test-socket.ts';

const stocks: Stock[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', currency: 'USD' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', currency: 'USD' },
  { symbol: 'BRK.B', name: 'Berkshire Hathaway Inc.', currency: 'USD' },
];

const time = Date.UTC(2026, 2, 2, 14, 30);

function quote(symbol: string, price: number, at = time): Quote {
  return { symbol, price, referencePrice: 100, time: at };
}

function snapshot(...quotes: Quote[]): ServerMessage {
  return {
    type: 'snapshot',
    quotes,
    marketStatus: { mode: 'always', isOpen: true, nextOpenTime: null },
  };
}

function update(...quotes: Quote[]): ServerMessage {
  return { type: 'update', quotes };
}

/** Renders the app with the stock list loaded and the socket open. */
async function renderLive() {
  const body: StocksResponse = { stocks };
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json(body))),
  );
  render(<App />);
  await screen.findByRole('list', { name: 'All stocks' });
  await waitFor(() => expect(FakeSocket.instances).toHaveLength(1));
  const socket = FakeSocket.latest();
  act(() => socket.open());
  return {
    socket,
    serverSends: (message: ServerMessage | string) => act(() => socket.receive(message)),
  };
}

function priceOf(name: string) {
  const row = within(screen.getByRole('list', { name: 'All stocks' }))
    .getByText(name)
    .closest('li');
  if (!row) throw new Error(`No row for ${name}`);
  return row.lastElementChild?.textContent;
}

it('subscribes to every stock in the list over /ws', async () => {
  const { socket } = await renderLive();

  expect(socket.url).toBe(`ws://${window.location.host}/ws`);
  expect(socket.sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT', 'BRK.B'] }]);
});

it('shows a dash until the first quote, then the price in its currency', async () => {
  const { serverSends } = await renderLive();
  expect(priceOf('Apple Inc.')).toBe('—No price yet');

  serverSends(snapshot(quote('AAPL', 187.3), quote('MSFT', 1234.5)));

  expect(priceOf('Apple Inc.')).toBe('$187.30');
  expect(priceOf('Microsoft Corporation')).toBe('$1,234.50');
  expect(priceOf('Berkshire Hathaway Inc.')).toBe('—No price yet');
});

it('applies a newer update and ignores an older one', async () => {
  const { serverSends } = await renderLive();
  serverSends(snapshot(quote('AAPL', 187.3)));

  serverSends(update(quote('AAPL', 188, time + 500)));
  expect(priceOf('Apple Inc.')).toBe('$188.00');

  serverSends(update(quote('AAPL', 150, time + 250)));
  expect(priceOf('Apple Inc.')).toBe('$188.00');
});

it('lets a snapshot replace a quote, however old', async () => {
  const { serverSends } = await renderLive();
  serverSends(update(quote('AAPL', 188, time + 500)));

  serverSends(snapshot(quote('AAPL', 187.3, time)));

  expect(priceOf('Apple Inc.')).toBe('$187.30');
});

it('skips an invalid message and keeps the connection', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const { socket, serverSends } = await renderLive();
  serverSends(snapshot(quote('AAPL', 187.3)));

  serverSends('not json');
  serverSends(JSON.stringify(update({ ...quote('AAPL', -5), time: time + 500 })));
  serverSends(JSON.stringify({ type: 'trade', symbol: 'AAPL' }));

  expect(priceOf('Apple Inc.')).toBe('$187.30');
  expect(warn).toHaveBeenCalledTimes(3);
  expect(socket.readyState).toBe(FakeSocket.OPEN);

  serverSends(update(quote('AAPL', 190, time + 1000)));
  expect(priceOf('Apple Inc.')).toBe('$190.00');
});

it('keeps the subscription while searching, so prices are current when the search is cleared', async () => {
  const user = userEvent.setup();
  const { socket, serverSends } = await renderLive();
  serverSends(snapshot(quote('AAPL', 187.3), quote('MSFT', 400)));
  const search = screen.getByRole('searchbox', { name: 'Search stocks' });

  await user.type(search, 'apple');
  serverSends(update(quote('MSFT', 410, time + 500)));
  await user.clear(search);

  expect(socket.sent).toHaveLength(1);
  expect(priceOf('Microsoft Corporation')).toBe('$410.00');
});

it('keeps the shown prices when the socket closes, without opening another', async () => {
  const { socket, serverSends } = await renderLive();
  serverSends(snapshot(quote('AAPL', 187.3)));

  act(() => socket.serverClose());

  expect(priceOf('Apple Inc.')).toBe('$187.30');
  expect(FakeSocket.instances).toHaveLength(1);
});

it('says the data is simulated', async () => {
  await renderLive();

  expect(within(screen.getByRole('banner')).getByText('Simulated data')).toBeVisible();
});
