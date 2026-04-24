// ----------------------------
// SET BUDGET AMOUNT TOOL TESTS
// ----------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler, schema } from './index.js';
import * as actualApi from '../../actual-api.js';
import { textContent } from '../../utils/response.js';

vi.mock('../../actual-api.js', () => ({
  setBudgetAmount: vi.fn(),
}));

describe('set-budget-amount tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schema', () => {
    it('has correct tool name and description', () => {
      expect(schema.name).toBe('set-budget-amount');
      expect(schema.description).toContain('envelope');
    });

    it('requires month, categoryId, and amount', () => {
      expect(schema.inputSchema.required).toEqual(['month', 'categoryId', 'amount']);
    });
  });

  describe('handler — success cases', () => {
    it('sets a category allocation for a month', async () => {
      vi.mocked(actualApi.setBudgetAmount).mockResolvedValue(undefined);

      const result = await handler({ month: '2026-04', categoryId: 'cat-1', amount: 14000 });

      expect(actualApi.setBudgetAmount).toHaveBeenCalledWith('2026-04', 'cat-1', 14000);
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('2026-04');
      expect(textContent(result.content[0])).toContain('cat-1');
    });

    it('accepts 0 to clear an allocation', async () => {
      vi.mocked(actualApi.setBudgetAmount).mockResolvedValue(undefined);

      await handler({ month: '2026-05', categoryId: 'cat-2', amount: 0 });

      expect(actualApi.setBudgetAmount).toHaveBeenCalledWith('2026-05', 'cat-2', 0);
    });
  });

  describe('handler — validation errors', () => {
    it('rejects missing month', async () => {
      const result = await handler({ categoryId: 'cat-1', amount: 1000 });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('month is required');
      expect(actualApi.setBudgetAmount).not.toHaveBeenCalled();
    });

    it('rejects malformed month', async () => {
      const result = await handler({ month: 'April 2026', categoryId: 'cat-1', amount: 1000 });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('YYYY-MM');
      expect(actualApi.setBudgetAmount).not.toHaveBeenCalled();
    });

    it('rejects missing categoryId', async () => {
      const result = await handler({ month: '2026-04', amount: 1000 });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('categoryId is required');
      expect(actualApi.setBudgetAmount).not.toHaveBeenCalled();
    });

    it('rejects non-integer amount', async () => {
      const result = await handler({ month: '2026-04', categoryId: 'cat-1', amount: 140.5 });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('integer');
      expect(actualApi.setBudgetAmount).not.toHaveBeenCalled();
    });
  });

  describe('handler — API errors', () => {
    it('returns an error response when the API throws', async () => {
      vi.mocked(actualApi.setBudgetAmount).mockRejectedValue(new Error('category not found'));

      const result = await handler({ month: '2026-04', categoryId: 'missing', amount: 1000 });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('category not found');
    });
  });
});
