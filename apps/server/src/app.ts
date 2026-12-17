import type { Health } from '@mini-trading/contracts';
import Fastify, { type FastifyServerOptions } from 'fastify';

export function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options);

  app.get('/api/health', (): Health => ({ status: 'ok' }));

  return app;
}
