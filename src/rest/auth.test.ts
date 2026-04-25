// ----------------------------
// REST AUTH MIDDLEWARE TESTS
// ----------------------------

import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { restBearerAuth } from './auth.js';

function makeApp(): express.Express {
  const app = express();
  app.use(restBearerAuth);
  app.get('/ok', (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe('restBearerAuth', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('passes through when REST_API_KEY is unset', async () => {
    const app = makeApp();
    const res = await request(app).get('/ok');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('rejects request without Authorization header when key is set', async () => {
    vi.stubEnv('REST_API_KEY', 'sekret');
    const app = makeApp();
    const res = await request(app).get('/ok');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Bearer token required' });
  });

  it('rejects request with non-Bearer Authorization header', async () => {
    vi.stubEnv('REST_API_KEY', 'sekret');
    const app = makeApp();
    const res = await request(app)
      .get('/ok')
      .set('Authorization', 'Basic ' + Buffer.from('user:pass').toString('base64'));
    expect(res.status).toBe(401);
  });

  it('rejects request with wrong token', async () => {
    vi.stubEnv('REST_API_KEY', 'sekret');
    const app = makeApp();
    const res = await request(app).get('/ok').set('Authorization', 'Bearer wrong');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid token' });
  });

  it('rejects request with shorter token to avoid timingSafeEqual length mismatch', async () => {
    vi.stubEnv('REST_API_KEY', 'sekret');
    const app = makeApp();
    const res = await request(app).get('/ok').set('Authorization', 'Bearer s');
    expect(res.status).toBe(401);
  });

  it('accepts request with correct token', async () => {
    vi.stubEnv('REST_API_KEY', 'sekret');
    const app = makeApp();
    const res = await request(app).get('/ok').set('Authorization', 'Bearer sekret');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
