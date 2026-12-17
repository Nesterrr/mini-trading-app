import { HealthSchema } from '@mini-trading/contracts';
import { useEffect, useState } from 'react';

type ServerStatus = 'checking' | 'online' | 'unavailable';

// Placeholder page: proves that the web app, the server and the contracts work together.
export function App() {
  const [status, setStatus] = useState<ServerStatus>('checking');

  useEffect(() => {
    const controller = new AbortController();

    async function checkServer() {
      try {
        const response = await fetch('/api/health', { signal: controller.signal });
        HealthSchema.parse(await response.json());
        setStatus('online');
      } catch {
        if (!controller.signal.aborted) setStatus('unavailable');
      }
    }

    void checkServer();
    return () => controller.abort();
  }, []);

  return (
    <main className="min-h-dvh bg-white p-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <h1 className="text-2xl font-semibold">Mini Trading App</h1>
      <p className="mt-2">Server: {status}</p>
    </main>
  );
}
