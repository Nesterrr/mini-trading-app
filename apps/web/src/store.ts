import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { PriceFeed } from './prices/price-feed.ts';
import { quotesSlice } from './prices/quotes-slice.ts';
import { watchlistSlice } from './watchlist/watchlist-slice.ts';
import { readWatchlist, writeWatchlist } from './watchlist/watchlist-storage.ts';

function createStore() {
  const saved = readWatchlist();
  return configureStore({
    reducer: { quotes: quotesSlice.reducer, watchlist: watchlistSlice.reducer },
    preloadedState: { watchlist: { symbols: saved, symbolsAtStart: saved } },
  });
}

/**
 * Writes the watchlist back whenever it changes. Only a change is written, so stored data
 * that could not be read stays as it was until the user stars or unstars a stock.
 */
function saveWatchlistChanges(store: AppStore) {
  let saved = store.getState().watchlist.symbols;
  store.subscribe(() => {
    const { symbols } = store.getState().watchlist;
    if (symbols === saved) return;
    saved = symbols;
    writeWatchlist(symbols);
  });
}

export type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore['getState']>;

export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppDispatch = useDispatch.withTypes<AppStore['dispatch']>();

/** The store and the price feed, made together so that each app, and each test, gets its own. */
export function createClientState() {
  const store = createStore();
  saveWatchlistChanges(store);
  const priceFeed = new PriceFeed({ url: priceSocketUrl(), dispatch: store.dispatch });
  return { store, priceFeed };
}

function priceSocketUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}
