// ----------------------------
// GET BUDGET MONTH TOOL
// ----------------------------

import { successWithJson, errorFromCatch } from '../../utils/response.js';
import { getBudgetMonth } from '../../actual-api.js';

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

export const schema = {
  name: 'get-budget-month',
  description:
    'Retrieve a full budget month: per-category allocations, totals (totalBudgeted, toBudget, totalSpent, totalIncome), carryover state, and category groups. Useful for checking current envelope amounts before setting new ones.',
  inputSchema: {
    type: 'object',
    properties: {
      month: {
        type: 'string',
        description: 'Month in YYYY-MM format (e.g. "2026-04")',
      },
    },
    required: ['month'],
  },
};

export async function handler(
  args: Record<string, unknown>
): Promise<ReturnType<typeof successWithJson> | ReturnType<typeof errorFromCatch>> {
  try {
    if (!args.month || typeof args.month !== 'string') {
      return errorFromCatch('month is required and must be a string');
    }
    if (!MONTH_PATTERN.test(args.month)) {
      return errorFromCatch('month must be in YYYY-MM format');
    }

    const data = await getBudgetMonth(args.month);
    return successWithJson(data);
  } catch (err) {
    return errorFromCatch(err);
  }
}
