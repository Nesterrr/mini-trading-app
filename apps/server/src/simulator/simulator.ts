import type { MarketStatus, Period, PricePoint } from '@mini-trading/contracts';
import type { MarketDataProvider } from '../market-data.ts';
import { catalogue } from './catalogue.ts';
import { createPriceFunction, type PriceFunctionSettings } from './price.ts';

export interface SimulatorSettings extends PriceFunctionSettings {
  /** How many stocks of the catalogue to list, from the start. */
  stockCount: number;
}

const minute = 60_000;
const day = 24 * 60 * minute;

/** Each period's length and interval. Intervals are aligned to UTC. */
const periods: Record<Period, { lengthMs: number; intervalMs: number }> = {
  '1D': { lengthMs: day, intervalMs: 5 * minute },
};

// Market hours arrive in #7; until then the market never closes.
const alwaysOpen: MarketStatus = { mode: 'always', isOpen: true, nextOpenTime: null };

export function createSimulator({
  stockCount,
  ...priceSettings
}: SimulatorSettings): MarketDataProvider {
  const stocks = catalogue.slice(0, stockCount);
  const prices = new Map(
    stocks.map((stock) => [stock.symbol, createPriceFunction(stock.symbol, priceSettings)]),
  );

  return {
    listStocks: () => Promise.resolve(stocks.map((stock) => ({ ...stock }))),

    getQuote(symbol, time) {
      const priceFunction = prices.get(symbol);
      if (!priceFunction) return undefined;
      const { price, time: quoteTime } = priceFunction.priceAt(time);
      // In `always` mode the daily change compares with the price 24 hours earlier.
      const referencePrice = priceFunction.priceAt(quoteTime - day).price;
      return { symbol, price, referencePrice, time: quoteTime };
    },

    getMarketStatus: () => ({ ...alwaysOpen }),

    // Market sessions arrive in #7; until then history covers the whole period.
    getHistory(symbol, period, time) {
      const priceFunction = prices.get(symbol);
      if (!priceFunction) return Promise.resolve(undefined);
      const { lengthMs, intervalMs } = periods[period];
      const { price: priceAtAsOf, time: asOf } = priceFunction.priceAt(time);
      const intervalStart = (at: number) => Math.floor(at / intervalMs) * intervalMs;
      const lastStart = intervalStart(asOf);
      const points: PricePoint[] = [];
      // From the interval that holds `asOf - lengthMs`, so the whole period is covered.
      for (let start = intervalStart(asOf - lengthMs); start < lastStart; start += intervalMs) {
        // A finished interval's price is the one at its last millisecond.
        points.push({ time: start, price: priceFunction.priceAt(start + intervalMs - 1).price });
      }
      points.push({ time: lastStart, price: priceAtAsOf });
      return Promise.resolve({ symbol, period, intervalMs, asOf, points });
    },
  };
}
