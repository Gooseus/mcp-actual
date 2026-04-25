// ----------------------------
// REST BUDGET ROUTE TESTS
// ----------------------------

import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@actual-app/api', () => ({
  default: {
    getBudgetMonth: vi.fn(),
  },
}));

vi.mock('../../actual-api.js', () => ({
  initActualApi: vi.fn().mockResolvedValue(undefined),
}));

import api from '@actual-app/api';
import { jsonErrorHandler } from '../errors.js';
import { budgetRouter } from './budget.js';

function makeApp(): express.Express {
  const app = express();
  app.use('/api/v1/budget', budgetRouter);
  app.use(jsonErrorHandler);
  return app;
}

describe('REST /api/v1/budget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /:month returns the budget month', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.mocked(api.getBudgetMonth).mockResolvedValue({ month: '2026-05', totalBudgeted: 579000 } as any);

    const res = await request(makeApp()).get('/api/v1/budget/2026-05');

    expect(res.status).toBe(200);
    expect(api.getBudgetMonth).toHaveBeenCalledWith('2026-05');
    expect(res.body.data).toMatchObject({ month: '2026-05', totalBudgeted: 579000 });
  });

  it('rejects malformed month', async () => {
    const res = await request(makeApp()).get('/api/v1/budget/2026-5');

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('YYYY-MM');
    expect(api.getBudgetMonth).not.toHaveBeenCalled();
  });

  it('rejects month with date component', async () => {
    const res = await request(makeApp()).get('/api/v1/budget/2026-05-01');

    expect(res.status).toBe(400);
    expect(api.getBudgetMonth).not.toHaveBeenCalled();
  });
});
