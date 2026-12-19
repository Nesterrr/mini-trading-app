import { ErrorResponseSchema, StocksResponseSchema } from '@mini-trading/contracts';
import { expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { createSimulator } from './simulator/simulator.ts';
import { defaultPrices } from './test-support.ts';

it('lists the first stocks of the catalogue', async () => {
  await using app = buildApp({ provider: createSimulator({ ...defaultPrices, stockCount: 50 }) });

  const response = await app.inject('/api/stocks');

  expect(response.statusCode).toBe(200);
  const { stocks } = StocksResponseSchema.parse(response.json());
  expect(stocks).toHaveLength(50);
  expect(stocks.slice(0, 3)).toEqual([
    { symbol: 'AAPL', name: 'Apple Inc.', currency: 'USD' },
    { symbol: 'MSFT', name: 'Microsoft Corporation', currency: 'USD' },
    { symbol: 'NVDA', name: 'NVIDIA Corporation', currency: 'USD' },
  ]);
});

it('lists up to 100 stocks with unique symbols', async () => {
  await using app = buildApp({ provider: createSimulator({ ...defaultPrices, stockCount: 100 }) });

  const { stocks } = StocksResponseSchema.parse((await app.inject('/api/stocks')).json());

  expect(stocks).toHaveLength(100);
  expect(new Set(stocks.map((stock) => stock.symbol)).size).toBe(100);
});

it('hides the cause when the provider fails', async () => {
  const provider = {
    ...createSimulator({ ...defaultPrices, stockCount: 50 }),
    listStocks: () => Promise.reject(new Error('feed password expired')),
  };
  const log: string[] = [];
  await using app = buildApp({ provider, logger: { stream: { write: (line) => log.push(line) } } });

  const response = await app.inject('/api/stocks');

  expect(response.statusCode).toBe(500);
  expect(ErrorResponseSchema.parse(response.json())).toEqual({
    error: { code: 'INTERNAL', message: 'Something went wrong on the server.' },
  });
  expect(log.join('')).toContain('feed password expired');
});
