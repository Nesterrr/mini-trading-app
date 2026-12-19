// Helpers for the server's tests. They do not import the simulator, which only
// main.ts and the tests themselves may do.
import {
  ServerMessageSchema,
  type ClientMessage,
  type ServerMessage,
} from '@mini-trading/contracts';
import type { Clock } from './clock.ts';
import type { buildApp } from './app.ts';

/** The price settings' defaults, as `readSettings({})` gives them. */
export const defaultPrices = { seed: 1, tickRate: 2, volatility: 1 };

/** 2026-03-02 14:30:00 UTC. */
export const startTime = Date.UTC(2026, 2, 2, 14, 30);

interface Timer {
  callback: () => void;
  ms: number;
  due: number;
}

/** A clock that only moves when the test moves it. */
export class TestClock implements Clock {
  #time: number;
  readonly #timers = new Set<Timer>();

  constructor(time = startTime) {
    this.#time = time;
  }

  now = () => this.#time;

  setInterval = (callback: () => void, ms: number) => {
    const timer = { callback, ms, due: this.#time + ms };
    this.#timers.add(timer);
    return () => void this.#timers.delete(timer);
  };

  get timerCount() {
    return this.#timers.size;
  }

  /** Moves time forward, firing each timer as its time comes. */
  advance(ms: number) {
    const end = this.#time + ms;
    for (;;) {
      const next = [...this.#timers].sort((a, b) => a.due - b.due)[0];
      if (!next || next.due > end) break;
      this.#time = next.due;
      next.due += next.ms;
      next.callback();
    }
    this.#time = end;
  }

  /** Jumps to a time without firing timers, for sampling prices far apart. */
  jumpTo(time: number) {
    this.#time = time;
    for (const timer of this.#timers) timer.due = time + timer.ms;
  }
}

/** A socket client that reads the server's messages in order. */
export async function connect(app: ReturnType<typeof buildApp>) {
  await app.ready();
  const socket = await app.injectWS('/ws');
  const received: ServerMessage[] = [];
  const waiting: ((message: ServerMessage) => void)[] = [];

  socket.on('message', (data: Buffer) => {
    const message = ServerMessageSchema.parse(JSON.parse(data.toString('utf8')));
    const resolve = waiting.shift();
    if (resolve) resolve(message);
    else received.push(message);
  });

  return {
    socket,
    send(message: ClientMessage | string) {
      socket.send(typeof message === 'string' ? message : JSON.stringify(message));
    },
    next(): Promise<ServerMessage> {
      const message = received.shift();
      if (message) return Promise.resolve(message);
      return new Promise((resolve) => waiting.push(resolve));
    },
    /**
     * Resolves with every message that arrives before the server answers a probe.
     * Messages on one socket keep their order, so this shows that nothing else was sent.
     */
    async drain(): Promise<ServerMessage[]> {
      socket.send('probe');
      const messages: ServerMessage[] = [];
      for (;;) {
        const message = await this.next();
        if (message.type === 'error' && message.error.code === 'INVALID_REQUEST') return messages;
        messages.push(message);
      }
    },
  };
}
