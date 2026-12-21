// Shared setup for web app tests that need live prices: the app with the stock list loaded
// and the socket open, plus typed messages for the test to play the server.
import type {
  HistoryResponse,
  PricePoint,
  Quote,
  ServerMessage,
  Stock,
  StocksResponse,
} from '@mini-trading/contracts';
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

const fiveMinutes = 5 * 60_000;

/** A 1D history whose points start at `time` minus one interval per point and end at `time`. */
export function history(symbol: string, prices: number[], asOf = time): HistoryResponse {
  const first = asOf - (prices.length - 1) * fiveMinutes;
  const points: PricePoint[] = prices.map((price, index) => ({
    time: first + index * fiveMinutes,
    price,
  }));
  return { symbol, period: '1D', intervalMs: fiveMinutes, asOf, points };
}

/** The server's answer to a history request for `symbol`. */
export type HistoryResponder = (symbol: string) => Promise<Response>;

const someHistory: HistoryResponder = (symbol) =>
  Promise.resolve(Response.json(history(symbol, [100, 101])));

/**
 * Renders the app with the stock list loaded and the socket open. With `fakeTimers`, the
 * clock is faked before the app starts, so waits that begin on start can be advanced. `url`
 * is the page address the app starts at, as after a reload or a shared link.
 */
export async function renderLive({
  fakeTimers = false,
  url = '/',
  respondToHistory = someHistory,
}: { fakeTimers?: boolean; url?: string; respondToHistory?: HistoryResponder } = {}) {
  // `shouldAdvanceTime` keeps Testing Library's own waits working on the fake clock.
  if (fakeTimers) vi.useFakeTimers({ shouldAdvanceTime: true });
  const body: StocksResponse = { stocks };
  // The app always asks for a path as a string.
  const fetch = vi.fn((path: string) => {
    const historyOf = /^\/api\/stocks\/([^/]+)\/history\?period=1D$/.exec(path)?.[1];
    if (historyOf) return respondToHistory(decodeURIComponent(historyOf));
    if (path === '/api/stocks') return Promise.resolve(Response.json(body));
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });
  vi.stubGlobal('fetch', fetch);
  window.history.replaceState(null, '', url);
  render(<App />);
  await screen.findByRole('list', { name: 'All stocks' });
  await waitFor(() => expect(FakeSocket.instances).toHaveLength(1));
  const socket = FakeSocket.latest();
  act(() => socket.open());
  return {
    fetch,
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
