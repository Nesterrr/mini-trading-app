import { HistoryResponseSchema, type Period } from '@mini-trading/contracts';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '../api/request.ts';

/** A stock's history over a period, cached by stock and period. */
export function useHistory(symbol: string, period: Period) {
  return useQuery({
    queryKey: ['history', symbol, period],
    queryFn: ({ signal }) =>
      getJson(
        `/api/stocks/${encodeURIComponent(symbol)}/history?period=${period}`,
        HistoryResponseSchema,
        signal,
      ),
  });
}
