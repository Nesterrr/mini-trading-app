import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Provider as StoreProvider } from 'react-redux';
import { createQueryClient } from './api/query-client.ts';
import { PriceFeedContext } from './prices/price-feed-context.ts';
import { createClientState } from './store.ts';
import { StockList } from './stocks/StockList.tsx';

export function App() {
  // One of each per app, so each test starts with an empty cache, store and feed.
  const [queryClient] = useState(createQueryClient);
  const [{ store, priceFeed }] = useState(createClientState);

  return (
    <QueryClientProvider client={queryClient}>
      <StoreProvider store={store}>
        <PriceFeedContext value={priceFeed}>
          <div className="min-h-dvh bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
            <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <h1 className="text-xl font-semibold">Mini Trading App</h1>
              <span className="rounded-full border border-amber-600 px-2 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-400 dark:text-amber-300">
                Simulated data
              </span>
            </header>
            <main className="mx-auto max-w-md p-4">
              <StockList />
            </main>
          </div>
        </PriceFeedContext>
      </StoreProvider>
    </QueryClientProvider>
  );
}
