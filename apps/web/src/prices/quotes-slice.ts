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
  /** Stocks whose price is unavailable: still none some seconds after it was first asked for. */
  unavailable: Record<string, true>;
};

const initialState: QuotesState = { bySymbol: {}, moves: {}, unavailable: {} };

export const quotesSlice = createSlice({
  name: 'quotes',
  initialState,
  reducers: {
    /** A snapshot is the server's current view, so it always replaces what is stored. */
    snapshotReceived(state, { payload }: PayloadAction<Quote[]>) {
      for (const quote of payload) {
        state.bySymbol[quote.symbol] = quote;
        delete state.unavailable[quote.symbol];
      }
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
        delete state.unavailable[quote.symbol];
      }
    },
    pricesUnavailable(state, { payload }: PayloadAction<string[]>) {
      for (const symbol of payload) state.unavailable[symbol] = true;
    },
    /** Quotes of stocks nobody shows any more. */
    quotesReleased(state, { payload }: PayloadAction<string[]>) {
      for (const symbol of payload) {
        delete state.bySymbol[symbol];
        delete state.moves[symbol];
        delete state.unavailable[symbol];
      }
    },
  },
});

export const { snapshotReceived, updateReceived, pricesUnavailable, quotesReleased } =
  quotesSlice.actions;
