import type { Quote } from '@mini-trading/contracts';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/** The latest quote of each stock in use, by symbol. */
export type QuotesState = Record<string, Quote>;

const initialState: QuotesState = {};

export const quotesSlice = createSlice({
  name: 'quotes',
  initialState,
  reducers: {
    /** A snapshot is the server's current view, so it always replaces what is stored. */
    snapshotReceived(state, { payload }: PayloadAction<Quote[]>) {
      for (const quote of payload) state[quote.symbol] = quote;
    },
    /** An update may arrive late; it only replaces an older quote. */
    updateReceived(state, { payload }: PayloadAction<Quote[]>) {
      for (const quote of payload) {
        const stored = state[quote.symbol];
        if (!stored || quote.time > stored.time) state[quote.symbol] = quote;
      }
    },
    /** Quotes of stocks nobody shows any more. */
    quotesReleased(state, { payload }: PayloadAction<string[]>) {
      for (const symbol of payload) delete state[symbol];
    },
  },
});

export const { snapshotReceived, updateReceived, quotesReleased } = quotesSlice.actions;
