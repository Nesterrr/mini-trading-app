import { z } from 'zod';
import { ApiErrorSchema } from './error.ts';
import { MarketStatusSchema, QuoteSchema } from './quote.ts';
import { SymbolSchema } from './stock.ts';

/** The most symbols one subscribe or unsubscribe message may carry. */
export const maxSymbolsPerMessage = 200;

const SymbolsSchema = z.array(SymbolSchema).min(1).max(maxSymbolsPerMessage);

/** Messages the client sends over `WS /ws`. */
export const ClientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('subscribe'), symbols: SymbolsSchema }),
  z.object({ type: z.literal('unsubscribe'), symbols: SymbolsSchema }),
]);

/** Messages the server sends over `WS /ws`. */
export const ServerMessageSchema = z.discriminatedUnion('type', [
  /** The current quote of each known symbol just subscribed to. */
  z.object({
    type: z.literal('snapshot'),
    quotes: z.array(QuoteSchema),
    marketStatus: MarketStatusSchema,
  }),
  /** The latest quote of each subscribed stock whose price changed since the last one sent. */
  z.object({ type: z.literal('update'), quotes: z.array(QuoteSchema).min(1) }),
  z.object({ type: z.literal('error'), error: ApiErrorSchema }),
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;
export type ServerMessage = z.infer<typeof ServerMessageSchema>;
