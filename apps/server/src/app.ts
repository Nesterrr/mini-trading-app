import {
  HistoryParamsSchema,
  HistoryQuerySchema,
  type ApiError,
  type ErrorResponse,
  type Health,
  type HistoryResponse,
  type StocksResponse,
} from '@mini-trading/contracts';
import websocket from '@fastify/websocket';
import Fastify, { type FastifyReply, type FastifyServerOptions } from 'fastify';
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
    return sendError(reply, 500, 'INTERNAL', 'Something went wrong on the server.');
  });

  app.setNotFoundHandler((request, reply) => {
    return sendError(reply, 404, 'NOT_FOUND', `Not found: ${request.method} ${request.url}`);
  });

  app.get('/api/health', (): Health => ({ status: 'ok' }));

  app.get('/api/stocks', async (): Promise<StocksResponse> => ({
    stocks: await provider.listStocks(),
  }));

  app.get('/api/stocks/:symbol/history', async (request, reply) => {
    const params = HistoryParamsSchema.safeParse(request.params);
    const query = HistoryQuerySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      return sendError(reply, 400, 'INVALID_REQUEST', 'Expected a stock symbol and period=1D.');
    }
    const { symbol } = params.data;
    const history = await provider.getHistory(symbol, query.data.period, clock.now());
    if (!history) {
      return sendError(reply, 404, 'UNKNOWN_SYMBOL', `Unknown stock: ${symbol}`);
    }
    const body: HistoryResponse = history;
    return body;
  });

  return app;
}

/** Sends the body every failed REST response has. */
function sendError(reply: FastifyReply, status: number, code: ApiError['code'], message: string) {
  const body: ErrorResponse = { error: { code, message } };
  return reply.status(status).send(body);
}
