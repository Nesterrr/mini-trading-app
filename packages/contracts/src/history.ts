import { z } from 'zod';
import { PriceSchema, TimeSchema } from './quote.ts';
import { SymbolSchema } from './stock.ts';

/** The stretch of time a chart covers. Only 1D until #22 adds the other five. */
export const PeriodSchema = z.enum(['1D']);

/** The path parameters of `GET /api/stocks/:symbol/history`. */
export const HistoryParamsSchema = z.object({ symbol: SymbolSchema });

/** The query of `GET /api/stocks/:symbol/history`. */
export const HistoryQuerySchema = z.object({ period: PeriodSchema });

/** The last price within one interval, placed at the start of that interval. */
export const PricePointSchema = z.object({
  time: TimeSchema,
  price: PriceSchema,
});

/** A stock's past prices over a period, ending at the price at `asOf`. */
export const HistoryResponseSchema = z.object({
  symbol: SymbolSchema,
  period: PeriodSchema,
  /** The stretch of time one point stands for. */
  intervalMs: z.int().positive(),
  /** The time of the last point's price. */
  asOf: TimeSchema,
  /** Ascending, with unique times. */
  points: z.array(PricePointSchema),
});

export type Period = z.infer<typeof PeriodSchema>;
export type PricePoint = z.infer<typeof PricePointSchema>;
export type HistoryResponse = z.infer<typeof HistoryResponseSchema>;
