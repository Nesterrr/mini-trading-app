import type { Stock } from '@mini-trading/contracts';

/**
 * Where prices come from. The simulator implements it; a real provider can replace it
 * without changing the API or the client. Later slices add quotes, history and subscriptions.
 */
export interface MarketDataProvider {
  listStocks(): Promise<Stock[]>;
}
