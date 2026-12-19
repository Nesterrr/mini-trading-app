import { z } from 'zod';

/** An opaque key: do not parse it, and encode it in URLs. */
export const SymbolSchema = z.string().regex(/^[A-Z0-9][A-Z0-9.-]{0,14}$/);

export const StockSchema = z.object({
  symbol: SymbolSchema,
  name: z.string().min(1),
  /** ISO 4217 code. */
  currency: z.string().regex(/^[A-Z]{3}$/),
});

export const StocksResponseSchema = z.object({
  stocks: z.array(StockSchema),
});

export type Stock = z.infer<typeof StockSchema>;
export type StocksResponse = z.infer<typeof StocksResponseSchema>;
