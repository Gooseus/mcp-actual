// ----------------------------
// PAYEES ROUTES
// ----------------------------

import { Router } from 'express';
import { getPayees } from '../../actual-api.js';
import { asyncHandler } from '../errors.js';
import { runQueued } from '../queue.js';

export const payeesRouter = Router();

payeesRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const payees = await runQueued(() => getPayees());
    res.json({ data: payees });
  })
);
