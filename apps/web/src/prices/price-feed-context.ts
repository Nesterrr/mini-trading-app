import { createContext, useContext, useEffect } from 'react';
import type { PriceFeed } from './price-feed.ts';

export const PriceFeedContext = createContext<PriceFeed | null>(null);

/** Keeps live quotes coming for these symbols while the component is shown. */
export function usePriceSubscription(symbols: readonly string[]) {
  const feed = useContext(PriceFeedContext);
  if (!feed) throw new Error('usePriceSubscription needs a PriceFeedContext provider');

  // The key keeps the subscription when the caller passes a new array with the same symbols.
  const key = symbols.join(' ');
  useEffect(() => feed.subscribe(key === '' ? [] : key.split(' ')), [feed, key]);
}
