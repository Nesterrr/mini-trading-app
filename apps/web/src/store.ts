import { configureStore } from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';
import { PriceFeed } from './prices/price-feed.ts';
import { quotesSlice } from './prices/quotes-slice.ts';

function createStore() {
  return configureStore({ reducer: { quotes: quotesSlice.reducer } });
}

export type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore['getState']>;

export const useAppSelector = useSelector.withTypes<RootState>();

/** The store and the price feed, made together so that each app, and each test, gets its own. */
export function createClientState() {
  const store = createStore();
  const priceFeed = new PriceFeed({ url: priceSocketUrl(), dispatch: store.dispatch });
  return { store, priceFeed };
}

function priceSocketUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}
