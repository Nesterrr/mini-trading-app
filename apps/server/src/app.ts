import type { ErrorResponse, Health, StocksResponse } from '@mini-trading/contracts';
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

  return app;
}
