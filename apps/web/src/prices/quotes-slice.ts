import type { Quote } from '@mini-trading/contracts';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type QuotesState = {
  /** The latest quote of each stock in use, by symbol. */
  bySymbol: Record<string, Quote>;
  /**
   * How many times an update has changed each stock's price. A price highlight follows this,
   * not the quote, because a first price and a snapshot must not highlight.
   */
  moves: Record<string, number>;
};

const initialState: QuotesState = { bySymbol: {}, moves: {} };

export const quotesSlice = createSlice({
  name: 'quotes',
  initialState,
  reducers: {
    /** A snapshot is the server's current view, so it always replaces what is stored. */
    snapshotReceived(state, { payload }: PayloadAction<Quote[]>) {
      for (const quote of payload) state.bySymbol[quote.symbol] = quote;
    },
    /** An update may arrive late; it only replaces an older quote. */
    updateReceived(state, { payload }: PayloadAction<Quote[]>) {
      for (const quote of payload) {
        const stored = state.bySymbol[quote.symbol];
        if (stored && quote.time <= stored.time) continue;
        if (stored && quote.price !== stored.price) {
          state.moves[quote.symbol] = (state.moves[quote.symbol] ?? 0) + 1;
        }
        state.bySymbol[quote.symbol] = quote;
      }
    },
    /** Quotes of stocks nobody shows any more. */
    quotesReleased(state, { payload }: PayloadAction<string[]>) {
      for (const symbol of payload) {
        delete state.bySymbol[symbol];
        delete state.moves[symbol];
      }
    },
  },
});

export const { snapshotReceived, updateReceived, quotesReleased } = quotesSlice.actions;
