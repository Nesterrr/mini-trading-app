import { z } from 'zod';

/** An error, shared by REST and the socket. */
export const ApiErrorSchema = z.object({
  code: z.enum(['INVALID_REQUEST', 'UNKNOWN_SYMBOL', 'NOT_FOUND', 'INTERNAL']),
  message: z.string(),
});

/** The body of every failed REST response, including an unknown route. */
export const ErrorResponseSchema = z.object({
  error: ApiErrorSchema,
});

export type ApiError = z.infer<typeof ApiErrorSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
