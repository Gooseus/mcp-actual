// ----------------------------
// REST ACCOUNTS ROUTE TESTS
// ----------------------------

import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@actual-app/api', () => ({
  default: {
    getAccountBalance: vi.fn(),
  },
}));

vi.mock('../../actual-api.js', () => ({
  getTransactions: vi.fn(),
}));

vi.mock('../../core/data/fetch-accounts.js', () => ({
  fetchAllAccounts: vi.fn(),
}));

import api from '@actual-app/api';
import { getTransactions } from '../../actual-api.js';
import { fetchAllAccounts } from '../../core/data/fetch-accounts.js';
import { jsonErrorHandler } from '../errors.js';
import { accountsRouter } from './accounts.js';

function makeApp(): express.Express {
  const app = express();
  app.use('/api/v1/accounts', accountsRouter);
  app.use(jsonErrorHandler);
  return app;
}

describe('REST /api/v1/accounts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /', () => {
    it('returns enriched accounts with balances', async () => {
      vi.mocked(fetchAllAccounts).mockResolvedValue([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        { id: 'a1', name: 'Checking', type: 'checking', closed: false, offbudget: false } as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        { id: 'a2', name: 'Loan', type: 'other', closed: false, offbudget: true } as any,
      ]);
      vi.mocked(api.getAccountBalance).mockResolvedValueOnce(100000).mockResolvedValueOnce(-150000);

      const res = await request(makeApp()).get('/api/v1/accounts');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data[0]).toMatchObject({ id: 'a1', name: 'Checking', balance: 100000, offBudget: false });
      expect(res.body.data[1]).toMatchObject({ id: 'a2', name: 'Loan', balance: -150000, offBudget: true });
    });
  });

  describe('GET /:id', () => {
    it('returns the single account when found', async () => {
      vi.mocked(fetchAllAccounts).mockResolvedValue([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        { id: 'a1', name: 'Checking', type: 'checking', closed: false, offbudget: false } as any,
      ]);
      vi.mocked(api.getAccountBalance).mockResolvedValue(50000);

      const res = await request(makeApp()).get('/api/v1/accounts/a1');

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ id: 'a1', name: 'Checking', balance: 50000 });
    });

    it('returns 404 when account not found', async () => {
      vi.mocked(fetchAllAccounts).mockResolvedValue([]);

      const res = await request(makeApp()).get('/api/v1/accounts/missing');

      expect(res.status).toBe(404);
      expect(res.body.error).toContain('missing');
    });
  });

  describe('GET /:id/transactions', () => {
    it('rejects missing date params', async () => {
      const res = await request(makeApp()).get('/api/v1/accounts/a1/transactions');

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('start');
      expect(getTransactions).not.toHaveBeenCalled();
    });

    it('rejects malformed dates', async () => {
      const res = await request(makeApp()).get('/api/v1/accounts/a1/transactions?start=2026/01/01&end=2026-04-30');

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('YYYY-MM-DD');
    });

    it('returns transactions for valid date range', async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.mocked(getTransactions).mockResolvedValue([{ id: 't1', amount: -2000 }] as any);

      const res = await request(makeApp()).get('/api/v1/accounts/a1/transactions?start=2026-04-01&end=2026-04-30');

      expect(res.status).toBe(200);
      expect(getTransactions).toHaveBeenCalledWith('a1', '2026-04-01', '2026-04-30');
      expect(res.body.data).toHaveLength(1);
    });

    it('forwards data-layer errors as 500 JSON', async () => {
      vi.mocked(getTransactions).mockRejectedValue(new Error('boom'));

      const res = await request(makeApp()).get('/api/v1/accounts/a1/transactions?start=2026-04-01&end=2026-04-30');

      expect(res.status).toBe(500);
      expect(res.body.error).toBe('boom');
    });
  });
});
