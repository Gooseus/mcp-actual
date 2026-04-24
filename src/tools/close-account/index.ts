// ----------------------------
// CLOSE ACCOUNT TOOL
// ----------------------------

import { successWithJson, errorFromCatch } from '../../utils/response.js';
import { closeAccount } from '../../actual-api.js';

export const schema = {
  name: 'close-account',
  description:
    'Close an account. Non-destructive: the account is preserved and can be reopened. If the account has a non-zero balance, you must provide transferAccountId so Actual knows where to move the residual funds. For income accounts with a balance, transferCategoryId is also required.',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'ID of the account to close (UUID format)',
      },
      transferAccountId: {
        type: 'string',
        description: 'ID of the destination account for any residual balance',
      },
      transferCategoryId: {
        type: 'string',
        description:
          'ID of the category to use when transferring residual income (only needed if the closing account has income)',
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
    if (args.transferAccountId !== undefined && typeof args.transferAccountId !== 'string') {
      return errorFromCatch('transferAccountId must be a string');
    }
    if (args.transferCategoryId !== undefined && typeof args.transferCategoryId !== 'string') {
      return errorFromCatch('transferCategoryId must be a string');
    }

    await closeAccount(
      args.id,
      args.transferAccountId as string | undefined,
      args.transferCategoryId as string | undefined
    );

    return successWithJson('Successfully closed account ' + args.id);
  } catch (err) {
    return errorFromCatch(err);
  }
}
