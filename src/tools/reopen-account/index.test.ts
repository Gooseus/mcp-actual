// ----------------------------
// REOPEN ACCOUNT TOOL TESTS
// ----------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler, schema } from './index.js';
import * as actualApi from '../../actual-api.js';
import { textContent } from '../../utils/response.js';

vi.mock('../../actual-api.js', () => ({
  reopenAccount: vi.fn(),
}));

describe('reopen-account tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schema', () => {
    it('has correct tool name and description', () => {
      expect(schema.name).toBe('reopen-account');
      expect(schema.description).toContain('Reopen');
    });

    it('requires id', () => {
      expect(schema.inputSchema.required).toEqual(['id']);
    });
  });

  describe('handler — success cases', () => {
    it('reopens an account', async () => {
      vi.mocked(actualApi.reopenAccount).mockResolvedValue(undefined);

      const result = await handler({ id: 'acct-1' });

      expect(actualApi.reopenAccount).toHaveBeenCalledWith('acct-1');
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('acct-1');
    });
  });

  describe('handler — validation errors', () => {
    it('rejects missing id', async () => {
      const result = await handler({});

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('id is required');
      expect(actualApi.reopenAccount).not.toHaveBeenCalled();
    });

    it('rejects non-string id', async () => {
      const result = await handler({ id: 123 });

      expect(result.isError).toBe(true);
      expect(actualApi.reopenAccount).not.toHaveBeenCalled();
    });
  });

  describe('handler — API errors', () => {
    it('returns an error response when the API throws', async () => {
      vi.mocked(actualApi.reopenAccount).mockRejectedValue(new Error('account not closed'));

      const result = await handler({ id: 'acct-1' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('account not closed');
    });
  });
});
