// ----------------------------
// REOPEN ACCOUNT TOOL
// ----------------------------

import { successWithJson, errorFromCatch } from '../../utils/response.js';
import { reopenAccount } from '../../actual-api.js';

export const schema = {
  name: 'reopen-account',
  description: 'Reopen a previously closed account. The account becomes active again with its prior history intact.',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'ID of the account to reopen (UUID format)',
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

    await reopenAccount(args.id);

    return successWithJson('Successfully reopened account ' + args.id);
  } catch (err) {
    return errorFromCatch(err);
  }
}
