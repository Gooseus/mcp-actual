// ----------------------------
// UPDATE ACCOUNT TOOL TESTS
// ----------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler, schema } from './index.js';
import * as actualApi from '../../actual-api.js';
import { textContent } from '../../utils/response.js';

vi.mock('../../actual-api.js', () => ({
  updateAccount: vi.fn(),
}));

describe('update-account tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schema', () => {
    it('has correct tool name and description', () => {
      expect(schema.name).toBe('update-account');
      expect(schema.description).toContain('Update an existing account');
    });

    it('requires only id', () => {
      expect(schema.inputSchema.required).toEqual(['id']);
    });

    it('declares all expected properties', () => {
      const properties = schema.inputSchema.properties;
      expect(properties).toHaveProperty('id');
      expect(properties).toHaveProperty('name');
      expect(properties).toHaveProperty('offBudget');
    });
  });

  describe('handler — success cases', () => {
    it('renames an account', async () => {
      vi.mocked(actualApi.updateAccount).mockResolvedValue(undefined);

      const result = await handler({ id: 'acct-1', name: 'Cash — Wallet' });

      expect(actualApi.updateAccount).toHaveBeenCalledWith('acct-1', { name: 'Cash — Wallet' });
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('acct-1');
    });

    it('toggles offBudget and maps to offbudget in payload', async () => {
      vi.mocked(actualApi.updateAccount).mockResolvedValue(undefined);

      await handler({ id: 'acct-2', offBudget: true });

      expect(actualApi.updateAccount).toHaveBeenCalledWith('acct-2', { offbudget: true });
    });

    it('updates both name and offBudget in one call', async () => {
      vi.mocked(actualApi.updateAccount).mockResolvedValue(undefined);

      await handler({ id: 'acct-3', name: 'Vacation Fund', offBudget: false });

      expect(actualApi.updateAccount).toHaveBeenCalledWith('acct-3', {
        name: 'Vacation Fund',
        offbudget: false,
      });
    });
  });

  describe('handler — validation errors', () => {
    it('rejects missing id', async () => {
      const result = await handler({ name: 'X' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('id is required');
      expect(actualApi.updateAccount).not.toHaveBeenCalled();
    });

    it('rejects when neither name nor offBudget is provided', async () => {
      const result = await handler({ id: 'acct-1' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('at least one');
      expect(actualApi.updateAccount).not.toHaveBeenCalled();
    });

    it('rejects non-boolean offBudget', async () => {
      const result = await handler({ id: 'acct-1', offBudget: 'yes' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('offBudget must be a boolean');
      expect(actualApi.updateAccount).not.toHaveBeenCalled();
    });
  });

  describe('handler — API errors', () => {
    it('returns an error response when the API throws', async () => {
      vi.mocked(actualApi.updateAccount).mockRejectedValue(new Error('account not found'));

      const result = await handler({ id: 'acct-missing', name: 'X' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('account not found');
    });
  });
});
