import { defineConfig, devices } from '@playwright/test';

// Ports of their own, so the tests can run next to `pnpm dev` (3001 and 5173).
const serverPort = 3101;
const webPort = 4173;

export default defineConfig({
  testDir: 'e2e',
  // No retries: a flaky browser test is fixed, not hidden. The trace shows why it failed.
  retries: 0,
  forbidOnly: !!process.env['CI'],
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${webPort}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Tests run against what ships: the server as `pnpm start` runs it, and the built web app.
  // Fixed settings keep the prices repeatable and moving several times a second.
  webServer: [
    {
      command: 'pnpm --filter @mini-trading/server start',
      url: `http://127.0.0.1:${serverPort}/api/stocks`,
      env: { PORT: String(serverPort), SEED: '1', TICK_RATE: '5', BATCH_INTERVAL_MS: '250' },
      reuseExistingServer: false,
    },
    {
      // Building first means a stale `apps/web/dist` is never tested.
      command: `pnpm --filter @mini-trading/web build && pnpm --filter @mini-trading/web preview --host 127.0.0.1 --port ${webPort} --strictPort`,
      url: `http://127.0.0.1:${webPort}`,
      env: { SERVER_PORT: String(serverPort) },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
