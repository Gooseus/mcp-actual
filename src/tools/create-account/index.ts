// ----------------------------
// CREATE ACCOUNT TOOL
// ----------------------------

import { successWithJson, errorFromCatch } from '../../utils/response.js';
import { createAccount } from '../../actual-api.js';

export const schema = {
  name: 'create-account',
  description:
    'Create a new account. Set offBudget to true for tracking accounts (e.g. external loans, investments) that should not affect the budget. Provide initialBalance (integer cents) to set a starting balance in the same call — negative for liability accounts, positive for asset accounts.',
  inputSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'Name of the account',
      },
      offBudget: {
        type: 'boolean',
        description: 'If true, the account is tracked but excluded from the budget. Defaults to false.',
      },
      initialBalance: {
        type: 'number',
        description:
          'Optional starting balance as an integer in cents (e.g. 10000 for $100.00, -255044 for -$2,550.44). If omitted, the account starts at $0.',
      },
    },
    required: ['name'],
  },
};

export async function handler(
  args: Record<string, unknown>
): Promise<ReturnType<typeof successWithJson> | ReturnType<typeof errorFromCatch>> {
  try {
    if (!args.name || typeof args.name !== 'string') {
      return errorFromCatch('name is required and must be a string');
    }
    if (args.offBudget !== undefined && typeof args.offBudget !== 'boolean') {
      return errorFromCatch('offBudget must be a boolean');
    }
    if (args.initialBalance !== undefined && !Number.isInteger(args.initialBalance)) {
      return errorFromCatch('initialBalance must be an integer (cents)');
    }

    const account: { name: string; offbudget?: boolean } = { name: args.name };
    if (args.offBudget === true) {
      account.offbudget = true;
    }

    const initialBalance = args.initialBalance as number | undefined;
    const id: string = await createAccount(account, initialBalance);

    return successWithJson('Successfully created account ' + id);
  } catch (err) {
    return errorFromCatch(err);
  }
}
