import type { ErrorResponse, Health, StocksResponse } from '@mini-trading/contracts';
import Fastify, { type FastifyServerOptions } from 'fastify';
import type { MarketDataProvider } from './market-data.ts';

export interface AppOptions {
  provider: MarketDataProvider;
  logger?: FastifyServerOptions['logger'];
}

export function buildApp({ provider, logger = false }: AppOptions) {
  const app = Fastify({ logger });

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
