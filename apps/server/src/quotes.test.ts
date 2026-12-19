import type { Quote, ServerMessage } from '@mini-trading/contracts';
import { describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { createSimulator } from './simulator/simulator.ts';
import { connect, defaultPrices, startTime, TestClock } from './test-support.ts';

const day = 24 * 60 * 60 * 1000;
// Typed as unknown, so the matchers do not spread `any` through the expectations.
const anyNumber: unknown = expect.any(Number);
const anyString: unknown = expect.any(String);

function testApp(clock = new TestClock(), prices: Partial<typeof defaultPrices> = {}) {
  return buildApp({
    provider: createSimulator({ ...defaultPrices, ...prices, stockCount: 50 }),
    clock,
    batchIntervalMs: 250,
  });
}

function snapshotQuotes(message: ServerMessage): Quote[] {
  if (message.type !== 'snapshot') throw new Error(`Expected a snapshot, got ${message.type}`);
  return message.quotes;
}

async function quoteAt(client: Awaited<ReturnType<typeof connect>>, symbol: string) {
  client.send({ type: 'subscribe', symbols: [symbol] });
  const [quote] = snapshotQuotes(await client.next());
  if (!quote) throw new Error(`No quote for ${symbol}`);
  return quote;
}

describe('subscribe', () => {
  it('answers with a snapshot of the current quotes and the market status', async () => {
    await using app = testApp();
    const client = await connect(app);

    client.send({ type: 'subscribe', symbols: ['AAPL', 'MSFT'] });

    const message = await client.next();
    expect(message).toEqual({
      type: 'snapshot',
      quotes: [
        {
          symbol: 'AAPL',
          price: anyNumber,
          referencePrice: anyNumber,
          time: startTime,
        },
        {
          symbol: 'MSFT',
          price: anyNumber,
          referencePrice: anyNumber,
          time: startTime,
        },
      ],
      marketStatus: { mode: 'always', isOpen: true, nextOpenTime: null },
    });
    for (const quote of snapshotQuotes(message)) {
      expect(Math.round(quote.price * 100)).toBeCloseTo(quote.price * 100, 6);
    }
  });

  it('leaves unknown symbols out of the snapshot and names them in an error', async () => {
    await using app = testApp();
    const client = await connect(app);

    client.send({ type: 'subscribe', symbols: ['AAPL', 'NOPE', 'ZZZ'] });

    expect(snapshotQuotes(await client.next()).map((quote) => quote.symbol)).toEqual(['AAPL']);
    expect(await client.next()).toEqual({
      type: 'error',
      error: { code: 'UNKNOWN_SYMBOL', message: 'Unknown symbols: NOPE, ZZZ' },
    });
  });

  it('sends an empty snapshot when every symbol is unknown', async () => {
    await using app = testApp();
    const client = await connect(app);

    client.send({ type: 'subscribe', symbols: ['NOPE'] });

    expect(snapshotQuotes(await client.next())).toEqual([]);
    expect((await client.next()).type).toBe('error');
  });

  it('gives a new snapshot when subscribing again, and updates the stock once', async () => {
    const clock = new TestClock();
    await using app = testApp(clock);
    const client = await connect(app);
    client.send({ type: 'subscribe', symbols: ['AAPL'] });
    await client.next();

    client.send({ type: 'subscribe', symbols: ['AAPL', 'AAPL'] });
    expect(snapshotQuotes(await client.next())).toHaveLength(1);

    clock.advance(10_000);
    const updates = await client.drain();
    expect(updates.length).toBeGreaterThan(0);
    expect(updates.every((update) => update.type === 'update' && update.quotes.length === 1)).toBe(
      true,
    );
  });
});

describe('updates', () => {
  it('sends the stocks whose price changed, once per batch interval', async () => {
    const clock = new TestClock();
    await using app = testApp(clock);
    const client = await connect(app);
    const [first] = snapshotQuotes(
      await (client.send({ type: 'subscribe', symbols: ['AAPL'] }), client.next()),
    );

    clock.advance(2_000);
    const updates = await client.drain();

    // Two ticks a second for 2 s: at most four changes, each in its own batch.
    expect(updates.length).toBeGreaterThan(0);
    expect(updates.length).toBeLessThanOrEqual(4);
    let previous = first;
    for (const update of updates) {
      if (update.type !== 'update') throw new Error(`Expected an update, got ${update.type}`);
      const [quote] = update.quotes;
      expect(update.quotes).toHaveLength(1);
      expect(quote?.time).toBeGreaterThan(previous?.time ?? 0);
      expect(quote?.price).not.toBe(previous?.price);
      previous = quote;
    }
  });

  it('sends nothing between ticks', async () => {
    const clock = new TestClock();
    await using app = testApp(clock, { tickRate: 1 });
    const client = await connect(app);
    client.send({ type: 'subscribe', symbols: ['AAPL', 'MSFT'] });
    await client.next();

    // The next tick starts 1 s after the snapshot; batches before it have nothing to send.
    clock.advance(750);

    expect(await client.drain()).toEqual([]);
  });

  it('gives each stock from one to five quotes a second, by the tick rate', async () => {
    for (const tickRate of [1, 5]) {
      const clock = new TestClock();
      await using app = buildApp({
        provider: createSimulator({ ...defaultPrices, tickRate, stockCount: 50 }),
        clock,
        batchIntervalMs: 50,
      });
      const client = await connect(app);
      client.send({ type: 'subscribe', symbols: ['AAPL'] });
      await client.next();

      clock.advance(10_000);
      const times = (await client.drain()).flatMap((message) =>
        message.type === 'update' ? message.quotes.map((quote) => quote.time) : [],
      );

      expect(times.length).toBeGreaterThan(0);
      expect(times.length).toBeLessThanOrEqual(10 * tickRate);
      for (const time of times) expect((time - startTime) % (1000 / tickRate)).toBe(0);
    }
  });

  it('stops after unsubscribe, and ignores unsubscribing from other symbols', async () => {
    const clock = new TestClock();
    await using app = testApp(clock);
    const client = await connect(app);
    client.send({ type: 'subscribe', symbols: ['AAPL'] });
    await client.next();

    client.send({ type: 'unsubscribe', symbols: ['AAPL', 'MSFT'] });
    // The probe's answer shows that the server has read the unsubscribe.
    expect(await client.drain()).toEqual([]);
    clock.advance(10_000);

    expect(await client.drain()).toEqual([]);
  });

  // A client that is gone cannot see whether batches still run, so these tests look at
  // the clock the server was given: like a fake fetch, it is the boundary, not the inside.
  it('stops the batch timer when the client disconnects', async () => {
    const clock = new TestClock();
    await using app = testApp(clock);
    const client = await connect(app);
    expect(clock.timerCount).toBe(1);

    const closed = new Promise((resolve) => client.socket.once('close', resolve));
    client.socket.terminate();
    await closed;
    await expect.poll(() => clock.timerCount).toBe(0);
  });

  // Through a real port: the plugin closes the sockets it tracks when the app closes,
  // and `injectWS` connections are not among them.
  it('stops the batch timers when the app closes', async () => {
    const clock = new TestClock();
    const app = testApp(clock);
    await app.listen({ host: '127.0.0.1', port: 0 });
    const { port } = app.server.address() as { port: number };
    for (let index = 0; index < 2; index++) {
      const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
      await new Promise((resolve) => socket.addEventListener('open', resolve));
    }
    await expect.poll(() => clock.timerCount).toBe(2);

    await app.close();

    await expect.poll(() => clock.timerCount).toBe(0);
  });
});

describe('invalid messages', () => {
  it.each([
    ['not JSON', 'hello'],
    ['an unknown type', JSON.stringify({ type: 'buy', symbols: ['AAPL'] })],
    ['no symbols', JSON.stringify({ type: 'subscribe', symbols: [] })],
    ['too many symbols', JSON.stringify({ type: 'subscribe', symbols: Array(201).fill('AAPL') })],
    ['an invalid symbol', JSON.stringify({ type: 'subscribe', symbols: ['aapl'] })],
  ])('answers %s with INVALID_REQUEST and keeps the connection', async (_, text) => {
    await using app = testApp();
    const client = await connect(app);

    client.send(text);

    expect(await client.next()).toEqual({
      type: 'error',
      error: { code: 'INVALID_REQUEST', message: anyString },
    });
    client.send({ type: 'subscribe', symbols: ['AAPL'] });
    expect((await client.next()).type).toBe('snapshot');
  });
});

describe('prices', () => {
  it('are the same for the same settings and time, and differ for another seed', async () => {
    const quotes = async (seed: number) => {
      await using app = testApp(new TestClock(), { seed });
      const client = await connect(app);
      client.send({ type: 'subscribe', symbols: ['AAPL', 'MSFT', 'NVDA'] });
      return snapshotQuotes(await client.next());
    };

    expect(await quotes(7)).toEqual(await quotes(7));
    expect(await quotes(7)).not.toEqual(await quotes(8));
  });

  it('measure the daily change from the price 24 hours earlier', async () => {
    const clock = new TestClock();
    await using app = testApp(clock);
    const client = await connect(app);

    const now = await quoteAt(client, 'AAPL');
    clock.jumpTo(startTime - day);
    const dayBefore = await quoteAt(client, 'AAPL');

    expect(now.referencePrice).toBe(dayBefore.price);
  });

  it('stay within a plausible range over five years', async () => {
    const clock = new TestClock();
    await using app = testApp(clock);
    const client = await connect(app);

    const prices: number[] = [];
    for (let time = startTime - 5 * 365 * day; time <= startTime; time += day / 4) {
      clock.jumpTo(time);
      prices.push((await quoteAt(client, 'AAPL')).price);
    }

    expect(Math.max(...prices) / Math.min(...prices)).toBeLessThanOrEqual(2.5);
    expect(Math.max(...prices) / Math.min(...prices)).toBeGreaterThan(1.2);
  });
});
