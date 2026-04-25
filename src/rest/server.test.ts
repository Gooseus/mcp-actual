// ----------------------------
// REST SERVER INTEGRATION TESTS
// ----------------------------

import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@actual-app/api', () => ({
  default: {
    getAccountBalance: vi.fn(),
    getBudgetMonth: vi.fn(),
    sync: vi.fn(),
  },
}));

vi.mock('../actual-api.js', () => ({
  initActualApi: vi.fn().mockResolvedValue(undefined),
  shutdownActualApi: vi.fn().mockResolvedValue(undefined),
  getCategoryGroups: vi.fn(),
  getPayees: vi.fn(),
  getTransactions: vi.fn(),
}));

vi.mock('../core/data/fetch-accounts.js', () => ({
  fetchAllAccounts: vi.fn(),
}));

import { fetchAllAccounts } from '../core/data/fetch-accounts.js';
import { buildRestApp } from './server.js';

describe('buildRestApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it('exposes /api/v1/healthz without auth even when REST_API_KEY is set', async () => {
    vi.stubEnv('REST_API_KEY', 'topsecret');
    const app = buildRestApp({ state: { initialized: true } });

    const res = await request(app).get('/api/v1/healthz');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', initialized: true });
  });

  it('reports initializing state in health when not yet initialized', async () => {
    const app = buildRestApp({ state: { initialized: false } });

    const res = await request(app).get('/api/v1/healthz');

    expect(res.body.status).toBe('initializing');
    expect(res.body.initialized).toBe(false);
  });

  it('protects /api/v1/accounts with auth when REST_API_KEY is set', async () => {
    vi.stubEnv('REST_API_KEY', 'topsecret');
    const app = buildRestApp({ state: { initialized: true } });

    const noAuth = await request(app).get('/api/v1/accounts');
    expect(noAuth.status).toBe(401);

    vi.mocked(fetchAllAccounts).mockResolvedValue([]);
    const withAuth = await request(app).get('/api/v1/accounts').set('Authorization', 'Bearer topsecret');
    expect(withAuth.status).toBe(200);
    expect(withAuth.body).toEqual({ data: [] });
  });

  it('serves /api/v1/accounts without auth when REST_API_KEY is unset', async () => {
    vi.mocked(fetchAllAccounts).mockResolvedValue([]);
    const app = buildRestApp({ state: { initialized: true } });

    const res = await request(app).get('/api/v1/accounts');
    expect(res.status).toBe(200);
  });
});
