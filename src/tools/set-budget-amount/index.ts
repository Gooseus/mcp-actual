// ----------------------------
// SET BUDGET AMOUNT TOOL
// ----------------------------

import { successWithJson, errorFromCatch } from '../../utils/response.js';
import { setBudgetAmount } from '../../actual-api.js';

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

export const schema = {
  name: 'set-budget-amount',
  description:
    "Set a category's budgeted amount (envelope allocation) for a given month. Amount is an integer in cents — e.g. 14000 for $140.00. Pass 0 to clear an allocation.",
  inputSchema: {
    type: 'object',
    properties: {
      month: {
        type: 'string',
        description: 'Month in YYYY-MM format (e.g. "2026-04")',
      },
      categoryId: {
        type: 'string',
        description: 'Category UUID (from get-grouped-categories)',
      },
      amount: {
        type: 'number',
        description: 'Allocation in integer cents (e.g. 14000 for $140.00). Use 0 to clear.',
      },
    },
    required: ['month', 'categoryId', 'amount'],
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
    if (!args.categoryId || typeof args.categoryId !== 'string') {
      return errorFromCatch('categoryId is required and must be a string');
    }
    if (typeof args.amount !== 'number' || !Number.isInteger(args.amount)) {
      return errorFromCatch('amount is required and must be an integer (cents)');
    }

    await setBudgetAmount(args.month, args.categoryId, args.amount);
    return successWithJson(
      `Successfully set ${args.month} allocation for category ${args.categoryId} to ${args.amount} cents`
    );
  } catch (err) {
    return errorFromCatch(err);
  }
}
