import { describe, expect, it } from 'vitest';
import { readSettings } from './settings.ts';

describe('readSettings', () => {
  const defaults = {
    port: 3001,
    stockCount: 50,
    seed: 1,
    tickRate: 2,
    volatility: 1,
    batchIntervalMs: 250,
  };

  it('uses the defaults when nothing is set', () => {
    expect(readSettings({})).toEqual(defaults);
  });

  it('treats an empty value as not set', () => {
    const empty = Object.fromEntries(
      ['PORT', 'STOCK_COUNT', 'SEED', 'TICK_RATE', 'VOLATILITY', 'BATCH_INTERVAL_MS'].map(
        (name) => [name, ''],
      ),
    );
    expect(readSettings(empty)).toEqual(defaults);
  });

  it('reads the values that are set', () => {
    expect(
      readSettings({
        PORT: '8080',
        STOCK_COUNT: '100',
        SEED: '4294967295',
        TICK_RATE: '5',
        VOLATILITY: '2.5',
        BATCH_INTERVAL_MS: '1000',
      }),
    ).toEqual({
      port: 8080,
      stockCount: 100,
      seed: 4_294_967_295,
      tickRate: 5,
      volatility: 2.5,
      batchIntervalMs: 1000,
    });
  });

  it.each([
    ['PORT', '0'],
    ['PORT', '65536'],
    ['PORT', 'http'],
    ['STOCK_COUNT', '0'],
    ['STOCK_COUNT', '101'],
    ['STOCK_COUNT', '2.5'],
    ['STOCK_COUNT', ' 7'],
    ['SEED', '-1'],
    ['SEED', '4294967296'],
    ['TICK_RATE', '0'],
    ['TICK_RATE', '6'],
    ['VOLATILITY', '0.05'],
    ['VOLATILITY', '11'],
    ['VOLATILITY', '1e1'],
    ['VOLATILITY', '.5'],
    ['BATCH_INTERVAL_MS', '49'],
    ['BATCH_INTERVAL_MS', '5001'],
  ])('rejects %s=%j', (name, value) => {
    expect(() => readSettings({ [name]: value })).toThrow(`${name}`);
  });

  it('says a decimal setting takes a number', () => {
    expect(() => readSettings({ VOLATILITY: 'high' })).toThrow(
      'VOLATILITY must be a number from 0.1 to 10, got "high"',
    );
  });

  it('names every invalid setting, what it expects and what it got', () => {
    expect(() => readSettings({ PORT: 'http', STOCK_COUNT: '500' })).toThrow(
      [
        'Invalid settings:',
        '  PORT must be a whole number from 1 to 65535, got "http"',
        '  STOCK_COUNT must be a whole number from 1 to 100, got "500"',
      ].join('\n'),
    );
  });
});
