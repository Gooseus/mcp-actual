// ----------------------------
// REST CATEGORIES ROUTE TESTS
// ----------------------------

import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../actual-api.js', () => ({
  getCategoryGroups: vi.fn(),
}));

import { getCategoryGroups } from '../../actual-api.js';
import { jsonErrorHandler } from '../errors.js';
import { categoriesRouter } from './categories.js';

function makeApp(): express.Express {
  const app = express();
  app.use('/api/v1/categories', categoriesRouter);
  app.use(jsonErrorHandler);
  return app;
}

describe('REST /api/v1/categories', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /grouped returns category groups', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.mocked(getCategoryGroups).mockResolvedValue([{ id: 'g1', name: 'Bills', categories: [] }] as any);

    const res = await request(makeApp()).get('/api/v1/categories/grouped');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ id: 'g1', name: 'Bills' });
  });
});
