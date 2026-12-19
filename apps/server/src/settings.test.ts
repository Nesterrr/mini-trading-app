import { describe, expect, it } from 'vitest';
import { readSettings } from './settings.ts';

describe('readSettings', () => {
  it('uses the defaults when nothing is set', () => {
    expect(readSettings({})).toEqual({ port: 3001, stockCount: 50 });
  });

  it('treats an empty value as not set', () => {
    expect(readSettings({ PORT: '', STOCK_COUNT: '' })).toEqual({ port: 3001, stockCount: 50 });
  });

  it('reads the values that are set', () => {
    expect(readSettings({ PORT: '8080', STOCK_COUNT: '100' })).toEqual({
      port: 8080,
      stockCount: 100,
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
  ])('rejects %s=%j', (name, value) => {
    expect(() => readSettings({ [name]: value })).toThrow(`${name}`);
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
