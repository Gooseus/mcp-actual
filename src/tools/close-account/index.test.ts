// ----------------------------
// CLOSE ACCOUNT TOOL TESTS
// ----------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler, schema } from './index.js';
import * as actualApi from '../../actual-api.js';
import { textContent } from '../../utils/response.js';

vi.mock('../../actual-api.js', () => ({
  closeAccount: vi.fn(),
}));

describe('close-account tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schema', () => {
    it('has correct tool name and description', () => {
      expect(schema.name).toBe('close-account');
      expect(schema.description).toContain('Close an account');
      expect(schema.description).toContain('Non-destructive');
    });

    it('requires only id', () => {
      expect(schema.inputSchema.required).toEqual(['id']);
    });

    it('declares all expected properties', () => {
      const properties = schema.inputSchema.properties;
      expect(properties).toHaveProperty('id');
      expect(properties).toHaveProperty('transferAccountId');
      expect(properties).toHaveProperty('transferCategoryId');
    });
  });

  describe('handler — success cases', () => {
    it('closes an account with no transfer', async () => {
      vi.mocked(actualApi.closeAccount).mockResolvedValue(undefined);

      const result = await handler({ id: 'acct-1' });

      expect(actualApi.closeAccount).toHaveBeenCalledWith('acct-1', undefined, undefined);
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('acct-1');
    });

    it('passes transferAccountId through when provided', async () => {
      vi.mocked(actualApi.closeAccount).mockResolvedValue(undefined);

      await handler({ id: 'acct-1', transferAccountId: 'acct-2' });

      expect(actualApi.closeAccount).toHaveBeenCalledWith('acct-1', 'acct-2', undefined);
    });

    it('passes both transfer IDs through when provided', async () => {
      vi.mocked(actualApi.closeAccount).mockResolvedValue(undefined);

      await handler({
        id: 'acct-1',
        transferAccountId: 'acct-2',
        transferCategoryId: 'cat-1',
      });

      expect(actualApi.closeAccount).toHaveBeenCalledWith('acct-1', 'acct-2', 'cat-1');
    });
  });

  describe('handler — validation errors', () => {
    it('rejects missing id', async () => {
      const result = await handler({});

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('id is required');
      expect(actualApi.closeAccount).not.toHaveBeenCalled();
    });

    it('rejects non-string transferAccountId', async () => {
      const result = await handler({ id: 'acct-1', transferAccountId: 123 });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('transferAccountId must be a string');
      expect(actualApi.closeAccount).not.toHaveBeenCalled();
    });
  });

  describe('handler — API errors', () => {
    it('returns an error response when the API throws (e.g. unhandled residual balance)', async () => {
      vi.mocked(actualApi.closeAccount).mockRejectedValue(
        new Error('account has a non-zero balance; specify transferAccountId')
      );

      const result = await handler({ id: 'acct-1' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('non-zero balance');
    });
  });
});
