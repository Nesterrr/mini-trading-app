import { ErrorResponseSchema } from '@mini-trading/contracts';
import { expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { createSimulator } from './simulator/simulator.ts';
import { defaultPrices } from './test-support.ts';

it('answers an unknown route with a NOT_FOUND error', async () => {
  await using app = buildApp({ provider: createSimulator({ ...defaultPrices, stockCount: 50 }) });

  const response = await app.inject('/api/nothing-here');

  expect(response.statusCode).toBe(404);
  expect(ErrorResponseSchema.parse(response.json())).toEqual({
    error: { code: 'NOT_FOUND', message: 'Not found: GET /api/nothing-here' },
  });
});
