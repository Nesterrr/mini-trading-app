import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Architecture rules from docs/decisions.md and the spec's "Modules" table.
// A module that owns a dependency is listed in `owners`. Until the module exists,
// the dependency is banned everywhere; add the module's path when its slice creates it.
const owners = {
  // `PriceChart`: the only component that knows about Lightweight Charts.
  lightweightCharts: ['apps/web/src/chart/PriceChart.tsx'],
  // `PriceFeed`: owns the client's socket.
  webSocket: ['apps/web/src/prices/price-feed.ts'],
  // Watchlist storage: validates what it reads and handles storage failures.
  localStorage: ['apps/web/src/watchlist/watchlist-storage.ts'],
};

const tests = ['**/*.test.{ts,tsx}', '**/test-setup.ts'];

const bans = {
  server: {
    regex: String.raw`^@mini-trading/server(/|$)|(^|/)server/src(/|$)`,
    message: 'apps/web must not import apps/server. Share code through @mini-trading/contracts.',
  },
  web: {
    regex: String.raw`^@mini-trading/web(/|$)|(^|/)web/src(/|$)`,
    message: 'apps/server must not import apps/web. Share code through @mini-trading/contracts.',
  },
  lightweightCharts: {
    group: ['lightweight-charts', 'lightweight-charts/*'],
    message: 'Only PriceChart may import lightweight-charts. See docs/decisions.md.',
  },
  simulator: {
    regex: String.raw`(^|/)simulator(/|\.ts$|$)`,
    message:
      'The server app must not know how prices are made. Only the entry point (main.ts) wires in the simulator.',
  },
  contractsOutside: {
    regex: String.raw`^(?!zod(/|$)|\.{1,2}/)|(^|/)(apps|server|web)/`,
    message: '@mini-trading/contracts may import only zod and its own files.',
  },
  contractsTests: {
    regex: String.raw`^(?!zod(/|$)|vitest(/|$)|\.{1,2}/)|(^|/)(apps|server|web)/`,
    message: 'Contracts tests may import only zod, vitest and the contracts files.',
  },
};

const restrictImports = (...patterns) => ({
  '@typescript-eslint/no-restricted-imports': ['error', { patterns }],
});

const restrictGlobal = (name, message) => ({
  'no-restricted-globals': ['error', { name, message }],
  'no-restricted-properties': [
    'error',
    { object: 'window', property: name, message },
    { object: 'globalThis', property: name, message },
  ],
});

const webSocketMessage = 'Only PriceFeed may use WebSocket. See docs/decisions.md.';
const localStorageMessage = 'Only the watchlist storage module may use localStorage.';

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/']),
  {
    // `eslint-disable` comments have no effect and fail the lint, so a rule cannot be
    // switched off in the code. A real exception goes in this file, where review sees it.
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' },
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true },
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },

  // Import boundaries. Each block sets the whole rule for its files, so later
  // blocks repeat the bans that still apply.
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: restrictImports(bans.server, bans.lightweightCharts),
  },
  ...(owners.lightweightCharts.length
    ? [{ files: owners.lightweightCharts, rules: restrictImports(bans.server) }]
    : []),
  {
    files: ['apps/server/**/*.ts'],
    rules: restrictImports(bans.web, bans.simulator),
  },
  {
    files: ['apps/server/src/main.ts', 'apps/server/src/simulator/**', 'apps/server/**/*.test.ts'],
    rules: restrictImports(bans.web),
  },
  {
    files: ['packages/contracts/**/*.ts'],
    rules: restrictImports(bans.contractsOutside),
  },
  {
    files: ['packages/contracts/**/*.test.ts'],
    rules: restrictImports(bans.contractsTests),
  },

  // Browser APIs with a single owner in the web app.
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    ignores: [...owners.webSocket, ...owners.localStorage, ...tests],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'WebSocket', message: webSocketMessage },
        { name: 'localStorage', message: localStorageMessage },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'window', property: 'WebSocket', message: webSocketMessage },
        { object: 'globalThis', property: 'WebSocket', message: webSocketMessage },
        { object: 'window', property: 'localStorage', message: localStorageMessage },
        { object: 'globalThis', property: 'localStorage', message: localStorageMessage },
      ],
    },
  },
  ...(owners.webSocket.length
    ? [{ files: owners.webSocket, rules: restrictGlobal('localStorage', localStorageMessage) }]
    : []),
  ...(owners.localStorage.length
    ? [{ files: owners.localStorage, rules: restrictGlobal('WebSocket', webSocketMessage) }]
    : []),

  // Test integrity: no focused, skipped or assertion-free tests.
  {
    files: tests,
    extends: [vitest.configs.recommended],
  },
  // The same for the browser tests, which use Playwright instead of Vitest.
  {
    files: ['e2e/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
  },
  prettier,
);
