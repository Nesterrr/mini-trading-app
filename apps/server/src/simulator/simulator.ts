import type { MarketStatus } from '@mini-trading/contracts';
import type { MarketDataProvider } from '../market-data.ts';
import { catalogue } from './catalogue.ts';
import { createPriceFunction, type PriceFunctionSettings } from './price.ts';

export interface SimulatorSettings extends PriceFunctionSettings {
  /** How many stocks of the catalogue to list, from the start. */
  stockCount: number;
}

const day = 24 * 60 * 60 * 1000;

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
  };
}
