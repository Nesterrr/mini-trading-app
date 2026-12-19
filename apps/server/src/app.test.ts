import { HealthSchema } from '@mini-trading/contracts';
import { expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { createSimulator } from './simulator/simulator.ts';
import { defaultPrices } from './test-support.ts';

it('reports its health', async () => {
  await using app = buildApp({ provider: createSimulator({ ...defaultPrices, stockCount: 50 }) });

  const response = await app.inject('/api/health');

  expect(response.statusCode).toBe(200);
  expect(HealthSchema.parse(response.json())).toEqual({ status: 'ok' });
});
