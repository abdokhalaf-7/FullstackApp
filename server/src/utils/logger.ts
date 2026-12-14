import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

const LEVEL_RANK: Record<typeof env.LOG_LEVEL, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function shouldLog(level: typeof env.LOG_LEVEL): boolean {
  return LEVEL_RANK[level] >= LEVEL_RANK[env.LOG_LEVEL];
}

export const logger = {
  debug(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('debug') && env.NODE_ENV !== 'test') {
      console.debug(JSON.stringify({ level: 'debug', message, ...meta }));
    }
  },
  info(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('info') && env.NODE_ENV !== 'test') {
      console.info(JSON.stringify({ level: 'info', message, ...meta }));
    }
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('warn')) {
      console.warn(JSON.stringify({ level: 'warn', message, ...meta }));
    }
  },
  error(message: string, meta?: Record<string, unknown>): void {
    if (shouldLog('error') && env.NODE_ENV !== 'test') {
      console.error(JSON.stringify({ level: 'error', message, ...meta }));
    }
  },
};

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startedAt = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    logger.info('http_request', {
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs,
      userRole: req.user?.role ?? 'guest',
    });
  });

  next();
}
