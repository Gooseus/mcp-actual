// ----------------------------
// REST BEARER AUTH MIDDLEWARE
// ----------------------------

import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

/**
 * Bearer token middleware for the REST API.
 *
 * - If `REST_API_KEY` is unset, the middleware is a no-op (assumes local-only docker
 *   network deployment).
 * - If set, requires `Authorization: Bearer <key>` and uses constant-time comparison
 *   to avoid timing leaks.
 *
 * Distinct from the `BEARER_TOKEN` env var used by the SSE/StreamableHTTP transports
 * so the two transports can be configured independently.
 */
export function restBearerAuth(req: Request, res: Response, next: NextFunction): void {
  const expected = process.env.REST_API_KEY;
  if (!expected) {
    next();
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Bearer token required' });
    return;
  }

  const token = header.slice(7);
  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expected);
  if (tokenBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(tokenBuf, expectedBuf)) {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }

  next();
}
