// ----------------------------
// HEALTH ROUTE
// ----------------------------
//
// Mounted BEFORE auth so docker-compose healthchecks don't need credentials.

import { Router } from 'express';

interface HealthState {
  initialized: boolean;
}

export function buildHealthRouter(state: HealthState): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      status: state.initialized ? 'ok' : 'initializing',
      initialized: state.initialized,
    });
  });

  return router;
}
