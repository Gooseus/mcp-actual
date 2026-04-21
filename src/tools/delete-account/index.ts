// ----------------------------
// DELETE ACCOUNT TOOL
// ----------------------------

import { successWithJson, errorFromCatch } from '../../utils/response.js';
import { deleteAccount } from '../../actual-api.js';

export const schema = {
  name: 'delete-account',
  description:
    'Permanently delete an account. DESTRUCTIVE — transaction history associated with this account is lost and cannot be recovered. Prefer close-account unless the user has explicitly asked for deletion.',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'ID of the account to delete (UUID format)',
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

    await deleteAccount(args.id);

    return successWithJson('Successfully deleted account ' + args.id);
  } catch (err) {
    return errorFromCatch(err);
  }
}
