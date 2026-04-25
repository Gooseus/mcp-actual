// ----------------------------
// ACCOUNTS ROUTES
// ----------------------------

import api from '@actual-app/api';
import { Router } from 'express';
import { fetchAllAccounts } from '../../core/data/fetch-accounts.js';
import { getTransactions } from '../../actual-api.js';
import { asyncHandler } from '../errors.js';
import { runQueued } from '../queue.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const accountsRouter = Router();

interface EnrichedAccount {
  id: string;
  name: string;
  type: string;
  closed: boolean;
  offBudget: boolean;
  balance: number;
}

async function enrichAccounts(): Promise<EnrichedAccount[]> {
  const accounts = await fetchAllAccounts();
  return Promise.all(
    accounts.map(async (a) => ({
      id: a.id,
      name: a.name,
      type: a.type ?? 'Account',
      closed: !!a.closed,
      offBudget: !!a.offbudget,
      balance: await api.getAccountBalance(a.id),
    }))
  );
}

accountsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const data = await runQueued(() => enrichAccounts());
    res.json({ data });
  })
);

accountsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await runQueued(async () => {
      const all = await enrichAccounts();
      return all.find((a) => a.id === req.params.id);
    });
    if (!data) {
      res.status(404).json({ error: `Account ${req.params.id} not found` });
      return;
    }
    res.json({ data });
  })
);

accountsRouter.get(
  '/:id/transactions',
  asyncHandler(async (req, res) => {
    const start = String(req.query.start ?? '');
    const end = String(req.query.end ?? '');
    if (!start || !end) {
      res.status(400).json({ error: "'start' and 'end' query params required (YYYY-MM-DD)" });
      return;
    }
    if (!DATE_PATTERN.test(start) || !DATE_PATTERN.test(end)) {
      res.status(400).json({ error: "'start' and 'end' must be in YYYY-MM-DD format" });
      return;
    }
    const txns = await runQueued(() => getTransactions(req.params.id, start, end));
    res.json({ data: txns });
  })
);
