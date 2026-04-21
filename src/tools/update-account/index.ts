// ----------------------------
// UPDATE ACCOUNT TOOL
// ----------------------------

import { successWithJson, errorFromCatch } from '../../utils/response.js';
import { updateAccount } from '../../actual-api.js';

export const schema = {
  name: 'update-account',
  description:
    'Update an existing account. Useful for renaming accounts or toggling offBudget. At least one of name/offBudget must be provided.',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'ID of the account to update (UUID format)',
      },
      name: {
        type: 'string',
        description: 'New name for the account',
      },
      offBudget: {
        type: 'boolean',
        description: 'If true, exclude this account from the budget. If false, include it.',
      },
    },
    required: ['id'],
  },
};

export async function handler(
  args: Record<string, unknown>
): Promise<ReturnType<typeof successWithJson> | ReturnType<typeof errorFromCatch>> {
  try {
    if (!args.id || typeof args.id !== 'string') {
      return errorFromCatch('id is required and must be a string');
    }
    if (args.name !== undefined && typeof args.name !== 'string') {
      return errorFromCatch('name must be a string');
    }
    if (args.offBudget !== undefined && typeof args.offBudget !== 'boolean') {
      return errorFromCatch('offBudget must be a boolean');
    }
    if (args.name === undefined && args.offBudget === undefined) {
      return errorFromCatch('at least one of name or offBudget must be provided');
    }

    const fields: Record<string, unknown> = {};
    if (args.name !== undefined) fields.name = args.name;
    if (args.offBudget !== undefined) fields.offbudget = args.offBudget;

    await updateAccount(args.id, fields);

    return successWithJson('Successfully updated account ' + args.id);
  } catch (err) {
    return errorFromCatch(err);
  }
}
