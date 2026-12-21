import type { Period } from '@mini-trading/contracts';
import { useSearch } from '@tanstack/react-router';

/** The chart's period: the one in the URL, or 1D with none there. */
export function useSelectedPeriod(): Period {
  return useSearch({ from: '/' }).period ?? '1D';
}
