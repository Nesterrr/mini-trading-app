import { useSearch } from '@tanstack/react-router';
import { useAppSelector } from '../store.ts';
import { useStocks } from './use-stocks.ts';

/**
 * The symbol of the selected stock: the one in the URL or, with none there, the first-visit
 * choice: the first watchlist stock that the list holds, else the first stock in the list.
 * The choice is not written to the URL. Undefined while the list loads.
 */
export function useSelectedSymbol(): string | undefined {
  const { symbol } = useSearch({ from: '/' });
  const stocks = useStocks();
  const symbolsAtStart = useAppSelector((state) => state.watchlist.symbolsAtStart);
  if (symbol !== undefined || !stocks.data) return symbol;
  const listed = new Set(stocks.data.map((stock) => stock.symbol));
  return symbolsAtStart.find((saved) => listed.has(saved)) ?? stocks.data[0]?.symbol;
}
