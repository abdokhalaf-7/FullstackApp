import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';

export const CSRF_COOKIE_NAME = 'csrf_token';

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function setCsrfCookie(res: Response, token: string): void {
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by same-origin frontend for double-submit header
    sameSite: env.COOKIE_SAME_SITE,
    secure: env.isSecureCookie,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (origin) {
    return env.corsOrigins.includes(origin);
  }
  const referer = req.headers.referer;
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      return env.corsOrigins.includes(refOrigin);
    } catch {
      return false;
    }
  }
  // Allow non-browser / test clients without Origin/Referer
  return true;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function csrfProtection(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!MUTATING_METHODS.has(req.method)) {
    next();
    return;
  }

  if (!isAllowedOrigin(req)) {
    next(
      new AppError(
        403,
        'ORIGIN_FORBIDDEN',
        'Request origin is not permitted.',
      ),
    );
    return;
  }

  // Exempt initial credential endpoints where no session exists yet
  if (req.path === '/api/auth/login' || req.path === '/api/auth/register') {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.headers['x-csrf-token'];
  const headerStr = Array.isArray(headerToken) ? headerToken[0] : headerToken;

  if (!cookieToken || !headerStr || !safeCompare(cookieToken, headerStr)) {
    next(
      new AppError(
        403,
        'CSRF_INVALID',
        'Invalid or missing CSRF token. Refresh the page and try again.',
      ),
    );
    return;
  }

  next();
}
