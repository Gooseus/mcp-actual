// ----------------------------
// REST SYNC ROUTE TESTS
// ----------------------------

import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@actual-app/api', () => ({
  default: {
    sync: vi.fn(),
  },
}));

vi.mock('../../actual-api.js', () => ({
  initActualApi: vi.fn().mockResolvedValue(undefined),
}));

import api from '@actual-app/api';
import { jsonErrorHandler } from '../errors.js';
import { syncRouter } from './sync.js';

function makeApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/sync', syncRouter);
  app.use(jsonErrorHandler);
  return app;
}

describe('REST /api/v1/sync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST / triggers api.sync() and returns confirmation', async () => {
    vi.mocked(api.sync).mockResolvedValue(undefined);

    const res = await request(makeApp()).post('/api/v1/sync');

    expect(res.status).toBe(200);
    expect(api.sync).toHaveBeenCalledTimes(1);
    expect(res.body.data.synced).toBe(true);
    expect(typeof res.body.data.at).toBe('string');
  });

  it('forwards sync failures as 500', async () => {
    vi.mocked(api.sync).mockRejectedValue(new Error('sync broke'));

    const res = await request(makeApp()).post('/api/v1/sync');

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('sync broke');
  });
});
