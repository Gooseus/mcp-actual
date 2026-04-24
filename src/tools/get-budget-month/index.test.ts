// ----------------------------
// GET BUDGET MONTH TOOL TESTS
// ----------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handler, schema } from './index.js';
import * as actualApi from '../../actual-api.js';
import { textContent } from '../../utils/response.js';

vi.mock('../../actual-api.js', () => ({
  getBudgetMonth: vi.fn(),
}));

describe('get-budget-month tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('schema', () => {
    it('has correct tool name and description', () => {
      expect(schema.name).toBe('get-budget-month');
      expect(schema.description).toContain('budget month');
    });

    it('requires month', () => {
      expect(schema.inputSchema.required).toEqual(['month']);
    });
  });

  describe('handler — success cases', () => {
    it('returns the budget month payload', async () => {
      const payload = {
        month: '2026-04',
        totalBudgeted: 370000,
        toBudget: 0,
        categoryGroups: [],
      };
      vi.mocked(actualApi.getBudgetMonth).mockResolvedValue(payload as never);

      const result = await handler({ month: '2026-04' });

      expect(actualApi.getBudgetMonth).toHaveBeenCalledWith('2026-04');
      expect(result.isError).toBeUndefined();
      expect(textContent(result.content[0])).toContain('2026-04');
    });
  });

  describe('handler — validation errors', () => {
    it('rejects missing month', async () => {
      const result = await handler({});

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('month is required');
      expect(actualApi.getBudgetMonth).not.toHaveBeenCalled();
    });

    it('rejects malformed month (e.g. YYYY-M)', async () => {
      const result = await handler({ month: '2026-4' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('YYYY-MM');
      expect(actualApi.getBudgetMonth).not.toHaveBeenCalled();
    });

    it('rejects month with date component', async () => {
      const result = await handler({ month: '2026-04-01' });

      expect(result.isError).toBe(true);
      expect(actualApi.getBudgetMonth).not.toHaveBeenCalled();
    });
  });

  describe('handler — API errors', () => {
    it('returns an error response when the API throws', async () => {
      vi.mocked(actualApi.getBudgetMonth).mockRejectedValue(new Error('month not found'));

      const result = await handler({ month: '2026-04' });

      expect(result.isError).toBe(true);
      expect(textContent(result.content[0])).toContain('month not found');
    });
  });
});
