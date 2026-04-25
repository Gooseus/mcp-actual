// ----------------------------
// REST SERVER
// ----------------------------

import express, { Express } from 'express';
import http from 'node:http';
import { initActualApi, shutdownActualApi } from '../actual-api.js';
import { restBearerAuth } from './auth.js';
import { jsonErrorHandler } from './errors.js';
import { accountsRouter } from './routes/accounts.js';
import { budgetRouter } from './routes/budget.js';
import { categoriesRouter } from './routes/categories.js';
import { buildHealthRouter } from './routes/health.js';
import { payeesRouter } from './routes/payees.js';
import { syncRouter } from './routes/sync.js';

interface BuildRestAppOptions {
  /** Reference to liveness state (mutated by lifecycle). */
  state: { initialized: boolean };
}

/**
 * Construct the Express application that exposes Actual Budget data over HTTP/JSON.
 *
 * Mount order is significant:
 * 1. JSON body parsing
 * 2. /api/v1/healthz BEFORE auth (so docker healthchecks don't need credentials)
 * 3. Bearer auth on /api/v1/* for everything else
 * 4. Resource routes
 * 5. JSON error handler last
 */
export function buildRestApp({ state }: BuildRestAppOptions): Express {
  const app = express();
  app.use(express.json());

  app.use('/api/v1/healthz', buildHealthRouter(state));

  app.use('/api/v1', restBearerAuth);
  app.use('/api/v1/accounts', accountsRouter);
  app.use('/api/v1/categories', categoriesRouter);
  app.use('/api/v1/payees', payeesRouter);
  app.use('/api/v1/budget', budgetRouter);
  app.use('/api/v1/sync', syncRouter);

  app.use(jsonErrorHandler);

  return app;
}

interface RunRestModeOptions {
  port: number;
}

/**
 * Run the REST server. Initializes Actual once at startup, holds the connection alive
 * for the lifetime of the process, and shuts down cleanly on SIGINT/SIGTERM.
 *
 * Mutually exclusive with the MCP transports — when this is called, the MCP server
 * setup should be skipped entirely.
 */
export async function runRestMode({ port }: RunRestModeOptions): Promise<void> {
  const state = { initialized: false };

  try {
    await initActualApi();
    state.initialized = true;
  } catch (err) {
    process.stderr.write(`Failed to initialize Actual API: ${(err as Error).message}\n`);
    process.exit(1);
  }

  const app = buildRestApp({ state });
  const server: http.Server = app.listen(port, () => {
    process.stderr.write(`Actual Budget REST listening on port ${port}\n`);
  });

  const shutdown = (signal: string): void => {
    process.stderr.write(`${signal} received, shutting REST server\n`);
    state.initialized = false;
    server.close(() => {
      void shutdownActualApi().finally(() => process.exit(0));
    });
    // Hard-kill safety net
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
