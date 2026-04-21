// ----------------------------
// DELETE ACCOUNT TOOL TESTS
// ----------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler, schema } from './index.js';
import * as actualApi from '../../actual-api.js';
import { textContent } from '../../utils/response.js';

vi.mock('../../actual-api.js', () => ({
  deleteAccount: vi.fn(),
}));

describe('delete-account tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schema', () => {
    it('has correct tool name and description', () => {
      expect(schema.name).toBe('delete-account');
      expect(schema.description).toContain('DESTRUCTIVE');
      expect(schema.description).toContain('Prefer close-account');
    });

    it('requires id', () => {
      expect(schema.inputSchema.required).toEqual(['id']);
    });
  });

  describe('handler — success cases', () => {
    it('deletes an account', async () => {
      vi.mocked(actualApi.deleteAccount).mockResolvedValue(undefined);

      const result = await handler({ id: 'acct-1' });

      expect(actualApi.deleteAccount).toHaveBeenCalledWith('acct-1');
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('acct-1');
    });
  });

  describe('handler — validation errors', () => {
    it('rejects missing id', async () => {
      const result = await handler({});

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('id is required');
      expect(actualApi.deleteAccount).not.toHaveBeenCalled();
    });

    it('rejects non-string id', async () => {
      const result = await handler({ id: 123 });

      expect(result.isError).toBe(true);
      expect(actualApi.deleteAccount).not.toHaveBeenCalled();
    });
  });

  describe('handler — API errors', () => {
    it('returns an error response when the API throws', async () => {
      vi.mocked(actualApi.deleteAccount).mockRejectedValue(new Error('account has linked transactions'));

      const result = await handler({ id: 'acct-1' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('linked transactions');
    });
  });
});
