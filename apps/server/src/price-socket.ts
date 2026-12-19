import {
  ClientMessageSchema,
  type ApiError,
  type Quote,
  type ServerMessage,
} from '@mini-trading/contracts';
// Loads the plugin's types for `{ websocket: true }` routes.
import type {} from '@fastify/websocket';
import type { FastifyInstance } from 'fastify';
import type { WebSocket } from 'ws';
import type { Clock } from './clock.ts';
import type { MarketDataProvider } from './market-data.ts';

export interface PriceSocketOptions {
  provider: MarketDataProvider;
  clock: Clock;
  batchIntervalMs: number;
}

/**
 * `WS /ws`: a client subscribes to symbols, gets a snapshot, then one update per batch
 * interval with the stocks whose price changed. Must be registered after `@fastify/websocket`.
 */
export function priceSocket(
  app: FastifyInstance,
  { provider, clock, batchIntervalMs }: PriceSocketOptions,
) {
  app.get('/ws', { websocket: true }, (socket, request) => {
    /** Subscribed symbols, with the price last sent to this client. */
    const lastSent = new Map<string, number>();

    const send = (message: ServerMessage) => {
      if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
    };
    const sendError = (code: ApiError['code'], message: string) =>
      send({ type: 'error', error: { code, message } });

    const stopBatches = clock.setInterval(() => {
      if (lastSent.size === 0) return;
      const now = clock.now();
      const changed: Quote[] = [];
      for (const [symbol, price] of lastSent) {
        const quote = provider.getQuote(symbol, now);
        if (quote && quote.price !== price) {
          changed.push(quote);
          lastSent.set(symbol, quote.price);
        }
      }
      if (changed.length > 0) send({ type: 'update', quotes: changed });
    }, batchIntervalMs);

    socket.on('close', stopBatches);

    socket.on('message', (data: WebSocket.RawData, isBinary: boolean) => {
      const parsed = isBinary ? undefined : parseJson(rawText(data));
      const result = ClientMessageSchema.safeParse(parsed);
      if (!result.success) {
        request.log.debug({ issues: result.error.issues }, 'Invalid socket message');
        sendError('INVALID_REQUEST', 'Expected a subscribe or unsubscribe message.');
        return;
      }
      const message = result.data;
      const symbols = [...new Set(message.symbols)];

      if (message.type === 'unsubscribe') {
        for (const symbol of symbols) lastSent.delete(symbol);
        return;
      }

      // The snapshot and the subscription are made in one synchronous step,
      // so no change can fall between them.
      const now = clock.now();
      const quotes: Quote[] = [];
      const unknown: string[] = [];
      for (const symbol of symbols) {
        const quote = provider.getQuote(symbol, now);
        if (quote) {
          quotes.push(quote);
          lastSent.set(symbol, quote.price);
        } else {
          unknown.push(symbol);
        }
      }
      send({ type: 'snapshot', quotes, marketStatus: provider.getMarketStatus(now) });
      if (unknown.length > 0) sendError('UNKNOWN_SYMBOL', `Unknown symbols: ${unknown.join(', ')}`);
    });
  });
}

function rawText(data: WebSocket.RawData): string {
  if (Array.isArray(data)) return Buffer.concat(data).toString('utf8');
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString('utf8');
  return data.toString('utf8');
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
