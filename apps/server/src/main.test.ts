import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const main = fileURLToPath(new URL('./main.ts', import.meta.url));

it('refuses to start with an invalid setting', () => {
  const result = spawnSync(process.execPath, [main], {
    env: { ...process.env, STOCK_COUNT: 'lots' },
    encoding: 'utf8',
    timeout: 10_000,
  });

  expect(result.status).toBe(1);
  expect(result.stderr).toContain('STOCK_COUNT must be a whole number from 1 to 100, got "lots"');
});
