import type { Stock, StocksResponse } from '@mini-trading/contracts';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from './App.tsx';

const stocks: Stock[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', currency: 'USD' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', currency: 'USD' },
  { symbol: 'BRK.B', name: 'Berkshire Hathaway Inc.', currency: 'USD' },
];

function stocksResponse(): Response {
  const body: StocksResponse = { stocks };
  return Response.json(body);
}

function fakeFetch(...responses: ((url: unknown, init?: RequestInit) => Promise<Response>)[]) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const respond of responses) fetch.mockImplementationOnce(respond);
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

/** How many times the app asked for the stock list; the chart's requests are not counted. */
function listRequests(fetch: ReturnType<typeof fakeFetch>) {
  return fetch.mock.calls.filter(([url]) => url === '/api/stocks').length;
}

const ok = () => Promise.resolve(stocksResponse());

function stockList() {
  return screen.getByRole('list', { name: 'All stocks' });
}

it('shows skeletons, then every stock with its name and ticker', async () => {
  const fetch = fakeFetch(ok);

  render(<App />);

  // The router shows the page after its first load, a moment after the render.
  expect(await screen.findByText('Loading stocks…')).toBeInTheDocument();
  const rows = await within(await screen.findByRole('list', { name: 'All stocks' })).findAllByRole(
    'listitem',
  );
  expect(rows.map((row) => row.textContent)).toEqual([
    'Apple Inc.AAPLLoading price',
    'Microsoft CorporationMSFTLoading price',
    'Berkshire Hathaway Inc.BRK.BLoading price',
  ]);
  expect(screen.queryByText('Loading stocks…')).not.toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith('/api/stocks', expect.anything());
  expect(stockList()).toBeInTheDocument();
});

async function shownSymbols() {
  const rows = await within(await screen.findByRole('list', { name: 'All stocks' })).findAllByRole(
    'listitem',
  );
  return rows.map((row) => within(row).getByText(/^[A-Z.]+$/).textContent);
}

it('finds stocks by ticker or name, ignoring case and spaces', async () => {
  fakeFetch(ok);
  const user = userEvent.setup();
  render(<App />);
  const search = await screen.findByRole('searchbox', { name: 'Search stocks' });

  await user.type(search, '  brk ');
  expect(await shownSymbols()).toEqual(['BRK.B']);
  expect(screen.getByRole('status')).toHaveTextContent('1 stock found');

  await user.clear(search);
  await user.type(search, 'CORP');
  expect(await shownSymbols()).toEqual(['MSFT']);

  await user.clear(search);
  await user.type(search, 'inc');
  expect(await shownSymbols()).toEqual(['AAPL', 'BRK.B']);
  expect(screen.getByRole('status')).toHaveTextContent('2 stocks found');
});

it('says when nothing matches, and Clear brings the full list back', async () => {
  fakeFetch(ok);
  const user = userEvent.setup();
  render(<App />);
  const search = await screen.findByRole('searchbox', { name: 'Search stocks' });
  await screen.findByRole('list', { name: 'All stocks' });

  await user.type(search, 'tesla');

  expect(screen.getByText('No stocks match “tesla”.')).toBeInTheDocument();
  expect(screen.queryByRole('list', { name: 'All stocks' })).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('No stocks found');

  await user.click(screen.getByRole('button', { name: 'Clear search' }));

  expect(search).toHaveValue('');
  expect(search).toHaveFocus();
  expect(await shownSymbols()).toEqual(['AAPL', 'MSFT', 'BRK.B']);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

const serverError = () =>
  Promise.resolve(
    Response.json(
      { error: { code: 'INTERNAL', message: 'Something went wrong on the server.' } },
      { status: 500 },
    ),
  );

it('retries a server error twice, then offers Retry', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const retried = Promise.withResolvers<Response>();
  const fetch = fakeFetch(serverError, serverError, serverError, () => retried.promise);
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<App />);

  await vi.advanceTimersByTimeAsync(10_000);

  expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load the stocks.");
  expect(listRequests(fetch)).toBe(3);

  await user.click(screen.getByRole('button', { name: 'Retry' }));

  expect(screen.getByText('Loading stocks…')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  retried.resolve(stocksResponse());
  expect(await shownSymbols()).toEqual(['AAPL', 'MSFT', 'BRK.B']);
  expect(listRequests(fetch)).toBe(4);
});

it('does not retry a client error', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const notFound = () =>
    Promise.resolve(
      Response.json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, { status: 404 }),
    );
  const fetch = fakeFetch(notFound, ok);
  render(<App />);

  await vi.advanceTimersByTimeAsync(10_000);

  expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load the stocks.");
  expect(listRequests(fetch)).toBe(1);
});

it('treats a body that breaks the contract as a failure', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const broken = () => Promise.resolve(Response.json({ stocks: [{ symbol: 'not a symbol' }] }));
  const fetch = fakeFetch(broken, broken, broken);
  render(<App />);

  await vi.advanceTimersByTimeAsync(10_000);

  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(listRequests(fetch)).toBe(3);
});

it('retries after a network error', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const offline = () => Promise.reject(new TypeError('Failed to fetch'));
  fakeFetch(offline, ok);
  render(<App />);

  await vi.advanceTimersByTimeAsync(2_000);

  expect(await shownSymbols()).toEqual(['AAPL', 'MSFT', 'BRK.B']);
});

it('gives up on a request after 10 seconds and tries again', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const hang = (_: unknown, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () =>
        reject(new DOMException('The operation was aborted.', 'AbortError')),
      );
    });
  const fetch = fakeFetch(hang, ok);
  render(<App />);

  await vi.advanceTimersByTimeAsync(9_999);
  expect(listRequests(fetch)).toBe(1);
  expect(screen.getByText('Loading stocks…')).toBeInTheDocument();

  await vi.advanceTimersByTimeAsync(2_000);

  expect(await shownSymbols()).toEqual(['AAPL', 'MSFT', 'BRK.B']);
  expect(listRequests(fetch)).toBe(2);
});
