import type { HistoryResponse, MarketStatus, Period, Quote, Stock } from '@mini-trading/contracts';

/**
 * Where prices come from. The simulator implements it; a real provider can replace it
 * without changing the API or the client.
 */
export interface MarketDataProvider {
  listStocks(): Promise<Stock[]>;
  /** The quote in effect at `time`, or `undefined` for an unknown symbol. */
  getQuote(symbol: string, time: number): Quote | undefined;
  getMarketStatus(time: number): MarketStatus;
  /** The history up to `time`, or `undefined` for an unknown symbol. */
  getHistory(symbol: string, period: Period, time: number): Promise<HistoryResponse | undefined>;
}
