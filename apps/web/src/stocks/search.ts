import type { Stock } from '@mini-trading/contracts';

/** Normalises what the user typed: surrounding spaces and case do not matter. */
export function normaliseSearch(text: string): string {
  return text.trim().toLocaleLowerCase();
}

/** Stocks whose name or ticker contains the search. An empty search matches every stock. */
export function filterStocks(stocks: readonly Stock[], search: string): Stock[] {
  if (search === '') return [...stocks];
  return stocks.filter(
    (stock) =>
      stock.symbol.toLocaleLowerCase().includes(search) ||
      stock.name.toLocaleLowerCase().includes(search),
  );
}

export function resultsMessage(count: number): string {
  if (count === 0) return 'No stocks found';
  return count === 1 ? '1 stock found' : `${count} stocks found`;
}
