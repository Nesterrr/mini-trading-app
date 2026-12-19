import {
  maxSymbolsPerMessage,
  ServerMessageSchema,
  type ClientMessage,
} from '@mini-trading/contracts';
import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';
import { quotesReleased, snapshotReceived, updateReceived } from './quotes-slice.ts';

export interface PriceFeedOptions {
  /** Where `WS /ws` is, such as `ws://localhost:5173/ws`. */
  url: string;
  dispatch: Dispatch<UnknownAction>;
}

/**
 * Owns the client's price socket. Components ask for symbols and get a release function;
 * the feed counts the requests for each symbol, tells the server what changed, and
 * dispatches each snapshot or update as one action. Reconnection arrives in #6.
 */
export class PriceFeed {
  readonly #url: string;
  readonly #dispatch: Dispatch<UnknownAction>;
  /** How many requests need each symbol. */
  readonly #wanted = new Map<string, number>();
  /** Symbols the server has been asked for on the current socket. */
  readonly #subscribed = new Set<string>();
  /** Symbols released since the last sync, whose quotes may need removing. */
  readonly #released = new Set<string>();
  #socket: WebSocket | undefined;
  #syncScheduled = false;

  constructor({ url, dispatch }: PriceFeedOptions) {
    this.#url = url;
    this.#dispatch = dispatch;
  }

  /** Asks for live quotes of these symbols until the returned function is called. */
  subscribe(symbols: readonly string[]): () => void {
    const unique = [...new Set(symbols)];
    for (const symbol of unique) this.#wanted.set(symbol, (this.#wanted.get(symbol) ?? 0) + 1);
    this.#scheduleSync();

    let released = false;
    return () => {
      if (released) return;
      released = true;
      for (const symbol of unique) {
        const count = (this.#wanted.get(symbol) ?? 0) - 1;
        if (count > 0) {
          this.#wanted.set(symbol, count);
        } else {
          this.#wanted.delete(symbol);
          this.#released.add(symbol);
        }
      }
      this.#scheduleSync();
    };
  }

  // Changes made together, such as a re-render that releases and asks again, are sent
  // as one message, once the current task is done.
  #scheduleSync() {
    if (this.#syncScheduled) return;
    this.#syncScheduled = true;
    queueMicrotask(() => {
      this.#syncScheduled = false;
      this.#sync();
    });
  }

  #sync() {
    const gone = [...this.#released].filter((symbol) => !this.#wanted.has(symbol));
    this.#released.clear();
    if (gone.length > 0) this.#dispatch(quotesReleased(gone));

    if (!this.#socket && this.#wanted.size > 0) this.#connect();
    const socket = this.#socket;
    // Until the socket opens, `open` sends everything wanted.
    if (!socket || socket.readyState !== socket.OPEN) return;

    const toAdd = [...this.#wanted.keys()].filter((symbol) => !this.#subscribed.has(symbol));
    const toRemove = [...this.#subscribed].filter((symbol) => !this.#wanted.has(symbol));
    for (const symbol of toAdd) this.#subscribed.add(symbol);
    for (const symbol of toRemove) this.#subscribed.delete(symbol);
    this.#send('unsubscribe', toRemove);
    this.#send('subscribe', toAdd);
  }

  #connect() {
    const socket = new WebSocket(this.#url);
    this.#socket = socket;
    this.#subscribed.clear();

    // Events from a socket that is no longer the current one are ignored.
    socket.addEventListener('open', () => {
      if (socket === this.#socket) this.#sync();
    });
    socket.addEventListener('message', (event: MessageEvent) => {
      if (socket === this.#socket) this.#receive(event.data);
    });
    // A closed socket stays the current one, so the feed does not open another and the
    // shown prices stay as they are. Reconnection arrives in #6.
  }

  #send(type: ClientMessage['type'], symbols: string[]) {
    for (let start = 0; start < symbols.length; start += maxSymbolsPerMessage) {
      const message: ClientMessage = {
        type,
        symbols: symbols.slice(start, start + maxSymbolsPerMessage),
      };
      this.#socket?.send(JSON.stringify(message));
    }
  }

  #receive(data: unknown) {
    const result = ServerMessageSchema.safeParse(
      typeof data === 'string' ? parseJson(data) : undefined,
    );
    if (!result.success) {
      console.warn('Skipped an invalid price message', result.error.issues);
      return;
    }
    const message = result.data;
    if (message.type === 'error') {
      console.warn(`Price server: ${message.error.code}: ${message.error.message}`);
      return;
    }
    // A message may still carry stocks released since it was sent.
    const quotes = message.quotes.filter((quote) => this.#wanted.has(quote.symbol));
    if (quotes.length === 0) return;
    this.#dispatch(message.type === 'snapshot' ? snapshotReceived(quotes) : updateReceived(quotes));
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
