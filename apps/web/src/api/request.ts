import type { z } from 'zod';

export const requestTimeoutMs = 10_000;

/** The server answered with an error status. */
export class HttpError extends Error {
  readonly status: number;

  constructor(path: string, status: number) {
    super(`GET ${path} failed with status ${status}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

/**
 * Loads JSON from the server and parses it with a contract schema. Gives up after
 * `requestTimeoutMs`, and stops when `signal` is aborted.
 */
export async function getJson<T>(
  path: string,
  schema: z.ZodType<T>,
  signal: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(
    () => controller.abort(new DOMException(`GET ${path} timed out`, 'TimeoutError')),
    requestTimeoutMs,
  );

  try {
    const response = await fetch(path, { signal: controller.signal });
    if (!response.ok) throw new HttpError(path, response.status);
    return schema.parse(await response.json());
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

/**
 * Network errors, timeouts, invalid bodies and 5xx responses are retried twice.
 * A 4xx response will not change on a retry.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof HttpError && error.status < 500) return false;
  return failureCount < 2;
}
