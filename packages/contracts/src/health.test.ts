import { describe, expect, it } from 'vitest';
import { HealthSchema } from './health.ts';

describe('HealthSchema', () => {
  it('rejects an unknown status', () => {
    expect(HealthSchema.safeParse({ status: 'down' }).success).toBe(false);
  });
});
