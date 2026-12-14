import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import {
  clearAuthCookies,
  issueSessionTokens,
  REFRESH_COOKIE_NAME,
  requireAuth,
  setAuthCookies,
  verifyRefreshJwt,
} from '../../middleware/auth.js';
import { generateCsrfToken, setCsrfCookie } from '../../middleware/csrf.js';
import { RefreshTokenModel } from '../../models/RefreshToken.js';
import { UserModel, type IUser } from '../../models/User.js';
import { AppError, sendSuccess } from '../../utils/apiResponse.js';
import { sha256Hash } from '../../utils/crypto.js';
import { logger } from '../../utils/logger.js';

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'محاولات كثيرة جداً. يرجى المحاولة بعد قليل.',
    },
  },
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'الاسم يجب أن يكون حرفين على الأقل').max(100),
  email: z.string().trim().email('البريد الإلكتروني غير صالح').toLowerCase(),
  password: z
    .string()
    .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
    .max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('البريد الإلكتروني غير صالح').toLowerCase(),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

function serializeUser(user: IUser) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    lastLessonSlug: user.lastLessonSlug,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

authRouter.get('/csrf', (_req, res) => {
  const token = generateCsrfToken();
  setCsrfCookie(res, token);
  sendSuccess(res, { csrfToken: token });
});

authRouter.post('/register', authLimiter, async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const existing = await UserModel.findOne({ email: body.email });
    if (existing) {
      throw new AppError(
        409,
        'EMAIL_EXISTS',
        'البريد الإلكتروني مسجل بالفعل',
      );
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await UserModel.create({
      name: body.name,
      email: body.email,
      passwordHash,
      role: 'student',
      status: 'active',
      tokenVersion: 0,
      lastLoginAt: new Date(),
    });

    const { accessToken, refreshToken } = await issueSessionTokens(user);
    const csrfToken = generateCsrfToken();

    setAuthCookies(res, accessToken, refreshToken);
    setCsrfCookie(res, csrfToken);

    sendSuccess(res, { user: serializeUser(user), csrfToken }, 201);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authLimiter, async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await UserModel.findOne({ email: body.email }).select(
      '+passwordHash',
    );
    if (!user) {
      throw new AppError(
        401,
        'INVALID_CREDENTIALS',
        'البريد الإلكتروني أو كلمة المرور غير صحيحة',
      );
    }

    if (user.status !== 'active') {
      throw new AppError(
        403,
        'ACCOUNT_DISABLED',
        'هذا الحساب معطّل. تواصل مع الإدارة.',
      );
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      throw new AppError(
        401,
        'INVALID_CREDENTIALS',
        'البريد الإلكتروني أو كلمة المرور غير صحيحة',
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const { accessToken, refreshToken } = await issueSessionTokens(user);
    const csrfToken = generateCsrfToken();

    setAuthCookies(res, accessToken, refreshToken);
    setCsrfCookie(res, csrfToken);

    sendSuccess(res, { user: serializeUser(user), csrfToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;
    if (!rawRefreshToken) {
      throw new AppError(401, 'UNAUTHORIZED', 'Refresh token missing');
    }

    let decoded;
    try {
      decoded = verifyRefreshJwt(rawRefreshToken);
    } catch {
      clearAuthCookies(res);
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired refresh token');
    }

    const incomingHash = sha256Hash(rawRefreshToken);
    const storedToken = await RefreshTokenModel.findOne({
      tokenHash: incomingHash,
    });

    if (!storedToken) {
      clearAuthCookies(res);
      throw new AppError(401, 'UNAUTHORIZED', 'Refresh token not recognized');
    }

    // Reuse detection: token already revoked/rotated -> revoke entire token family!
    if (storedToken.revokedAt !== null) {
      await RefreshTokenModel.updateMany(
        { familyId: storedToken.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
      clearAuthCookies(res);
      logger.warn('refresh_token_reuse_detected', {
        userId: String(storedToken.userId),
        familyId: storedToken.familyId,
      });
      throw new AppError(
        401,
        'TOKEN_REUSE_DETECTED',
        'تم اكتشاف إعادة استخدام الجلسة. يرجى تسجيل الدخول مجدداً.',
      );
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      storedToken.revokedAt = new Date();
      await storedToken.save();
      clearAuthCookies(res);
      throw new AppError(401, 'UNAUTHORIZED', 'Refresh token expired');
    }

    const user = await UserModel.findById(decoded.sub);
    if (
      !user ||
      user.status !== 'active' ||
      user.tokenVersion !== decoded.tokenVersion
    ) {
      storedToken.revokedAt = new Date();
      await storedToken.save();
      clearAuthCookies(res);
      throw new AppError(
        401,
        'UNAUTHORIZED',
        'User session is no longer valid',
      );
    }

    // Rotate refresh token atomically
    const { accessToken, refreshToken, refreshTokenHash } =
      await issueSessionTokens(user, storedToken.familyId);

    storedToken.revokedAt = new Date();
    storedToken.replacedByTokenHash = refreshTokenHash;
    await storedToken.save();

    const csrfToken = generateCsrfToken();
    setAuthCookies(res, accessToken, refreshToken);
    setCsrfCookie(res, csrfToken);

    sendSuccess(res, { user: serializeUser(user), csrfToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;
    if (rawRefreshToken) {
      const tokenHash = sha256Hash(rawRefreshToken);
      await RefreshTokenModel.updateOne(
        { tokenHash, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    }
    clearAuthCookies(res);
    sendSuccess(res, { loggedOut: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout-all', requireAuth, async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.user!._id);
    if (user) {
      user.tokenVersion += 1;
      await user.save();
      await RefreshTokenModel.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    }
    clearAuthCookies(res);
    sendSuccess(res, { loggedOutAll: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req, res) => {
  const token = generateCsrfToken();
  setCsrfCookie(res, token);
  sendSuccess(res, { user: serializeUser(req.user!), csrfToken: token });
});

authRouter.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const body = updateProfileSchema.parse(req.body);
    const user = await UserModel.findById(req.user!._id).select(
      '+passwordHash',
    );
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    if (body.name) {
      user.name = body.name;
    }

    let rotatedSession = false;
    if (body.newPassword) {
      if (!body.currentPassword) {
        throw new AppError(
          400,
          'CURRENT_PASSWORD_REQUIRED',
          'يجب إدخال كلمة المرور الحالية لتغييرها',
        );
      }
      const matches = await bcrypt.compare(
        body.currentPassword,
        user.passwordHash,
      );
      if (!matches) {
        throw new AppError(
          400,
          'INVALID_PASSWORD',
          'كلمة المرور الحالية غير صحيحة',
        );
      }
      user.passwordHash = await bcrypt.hash(body.newPassword, 12);
      user.tokenVersion += 1;
      rotatedSession = true;
    }

    await user.save();

    if (rotatedSession) {
      await RefreshTokenModel.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
      const { accessToken, refreshToken } = await issueSessionTokens(user);
      const csrfToken = generateCsrfToken();
      setAuthCookies(res, accessToken, refreshToken);
      setCsrfCookie(res, csrfToken);
      sendSuccess(res, { user: serializeUser(user), csrfToken });
      return;
    }

    sendSuccess(res, { user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
});
