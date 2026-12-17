import type { NextFunction, Request, Response } from 'express';

/**
 * Log one line per request (method, path, status, and duration), never queries, bodies, or headers.
 * @param req - The incoming request
 * @param res - The response, logged when it closes, as `aborted` when the client left before it was sent
 * @param next - Passes control to the next middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const started = Date.now();
  // Read the path now: a mounted router strips its prefix from `req.url` while it dispatches.
  const { method, path } = req;
  res.on('close', () => {
    const outcome = res.writableFinished ? res.statusCode : 'aborted';
    console.log(`${method} ${path} ${outcome} ${Date.now() - started}ms`);
  });
  next();
}
