// ----------------------------
// REST ERROR HELPERS
// ----------------------------

import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Wrap an async route handler so that rejected promises are forwarded to Express's
 * error middleware. Express 5 forwards async errors automatically, but the explicit
 * wrapper makes the intent clear and works with TypeScript's strict mode.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

/**
 * Express error middleware. Returns `{ error: <message> }` JSON.
 */
export function jsonErrorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const message = err instanceof Error ? err.message : String(err);
  if (!res.headersSent) {
    res.status(500).json({ error: message });
  }
}
