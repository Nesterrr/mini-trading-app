import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createQueryClient } from './api/query-client.ts';
import { StockList } from './stocks/StockList.tsx';

export function App() {
  // One client per app, so each test starts with an empty cache.
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-dvh bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <header className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h1 className="text-xl font-semibold">Mini Trading App</h1>
        </header>
        <main className="mx-auto max-w-md p-4">
          <StockList />
        </main>
      </div>
    </QueryClientProvider>
  );
}
