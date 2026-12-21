import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { resetCharts } from './test-chart.ts';
import { FakeSocket } from './test-socket.ts';

// jsdom has no canvas, so a stand-in replaces the chart library in every test.
vi.mock('lightweight-charts', () => import('./test-chart.ts'));

beforeEach(() => {
  FakeSocket.instances = [];
  vi.stubGlobal('WebSocket', FakeSocket);
  resetCharts();
  // jsdom has no media queries; the page is in the light scheme.
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  // jsdom keeps one page address for a whole test file.
  window.history.replaceState(null, '', '/');
});
