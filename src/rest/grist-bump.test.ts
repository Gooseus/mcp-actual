// ----------------------------
// GRIST REFRESH-TOKEN BUMP TESTS
// ----------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { bumpGristRefreshToken } from './grist-bump.js';

describe('bumpGristRefreshToken', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns attempted=false when env vars are missing', async () => {
    vi.stubEnv('GRIST_URL', '');
    vi.stubEnv('GRIST_DOC_ID', '');
    vi.stubEnv('GRIST_API_KEY', '');

    const result = await bumpGristRefreshToken();

    expect(result).toEqual({ attempted: false, ok: false });
  });

  it('looks up the row by key and PATCHes a new value', async () => {
    vi.stubEnv('GRIST_URL', 'http://grist:8484');
    vi.stubEnv('GRIST_DOC_ID', 'doc123');
    vi.stubEnv('GRIST_API_KEY', 'secret');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ records: [{ id: 7, fields: { value: '1' } }] }),
      })
      .mockResolvedValueOnce({ ok: true, text: () => Promise.resolve('{}') });
    vi.stubGlobal('fetch', fetchMock);

    const result = await bumpGristRefreshToken();

    expect(result).toEqual({ attempted: true, ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [lookupUrl, lookupOpts] = fetchMock.mock.calls[0];
    expect(lookupUrl).toContain('http://grist:8484/api/docs/doc123/tables/Settings/records');
    expect(lookupUrl).toContain('filter=');
    expect(lookupOpts.headers.Authorization).toBe('Bearer secret');

    const [patchUrl, patchOpts] = fetchMock.mock.calls[1];
    expect(patchUrl).toBe('http://grist:8484/api/docs/doc123/tables/Settings/records');
    expect(patchOpts.method).toBe('PATCH');
    const body = JSON.parse(patchOpts.body);
    expect(body.records[0].id).toBe(7);
    expect(typeof body.records[0].fields.value).toBe('string');
    expect(body.records[0].fields.value.length).toBeGreaterThan(0);
  });

  it('returns ok=false (non-throwing) when lookup fails', async () => {
    vi.stubEnv('GRIST_URL', 'http://grist:8484');
    vi.stubEnv('GRIST_DOC_ID', 'doc123');
    vi.stubEnv('GRIST_API_KEY', 'secret');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve('unauthorized'),
    });
    vi.stubGlobal('fetch', fetchMock);
    const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

    const result = await bumpGristRefreshToken();

    expect(result.attempted).toBe(true);
    expect(result.ok).toBe(false);
    expect(result.error).toContain('lookup 401');
    expect(stderr).toHaveBeenCalled();
    stderr.mockRestore();
  });

  it('returns ok=false when no matching row exists', async () => {
    vi.stubEnv('GRIST_URL', 'http://grist:8484');
    vi.stubEnv('GRIST_DOC_ID', 'doc123');
    vi.stubEnv('GRIST_API_KEY', 'secret');

    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ records: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

    const result = await bumpGristRefreshToken();

    expect(result.attempted).toBe(true);
    expect(result.ok).toBe(false);
    expect(result.error).toContain('no Grist row found');
    stderr.mockRestore();
  });

  it('honors custom GRIST_REFRESH_TABLE and GRIST_REFRESH_KEY', async () => {
    vi.stubEnv('GRIST_URL', 'http://grist:8484');
    vi.stubEnv('GRIST_DOC_ID', 'doc123');
    vi.stubEnv('GRIST_API_KEY', 'secret');
    vi.stubEnv('GRIST_REFRESH_TABLE', 'Config');
    vi.stubEnv('GRIST_REFRESH_KEY', 'grist_nonce');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ records: [{ id: 3 }] }),
      })
      .mockResolvedValueOnce({ ok: true, text: () => Promise.resolve('{}') });
    vi.stubGlobal('fetch', fetchMock);

    await bumpGristRefreshToken();

    const [lookupUrl] = fetchMock.mock.calls[0];
    expect(lookupUrl).toContain('/tables/Config/records');
    expect(decodeURIComponent(lookupUrl)).toContain('"key":["grist_nonce"]');
  });
});
