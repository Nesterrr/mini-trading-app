import { StocksResponseSchema } from '@mini-trading/contracts';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '../api/request.ts';

/** The stock list, loaded once. */
export function useStocks() {
  return useQuery({
    queryKey: ['stocks'],
    queryFn: ({ signal }) => getJson('/api/stocks', StocksResponseSchema, signal),
    select: (response) => response.stocks,
    staleTime: Infinity,
  });
}
