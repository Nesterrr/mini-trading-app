import { z } from 'zod';
import { SymbolSchema } from './stock.ts';

/** UTC epoch milliseconds. */
export const TimeSchema = z.int().nonnegative();

export const PriceSchema = z.number().positive();

/** A stock's price at one moment, with the price its daily change is measured from. */
export const QuoteSchema = z.object({
  symbol: SymbolSchema,
  price: PriceSchema,
  referencePrice: PriceSchema,
  time: TimeSchema,
});

export const MarketStatusSchema = z.object({
  mode: z.enum(['always', 'schedule']),
  isOpen: z.boolean(),
  /** Null while the market is open. */
  nextOpenTime: TimeSchema.nullable(),
});

export type Quote = z.infer<typeof QuoteSchema>;
export type MarketStatus = z.infer<typeof MarketStatusSchema>;
