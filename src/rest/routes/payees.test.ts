// ----------------------------
// REST PAYEES ROUTE TESTS
// ----------------------------

import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../actual-api.js', () => ({
  getPayees: vi.fn(),
}));

import { getPayees } from '../../actual-api.js';
import { jsonErrorHandler } from '../errors.js';
import { payeesRouter } from './payees.js';

function makeApp(): express.Express {
  const app = express();
  app.use('/api/v1/payees', payeesRouter);
  app.use(jsonErrorHandler);
  return app;
}

describe('REST /api/v1/payees', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET / returns payees', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.mocked(getPayees).mockResolvedValue([{ id: 'p1', name: 'Landlord' }] as any);

    const res = await request(makeApp()).get('/api/v1/payees');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ id: 'p1', name: 'Landlord' });
  });
});
