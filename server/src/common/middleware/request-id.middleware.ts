import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { pathnameOnly, resolveRequestId } from '../utils/request-id';

export type RequestWithId = Request & { requestId?: string };

const accessLogger = new Logger('HTTP');

/**
 * Assigns x-request-id and writes a redacted access log (no body/query/secrets).
 */
export function requestIdMiddleware(
  req: RequestWithId,
  res: Response,
  next: NextFunction,
) {
  const incoming = req.header('x-request-id');
  const requestId = resolveRequestId(incoming);
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  const started = Date.now();
  const method = req.method;
  const path = pathnameOnly(req.originalUrl || req.url);

  res.on('finish', () => {
    const duration = Date.now() - started;
    const clientIp = req.ip || req.socket?.remoteAddress || '-';
    // Access log: id / method / path / status / duration / ip only
    accessLogger.log(
      `requestId=${requestId} method=${method} path=${path} statusCode=${res.statusCode} duration=${duration}ms clientIp=${clientIp}`,
    );
  });

  next();
}
