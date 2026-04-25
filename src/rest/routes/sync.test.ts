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

vi.mock('../grist-bump.js', () => ({
  bumpGristRefreshToken: vi.fn(),
}));

import api from '@actual-app/api';
import { jsonErrorHandler } from '../errors.js';
import { bumpGristRefreshToken } from '../grist-bump.js';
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

  it('POST / triggers api.sync(), bumps Grist, and returns confirmation', async () => {
    vi.mocked(api.sync).mockResolvedValue(undefined);
    vi.mocked(bumpGristRefreshToken).mockResolvedValue({ attempted: true, ok: true });

    const res = await request(makeApp()).post('/api/v1/sync');

    expect(res.status).toBe(200);
    expect(api.sync).toHaveBeenCalledTimes(1);
    expect(bumpGristRefreshToken).toHaveBeenCalledTimes(1);
    expect(res.body.data.synced).toBe(true);
    expect(typeof res.body.data.at).toBe('string');
    expect(res.body.data.grist).toEqual({ attempted: true, ok: true });
  });

  it('still returns 200 if the Grist bump fails (non-fatal)', async () => {
    vi.mocked(api.sync).mockResolvedValue(undefined);
    vi.mocked(bumpGristRefreshToken).mockResolvedValue({
      attempted: true,
      ok: false,
      error: 'grist down',
    });

    const res = await request(makeApp()).post('/api/v1/sync');

    expect(res.status).toBe(200);
    expect(res.body.data.synced).toBe(true);
    expect(res.body.data.grist.ok).toBe(false);
    expect(res.body.data.grist.error).toBe('grist down');
  });

  it('forwards sync failures as 500 (and skips the Grist bump)', async () => {
    vi.mocked(api.sync).mockRejectedValue(new Error('sync broke'));

    const res = await request(makeApp()).post('/api/v1/sync');

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('sync broke');
    expect(bumpGristRefreshToken).not.toHaveBeenCalled();
  });
});
