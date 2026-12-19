import type { MarketDataProvider } from '../market-data.ts';
import { catalogue } from './catalogue.ts';

export interface SimulatorSettings {
  /** How many stocks of the catalogue to list, from the start. */
  stockCount: number;
}

export function createSimulator({ stockCount }: SimulatorSettings): MarketDataProvider {
  const stocks = catalogue.slice(0, stockCount);

  return {
    listStocks: () => Promise.resolve(stocks.map((stock) => ({ ...stock }))),
  };
}
