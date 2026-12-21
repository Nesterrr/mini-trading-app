import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type WatchlistState = {
  /** The starred stocks, in the order they were added. */
  symbols: string[];
  /**
   * The watchlist as read when the app started. The first-visit choice comes from it, so it is
   * made once: starring, unstarring or a change from another tab does not move it.
   */
  symbolsAtStart: string[];
};

const initialState: WatchlistState = { symbols: [], symbolsAtStart: [] };

export const watchlistSlice = createSlice({
  name: 'watchlist',
  initialState,
  reducers: {
    /** Starring adds a stock to the end; starring it again removes it. */
    starToggled(state, { payload: symbol }: PayloadAction<string>) {
      const index = state.symbols.indexOf(symbol);
      if (index === -1) state.symbols.push(symbol);
      else state.symbols.splice(index, 1);
    },
  },
});

export const { starToggled } = watchlistSlice.actions;
