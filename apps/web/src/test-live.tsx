// Shared setup for web app tests that need live prices: the app with the stock list loaded
// and the socket open, plus typed messages for the test to play the server.
import type { Quote, ServerMessage, Stock, StocksResponse } from '@mini-trading/contracts';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { App } from './App.tsx';
import { FakeSocket } from './test-socket.ts';

export const stocks: Stock[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', currency: 'USD' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', currency: 'USD' },
  { symbol: 'BRK.B', name: 'Berkshire Hathaway Inc.', currency: 'USD' },
];

export const time = Date.UTC(2026, 2, 2, 14, 30);

export function quote(symbol: string, price: number, at = time, referencePrice = 100): Quote {
  return { symbol, price, referencePrice, time: at };
}

export function snapshot(...quotes: Quote[]): ServerMessage {
  return {
    type: 'snapshot',
    quotes,
    marketStatus: { mode: 'always', isOpen: true, nextOpenTime: null },
  };
}

export function update(...quotes: Quote[]): ServerMessage {
  return { type: 'update', quotes };
}

/**
 * Renders the app with the stock list loaded and the socket open. With `fakeTimers`, the
 * clock is faked before the app starts, so waits that begin on start can be advanced. `url`
 * is the page address the app starts at, as after a reload or a shared link.
 */
export async function renderLive({ fakeTimers = false, url = '/' } = {}) {
  // `shouldAdvanceTime` keeps Testing Library's own waits working on the fake clock.
  if (fakeTimers) vi.useFakeTimers({ shouldAdvanceTime: true });
  const body: StocksResponse = { stocks };
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json(body))),
  );
  window.history.replaceState(null, '', url);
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

/** A stock's row in the list of all stocks, found by the stock's name. */
export function rowOf(name: string): HTMLElement {
  const row = within(screen.getByRole('list', { name: 'All stocks' }))
    .getByText(name)
    .closest('li');
  if (!row) throw new Error(`No row for ${name}`);
  return row;
}
