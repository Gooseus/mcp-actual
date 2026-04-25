// ----------------------------
// BUDGET ROUTES
// ----------------------------

import api from '@actual-app/api';
import { Router } from 'express';
import { initActualApi } from '../../actual-api.js';
import { asyncHandler } from '../errors.js';
import { runQueued } from '../queue.js';

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

export const budgetRouter = Router();

budgetRouter.get(
  '/:month',
  asyncHandler(async (req, res) => {
    const { month } = req.params;
    if (!MONTH_PATTERN.test(month)) {
      res.status(400).json({ error: "'month' must be in YYYY-MM format" });
      return;
    }
    const data = await runQueued(async () => {
      await initActualApi();
      return api.getBudgetMonth(month);
    });
    res.json({ data });
  })
);
