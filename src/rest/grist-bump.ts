// ----------------------------
// GRIST REFRESH-TOKEN BUMP
// ----------------------------
//
// Grist's REQUEST() function caches responses by SHA256 of (url, params, headers, method, body)
// and the reactive engine only recomputes formulas when their declared dependencies change.
// To make Grist re-fetch live data after Actual changes, we bump a refresh token cell that
// our REQUEST() formulas reference via params={'nonce': token}. Changing the token mutates
// the cache key AND fires the reactive recompute.
//
// All config is read from env at call time so the REST process doesn't need to know about
// Grist at startup. If GRIST_URL/GRIST_DOC_ID/GRIST_API_KEY are unset, this is a silent no-op
// (Grist integration is optional).

interface BumpResult {
  attempted: boolean;
  ok: boolean;
  error?: string;
}

export async function bumpGristRefreshToken(): Promise<BumpResult> {
  const url = process.env.GRIST_URL;
  const docId = process.env.GRIST_DOC_ID;
  const apiKey = process.env.GRIST_API_KEY;

  if (!url || !docId || !apiKey) {
    return { attempted: false, ok: false };
  }

  const tableId = process.env.GRIST_REFRESH_TABLE || 'Settings';
  const refreshKey = process.env.GRIST_REFRESH_KEY || 'refresh_token';
  const endpoint = `${url.replace(/\/$/, '')}/api/docs/${docId}/tables/${tableId}/records`;

  try {
    const filter = encodeURIComponent(JSON.stringify({ key: [refreshKey] }));
    const lookupResp = await fetch(`${endpoint}?filter=${filter}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!lookupResp.ok) {
      throw new Error(`lookup ${lookupResp.status}: ${await lookupResp.text()}`);
    }
    const lookupBody = (await lookupResp.json()) as { records: Array<{ id: number }> };
    if (!lookupBody.records?.length) {
      throw new Error(`no Grist row found in ${tableId} where key='${refreshKey}'`);
    }

    const rowId = lookupBody.records[0].id;
    const newToken = Date.now().toString();
    const patchResp = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ records: [{ id: rowId, fields: { value: newToken } }] }),
    });
    if (!patchResp.ok) {
      throw new Error(`patch ${patchResp.status}: ${await patchResp.text()}`);
    }
    return { attempted: true, ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`grist-bump failed (non-fatal): ${message}\n`);
    return { attempted: true, ok: false, error: message };
  }
}
