import {
  createBrowserHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from '@tanstack/react-router';
import { PeriodSchema } from '@mini-trading/contracts';
import { z } from 'zod';
import { HomePage } from '../HomePage.tsx';

/**
 * The page address. It stays in `apps/web` rather than `contracts`: the URL never crosses
 * the network to our server.
 */
const SearchSchema = z.object({
  symbol: z.string().optional(),
  // A wrong period in a shared or edited link means 1D, rather than a broken page.
  period: PeriodSchema.optional().catch(undefined),
});

const rootRoute = createRootRoute({ component: Outlet });

export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: SearchSchema,
  component: HomePage,
});

const routeTree = rootRoute.addChildren([homeRoute]);

// Plain query strings, not the router's default JSON values, so `?symbol=123` stays the
// string "123" and links read `?symbol=AAPL`, not `?symbol=%22AAPL%22`.
function parseSearch(search: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(search));
}

function stringifySearch(search: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (typeof value === 'string') params.set(key, value);
  }
  const query = params.toString();
  return query === '' ? '' : `?${query}`;
}

/** A router on the browser's history. One per app, so tests do not share one. */
export function createAppRouter() {
  return createRouter({
    routeTree,
    history: createBrowserHistory(),
    parseSearch,
    stringifySearch,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
