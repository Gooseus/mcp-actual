// ----------------------------
// CREATE ACCOUNT TOOL TESTS
// ----------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler, schema } from './index.js';
import * as actualApi from '../../actual-api.js';
import { textContent } from '../../utils/response.js';

vi.mock('../../actual-api.js', () => ({
  createAccount: vi.fn(),
}));

describe('create-account tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schema', () => {
    it('has correct tool name and description', () => {
      expect(schema.name).toBe('create-account');
      expect(schema.description).toContain('Create a new account');
    });

    it('requires only name', () => {
      expect(schema.inputSchema.required).toEqual(['name']);
    });

    it('declares all expected properties', () => {
      const properties = schema.inputSchema.properties;
      expect(properties).toHaveProperty('name');
      expect(properties).toHaveProperty('offBudget');
      expect(properties).toHaveProperty('initialBalance');
    });
  });

  describe('handler — success cases', () => {
    it('creates an on-budget account with just a name', async () => {
      vi.mocked(actualApi.createAccount).mockResolvedValue('account-1');

      const result = await handler({ name: 'Checking' });

      expect(actualApi.createAccount).toHaveBeenCalledWith({ name: 'Checking' }, undefined);
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('account-1');
    });

    it('creates an off-budget account with an initial balance in cents', async () => {
      vi.mocked(actualApi.createAccount).mockResolvedValue('account-2');

      const result = await handler({
        name: 'Loan — Scott',
        offBudget: true,
        initialBalance: -150000,
      });

      expect(actualApi.createAccount).toHaveBeenCalledWith({ name: 'Loan — Scott', offbudget: true }, -150000);
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('account-2');
    });

    it('omits offbudget from the payload when offBudget is false', async () => {
      vi.mocked(actualApi.createAccount).mockResolvedValue('account-3');

      await handler({ name: 'Cash', offBudget: false, initialBalance: 10000 });

      expect(actualApi.createAccount).toHaveBeenCalledWith({ name: 'Cash' }, 10000);
    });
  });

  describe('handler — validation errors', () => {
    it('rejects missing name', async () => {
      const result = await handler({});

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('name is required');
      expect(actualApi.createAccount).not.toHaveBeenCalled();
    });

    it('rejects non-boolean offBudget', async () => {
      const result = await handler({ name: 'X', offBudget: 'yes' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('offBudget must be a boolean');
      expect(actualApi.createAccount).not.toHaveBeenCalled();
    });

    it('rejects non-integer initialBalance', async () => {
      const result = await handler({ name: 'X', initialBalance: 100.5 });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('initialBalance must be an integer');
      expect(actualApi.createAccount).not.toHaveBeenCalled();
    });
  });

  describe('handler — API errors', () => {
    it('returns an error response when the API throws', async () => {
      vi.mocked(actualApi.createAccount).mockRejectedValue(new Error('server unreachable'));

      const result = await handler({ name: 'Checking' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('server unreachable');
    });
  });
});
