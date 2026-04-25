// ----------------------------
// REFRESH TOOL
// ----------------------------
//
// Pings the companion actual-rest /sync endpoint, which:
//   1. Calls api.sync() to pull the latest budget state from the Actual sync
//      server into REST's local cache (so subsequent REST reads return fresh data).
//   2. If GRIST_URL/GRIST_DOC_ID/GRIST_API_KEY are configured on the REST server,
//      also bumps a Grist refresh-token cell to force any live REQUEST() formulas
//      to re-fetch immediately.
//
// Useful right after any write made through this MCP server (or any other path
// that mutated Actual state) when downstream consumers like Grist need to see
// the change without waiting for a manual refresh.
//
// Configuration (read at request time):
//   ACTUAL_REST_URL — base URL of the actual-rest server (default: http://localhost:3001)
//   REST_API_KEY    — optional bearer token (must match the REST server's key)

import { z, toJSONSchema } from 'zod';
import { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { success, errorFromCatch } from '../../utils/response.js';
import type { ToolInput } from '../../types.js';

const RefreshArgsSchema = z.object({});

type RefreshArgs = z.infer<typeof RefreshArgsSchema>;

interface SyncResponse {
  data?: {
    synced?: boolean;
    at?: string;
    grist?: { attempted: boolean; ok: boolean; error?: string };
  };
  error?: string;
}

export const schema = {
  name: 'refresh',
  description:
    'Refresh downstream caches after an Actual change. Calls the actual-rest /sync ' +
    'endpoint, which re-pulls budget state from the Actual server into REST and (if ' +
    'configured) bumps a Grist refresh-token cell so live REQUEST() formulas re-fetch. ' +
    'Run this after writes when Grist or other REST consumers need to see fresh data.',
  inputSchema: toJSONSchema(RefreshArgsSchema) as ToolInput,
};

export async function handler(_args: RefreshArgs): Promise<CallToolResult> {
  try {
    const baseUrl = (process.env.ACTUAL_REST_URL || 'http://localhost:3001').replace(/\/$/, '');
    const url = `${baseUrl}/api/v1/sync`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.REST_API_KEY) {
      headers.Authorization = `Bearer ${process.env.REST_API_KEY}`;
    }

    const resp = await fetch(url, { method: 'POST', headers });
    const body = (await resp.json().catch(() => ({}))) as SyncResponse;

    if (!resp.ok) {
      const detail = body.error || `HTTP ${resp.status}`;
      throw new Error(`actual-rest /sync failed: ${detail}`);
    }

    const synced = body.data?.synced === true;
    const grist = body.data?.grist;
    let message = `Synced Actual REST cache at ${body.data?.at ?? 'now'}.`;
    if (grist?.attempted && grist.ok) {
      message += ' Grist refresh-token bumped — live formulas will re-fetch.';
    } else if (grist?.attempted && !grist.ok) {
      message += ` Grist bump FAILED: ${grist.error ?? 'unknown error'}.`;
    } else {
      message += ' Grist bump skipped (not configured on REST server).';
    }
    if (!synced) {
      message += ' WARNING: REST did not confirm sync.';
    }

    return success(message);
  } catch (err) {
    return errorFromCatch(err);
  }
}
