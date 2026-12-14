import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { RefreshTokenModel } from '../models/RefreshToken.js';
import { UserModel, type IUser, type UserRole } from '../models/User.js';
import { AppError } from '../utils/apiResponse.js';
import { sha256Hash } from '../utils/crypto.js';

export const ACCESS_COOKIE_NAME = 'access_token';
export const REFRESH_COOKIE_NAME = 'refresh_token';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  tokenVersion: number;
  type: 'access';
  jti?: string;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenVersion: number;
  familyId: string;
  type: 'refresh';
  jti?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

export function parseDurationMs(spec: string, fallbackMs: number): number {
  const match = /^(\d+)(ms|s|m|h|d)$/i.exec(spec.trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] ?? 1000);
}

export function signAccessToken(
  userId: string,
  role: UserRole,
  tokenVersion: number,
): string {
  return jwt.sign(
    {
      sub: userId,
      role,
      tokenVersion,
      type: 'access',
      jti: crypto.randomUUID(),
    },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: 'HS256',
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      expiresIn: env.ACCESS_TOKEN_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    },
  );
}

export function signRefreshToken(
  userId: string,
  tokenVersion: number,
  familyId: string,
): string {
  return jwt.sign(
    {
      sub: userId,
      tokenVersion,
      familyId,
      type: 'refresh',
      jti: crypto.randomUUID(),
    },
    env.JWT_REFRESH_SECRET,
    {
      algorithm: 'HS256',
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      expiresIn: env.REFRESH_TOKEN_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    },
  );
}

export async function issueSessionTokens(
  user: IUser,
  existingFamilyId?: string,
): Promise<{
  accessToken: string;
  refreshToken: string;
  refreshTokenHash: string;
  familyId: string;
}> {
  const familyId = existingFamilyId ?? crypto.randomUUID();
  const userId = String(user._id);
  const accessToken = signAccessToken(userId, user.role, user.tokenVersion);
  const refreshToken = signRefreshToken(userId, user.tokenVersion, familyId);
  const refreshTokenHash = sha256Hash(refreshToken);

  const refreshTtlMs = parseDurationMs(
    env.REFRESH_TOKEN_EXPIRES_IN,
    7 * 24 * 60 * 60 * 1000,
  );

  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash: refreshTokenHash,
    familyId,
    expiresAt: new Date(Date.now() + refreshTtlMs),
  });

  return { accessToken, refreshToken, refreshTokenHash, familyId };
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  const accessMaxAge = parseDurationMs(
    env.ACCESS_TOKEN_EXPIRES_IN,
    15 * 60 * 1000,
  );
  const refreshMaxAge = parseDurationMs(
    env.REFRESH_TOKEN_EXPIRES_IN,
    7 * 24 * 60 * 60 * 1000,
  );

  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: env.COOKIE_SAME_SITE,
    secure: env.isSecureCookie,
    path: '/',
    maxAge: accessMaxAge,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: env.COOKIE_SAME_SITE,
    secure: env.isSecureCookie,
    path: '/api/auth',
    maxAge: refreshMaxAge,
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.COOKIE_SAME_SITE,
    secure: env.isSecureCookie,
    path: '/',
  });
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.COOKIE_SAME_SITE,
    secure: env.isSecureCookie,
    path: '/api/auth',
  });
}

export function verifyAccessJwt(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  }) as AccessTokenPayload;

  if (decoded.type !== 'access' || !decoded.sub) {
    throw new Error('Invalid access token type');
  }
  return decoded;
}

export function verifyRefreshJwt(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
    algorithms: ['HS256'],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  }) as RefreshTokenPayload;

  if (decoded.type !== 'refresh' || !decoded.sub || !decoded.familyId) {
    throw new Error('Invalid refresh token type');
  }
  return decoded;
}

async function resolveUserFromAccessToken(
  token: string,
): Promise<IUser | null> {
  try {
    const decoded = verifyAccessJwt(token);
    const user = await UserModel.findById(decoded.sub);
    if (
      !user ||
      user.status !== 'active' ||
      user.tokenVersion !== decoded.tokenVersion
    ) {
      return null;
    }
    return user;
  } catch {
    return null;
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[ACCESS_COOKIE_NAME] as string | undefined;
  if (token) {
    const user = await resolveUserFromAccessToken(token);
    if (user) {
      req.user = user;
    }
  }
  next();
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[ACCESS_COOKIE_NAME] as string | undefined;
  if (!token) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    return;
  }

  const user = await resolveUserFromAccessToken(token);
  if (!user) {
    next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session'));
    return;
  }

  req.user = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to access this resource',
        ),
      );
      return;
    }
    next();
  };
}
