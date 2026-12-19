import { buildApp } from './app.ts';
import { readSettings, type Settings } from './settings.ts';
import { createSimulator } from './simulator/simulator.ts';

let settings: Settings;
try {
  settings = readSettings(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const { port, batchIntervalMs, ...simulatorSettings } = settings;
const app = buildApp({
  provider: createSimulator(simulatorSettings),
  batchIntervalMs,
  logger: true,
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

await app.listen({ host: '127.0.0.1', port });
