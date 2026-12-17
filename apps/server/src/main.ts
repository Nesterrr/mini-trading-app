import { buildApp } from './app.ts';

const app = buildApp({ logger: true });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

await app.listen({ host: '127.0.0.1', port: Number(process.env.PORT ?? 3001) });
