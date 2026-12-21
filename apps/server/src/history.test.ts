import { ErrorResponseSchema, HistoryResponseSchema, type Quote } from '@mini-trading/contracts';
import { expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { createSimulator } from './simulator/simulator.ts';
import { connect, defaultPrices, TestClock } from './test-support.ts';

const minute = 60_000;
const fiveMinutes = 5 * minute;

function testApp(clock = new TestClock()) {
  return buildApp({
    provider: createSimulator({ ...defaultPrices, stockCount: 50 }),
    clock,
  });
}

async function historyOf(app: ReturnType<typeof testApp>, symbol = 'AAPL') {
  const response = await app.inject(`/api/stocks/${symbol}/history?period=1D`);
  return HistoryResponseSchema.parse(response.json());
}

/** The quote the socket gives for `symbol` at the clock's current time. */
async function liveQuote(app: ReturnType<typeof testApp>, symbol = 'AAPL'): Promise<Quote> {
  const client = await connect(app);
  client.send({ type: 'subscribe', symbols: [symbol] });
  const message = await client.next();
  const quote = message.type === 'snapshot' ? message.quotes[0] : undefined;
  if (!quote) throw new Error(`No snapshot quote for ${symbol}`);
  client.socket.terminate();
  return quote;
}

it('returns 24 hours of 5-minute points that end at now', async () => {
  // 14:32:10.300, inside the interval that starts at 14:30.
  const now = Date.UTC(2026, 2, 2, 14, 32, 10, 300);
  await using app = testApp(new TestClock(now));

  const response = await app.inject('/api/stocks/AAPL/history?period=1D');

  expect(response.statusCode).toBe(200);
  const history = HistoryResponseSchema.parse(response.json());
  expect(history).toMatchObject({ symbol: 'AAPL', period: '1D', intervalMs: fiveMinutes });
  // The tick in effect: at 2 ticks a second, the one that started at 14:32:10.000.
  expect(history.asOf).toBe(Date.UTC(2026, 2, 2, 14, 32, 10));
  const times = history.points.map((point) => point.time);
  expect(times).toHaveLength(289);
  // From the interval that holds 24 hours before now, to the one that holds now.
  expect(times[0]).toBe(Date.UTC(2026, 2, 1, 14, 30));
  expect(times.at(-1)).toBe(Date.UTC(2026, 2, 2, 14, 30));
  times.forEach((time, index) => {
    expect(time).toBe(Date.UTC(2026, 2, 1, 14, 30) + index * fiveMinutes);
  });
});

it('ends at the live price', async () => {
  const clock = new TestClock(Date.UTC(2026, 2, 2, 14, 32, 10, 300));
  await using app = testApp(clock);

  const history = await historyOf(app);
  const quote = await liveQuote(app);

  expect(history.asOf).toBe(quote.time);
  expect(history.points.at(-1)?.price).toBe(quote.price);
});

it('gives a finished interval the price of its last moment', async () => {
  const clock = new TestClock(Date.UTC(2026, 2, 2, 14, 32, 10, 300));
  await using app = testApp(clock);

  const history = await historyOf(app);
  // The interval from 14:20 to 14:25, and the live price just before it ended.
  const point = history.points.find((candidate) => candidate.time === Date.UTC(2026, 2, 2, 14, 20));
  clock.jumpTo(Date.UTC(2026, 2, 2, 14, 25) - 1);
  const quote = await liveQuote(app);

  expect(point?.price).toBe(quote.price);
});

it('answers an unknown stock with UNKNOWN_SYMBOL', async () => {
  await using app = testApp();

  const response = await app.inject('/api/stocks/ZZZZ/history?period=1D');

  expect(response.statusCode).toBe(404);
  expect(ErrorResponseSchema.parse(response.json())).toEqual({
    error: { code: 'UNKNOWN_SYMBOL', message: 'Unknown stock: ZZZZ' },
  });
});

it.each([
  ['no period', '/api/stocks/AAPL/history'],
  ['a period this slice does not serve', '/api/stocks/AAPL/history?period=1W'],
  ['a lowercase period', '/api/stocks/AAPL/history?period=1d'],
  ['a symbol outside the format', '/api/stocks/aapl/history?period=1D'],
])('answers %s with INVALID_REQUEST', async (_case, url) => {
  await using app = testApp();

  const response = await app.inject(url);

  expect(response.statusCode).toBe(400);
  expect(ErrorResponseSchema.parse(response.json()).error.code).toBe('INVALID_REQUEST');
});

it('hides the cause when the provider fails', async () => {
  const provider = {
    ...createSimulator({ ...defaultPrices, stockCount: 50 }),
    getHistory: () => Promise.reject(new Error('history store offline')),
  };
  await using app = buildApp({ provider });

  const response = await app.inject('/api/stocks/AAPL/history?period=1D');

  expect(response.statusCode).toBe(500);
  expect(ErrorResponseSchema.parse(response.json())).toEqual({
    error: { code: 'INTERNAL', message: 'Something went wrong on the server.' },
  });
});
