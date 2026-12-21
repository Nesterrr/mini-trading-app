import {
  HistoryParamsSchema,
  HistoryQuerySchema,
  type ErrorResponse,
  type Health,
  type HistoryResponse,
  type StocksResponse,
} from '@mini-trading/contracts';
import websocket from '@fastify/websocket';
import Fastify, { type FastifyServerOptions } from 'fastify';
import { systemClock, type Clock } from './clock.ts';
import type { MarketDataProvider } from './market-data.ts';
import { priceSocket } from './price-socket.ts';

export interface AppOptions {
  provider: MarketDataProvider;
  clock?: Clock;
  batchIntervalMs?: number;
  logger?: FastifyServerOptions['logger'];
}

export function buildApp({
  provider,
  clock = systemClock,
  batchIntervalMs = 250,
  logger = false,
}: AppOptions) {
  const app = Fastify({ logger });

  void app.register(websocket);
  void app.register((app, _options, done) => {
    priceSocket(app, { provider, clock, batchIntervalMs });
    done();
  });

  // The cause is logged, never sent: it may hold details the client must not see.
  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, 'Request failed');
    const body: ErrorResponse = {
      error: { code: 'INTERNAL', message: 'Something went wrong on the server.' },
    };
    return reply.status(500).send(body);
  });

  app.setNotFoundHandler((request, reply) => {
    const body: ErrorResponse = {
      error: { code: 'NOT_FOUND', message: `Not found: ${request.method} ${request.url}` },
    };
    return reply.status(404).send(body);
  });

  app.get('/api/health', (): Health => ({ status: 'ok' }));

  app.get('/api/stocks', async (): Promise<StocksResponse> => ({
    stocks: await provider.listStocks(),
  }));

  app.get('/api/stocks/:symbol/history', async (request, reply) => {
    const params = HistoryParamsSchema.safeParse(request.params);
    const query = HistoryQuerySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      const body: ErrorResponse = {
        error: { code: 'INVALID_REQUEST', message: 'Expected a stock symbol and period=1D.' },
      };
      return reply.status(400).send(body);
    }
    const { symbol } = params.data;
    const history = await provider.getHistory(symbol, query.data.period, clock.now());
    if (!history) {
      const body: ErrorResponse = {
        error: { code: 'UNKNOWN_SYMBOL', message: `Unknown stock: ${symbol}` },
      };
      return reply.status(404).send(body);
    }
    const body: HistoryResponse = history;
    return body;
  });

  return app;
}
