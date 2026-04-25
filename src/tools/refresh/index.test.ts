// ----------------------------
// REFRESH TOOL TESTS
// ----------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handler, schema } from './index.js';

describe('refresh tool', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe('schema', () => {
    it('has correct name and describes its behavior', () => {
      expect(schema.name).toBe('refresh');
      expect(schema.description).toContain('actual-rest');
      expect(schema.description).toContain('Grist');
    });

    it('accepts no required arguments', () => {
      expect(schema.inputSchema.type).toBe('object');
    });
  });

  describe('handler', () => {
    it('POSTs to default REST URL and reports synced + grist bumped', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            data: { synced: true, at: '2026-04-25T18:00:00Z', grist: { attempted: true, ok: true } },
          }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const result = await handler({});

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [calledUrl, opts] = fetchMock.mock.calls[0];
      expect(calledUrl).toBe('http://localhost:3001/api/v1/sync');
      expect(opts.method).toBe('POST');
      expect(opts.headers).not.toHaveProperty('Authorization');

      const text = (result.content[0] as { text: string }).text;
      expect(text).toContain('Synced Actual REST cache');
      expect(text).toContain('Grist refresh-token bumped');
    });

    it('honors ACTUAL_REST_URL and includes bearer auth when REST_API_KEY is set', async () => {
      vi.stubEnv('ACTUAL_REST_URL', 'http://actual-rest:3001/');
      vi.stubEnv('REST_API_KEY', 'shh');
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ data: { synced: true, grist: { attempted: false, ok: false } } }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const result = await handler({});

      const [calledUrl, opts] = fetchMock.mock.calls[0];
      expect(calledUrl).toBe('http://actual-rest:3001/api/v1/sync');
      expect(opts.headers.Authorization).toBe('Bearer shh');
      const text = (result.content[0] as { text: string }).text;
      expect(text).toContain('Grist bump skipped');
    });

    it('reports a partial failure when Grist bump fails', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            data: {
              synced: true,
              grist: { attempted: true, ok: false, error: 'lookup 401: unauthorized' },
            },
          }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const result = await handler({});

      const text = (result.content[0] as { text: string }).text;
      expect(text).toContain('Grist bump FAILED');
      expect(text).toContain('lookup 401');
    });

    it('returns an error result when REST is unreachable', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: () => Promise.resolve({ error: 'service unavailable' }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const result = await handler({});

      const text = (result.content[0] as { text: string }).text;
      expect(text).toContain('actual-rest /sync failed');
      expect(text).toContain('service unavailable');
    });

    it('returns an error result when fetch itself rejects', async () => {
      const fetchMock = vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED'));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handler({});

      const text = (result.content[0] as { text: string }).text;
      expect(text).toContain('connect ECONNREFUSED');
    });
  });
});
