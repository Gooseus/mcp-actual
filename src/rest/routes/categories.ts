// ----------------------------
// CATEGORIES ROUTES
// ----------------------------

import { Router } from 'express';
import { getCategoryGroups } from '../../actual-api.js';
import { asyncHandler } from '../errors.js';
import { runQueued } from '../queue.js';

export const categoriesRouter = Router();

categoriesRouter.get(
  '/grouped',
  asyncHandler(async (_req, res) => {
    const groups = await runQueued(() => getCategoryGroups());
    res.json({ data: groups });
  })
);
