import { useSearch } from '@tanstack/react-router';
import { useStocks } from './use-stocks.ts';

/**
 * The symbol of the selected stock: the one in the URL or, with none there, the first stock
 * in the list. The first one is not written to the URL. Undefined while the list loads.
 */
export function useSelectedSymbol(): string | undefined {
  const { symbol } = useSearch({ from: '/' });
  const stocks = useStocks();
  return symbol ?? stocks.data?.[0]?.symbol;
}
