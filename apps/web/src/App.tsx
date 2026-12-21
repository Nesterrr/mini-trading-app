import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { useState } from 'react';
import { Provider as StoreProvider } from 'react-redux';
import { createQueryClient } from './api/query-client.ts';
import { PriceFeedContext } from './prices/price-feed-context.ts';
import { createClientState } from './store.ts';
import { createAppRouter } from './routing/router.tsx';

export function App() {
  // One of each per app, so each test starts with an empty cache, store, feed and router.
  const [queryClient] = useState(createQueryClient);
  const [{ store, priceFeed }] = useState(createClientState);
  const [router] = useState(createAppRouter);

  return (
    <QueryClientProvider client={queryClient}>
      <StoreProvider store={store}>
        <PriceFeedContext value={priceFeed}>
          <div className="flex min-h-dvh flex-col bg-white lg:h-dvh text-slate-900 dark:bg-slate-950 dark:text-slate-100">
            <header className="border-b border-slate-200 dark:border-slate-800">
              {/* The same width as the page's main column, so the title lines up with the content. */}
              <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3 lg:max-w-6xl">
                <h1 className="text-xl font-semibold">Mini Trading App</h1>
                <span className="rounded-full border border-amber-600 px-2 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-400 dark:text-amber-300">
                  Simulated data
                </span>
              </div>
            </header>
            <RouterProvider router={router} />
          </div>
        </PriceFeedContext>
      </StoreProvider>
    </QueryClientProvider>
  );
}
