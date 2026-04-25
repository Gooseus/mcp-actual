// ----------------------------
// SYNC ROUTE
// ----------------------------
//
// Triggers @actual-app/api's sync to refresh the local budget cache against the
// remote Actual server. Useful when Grist/clients want to ensure they're seeing
// fresh data after a payment was logged elsewhere.

import api from '@actual-app/api';
import { Router } from 'express';
import { initActualApi } from '../../actual-api.js';
import { asyncHandler } from '../errors.js';
import { bumpGristRefreshToken } from '../grist-bump.js';
import { runQueued } from '../queue.js';

export const syncRouter = Router();

syncRouter.post(
  '/',
  asyncHandler(async (_req, res) => {
    await runQueued(async () => {
      await initActualApi();
      await api.sync();
    });
    const grist = await bumpGristRefreshToken();
    res.json({
      data: { synced: true, at: new Date().toISOString(), grist },
    });
  })
);
