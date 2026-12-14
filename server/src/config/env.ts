import 'dotenv/config';
import { z } from 'zod';

const PLACEHOLDER_PREFIXES = ['dev-only-', 'replace-with-', 'replace-before-'];

function isPlaceholderValue(val: string): boolean {
  const lower = val.toLowerCase();
  return PLACEHOLDER_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(1),
    MONGODB_URI: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val === '' ? undefined : val))
      .refine(
        (val) =>
          val === undefined ||
          val.startsWith('mongodb://') ||
          val.startsWith('mongodb+srv://'),
        {
          message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://',
        },
      ),
    CORS_ORIGIN: z.string().trim().default('http://localhost:5173'),
    COOKIE_SAME_SITE: z.enum(['lax', 'none']).default('lax'),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

    // Auth & JWT
    JWT_ACCESS_SECRET: z
      .string()
      .default('dev-only-access-secret-please-change-in-production'),
    JWT_REFRESH_SECRET: z
      .string()
      .default('dev-only-refresh-secret-please-change-in-production'),
    JWT_ISSUER: z.string().trim().min(1).default('cpp-learning-api'),
    JWT_AUDIENCE: z.string().trim().min(1).default('cpp-learning-web'),
    ACCESS_TOKEN_EXPIRES_IN: z.string().trim().default('15m'),
    REFRESH_TOKEN_EXPIRES_IN: z.string().trim().default('7d'),

    // AES-256-GCM encryption key (64 hex characters = 32 bytes)
    ENCRYPTION_KEY: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val === '' ? undefined : val))
      .refine(
        (val) => val === undefined || /^[0-9a-fA-F]{64}$/.test(val),
        {
          message: 'ENCRYPTION_KEY must be a 64-character hex string (32 bytes)',
        },
      ),

    // Seed overrides
    SEED_ADMIN_EMAIL: z.string().email().optional(),
    SEED_ADMIN_PASSWORD: z.string().min(8).optional(),

    // Cloudinary Media
    CLOUDINARY_CLOUD_NAME: z.string().trim().optional(),
    CLOUDINARY_API_KEY: z.string().trim().optional(),
    CLOUDINARY_API_SECRET: z.string().trim().optional(),

    // Judge0 Sandbox
    JUDGE0_API_URL: z.string().trim().optional(),
    JUDGE0_API_KEY: z.string().trim().optional(),
    JUDGE0_API_HOST: z.string().trim().optional(),
    JUDGE0_MOCK_MODE: z.enum(['true', 'false']).default('true'),
    CPP_LANGUAGE_ID: z.coerce.number().int().positive().default(54),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (!data.MONGODB_URI) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MONGODB_URI'],
          message: 'MONGODB_URI is required in production',
        });
      }
      if (
        data.JWT_ACCESS_SECRET.length < 32 ||
        isPlaceholderValue(data.JWT_ACCESS_SECRET)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message:
            'Production JWT_ACCESS_SECRET must be >= 32 characters and not a placeholder',
        });
      }
      if (
        data.JWT_REFRESH_SECRET.length < 32 ||
        isPlaceholderValue(data.JWT_REFRESH_SECRET)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message:
            'Production JWT_REFRESH_SECRET must be >= 32 characters and not a placeholder',
        });
      }
      if (data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message:
            'JWT_REFRESH_SECRET must be distinct from JWT_ACCESS_SECRET in production',
        });
      }
      if (!data.ENCRYPTION_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ENCRYPTION_KEY'],
          message: 'ENCRYPTION_KEY (64 hex chars) is required in production',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment configuration:',
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

const rawEnv = parsed.data;

export const env = {
  ...rawEnv,
  corsOrigins: rawEnv.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  isSecureCookie:
    rawEnv.NODE_ENV === 'production' || rawEnv.COOKIE_SAME_SITE === 'none',
  isCloudinaryConfigured: Boolean(
    rawEnv.CLOUDINARY_CLOUD_NAME &&
      rawEnv.CLOUDINARY_API_KEY &&
      rawEnv.CLOUDINARY_API_SECRET,
  ),
  isJudge0Configured: Boolean(
    rawEnv.JUDGE0_API_URL &&
      rawEnv.JUDGE0_API_KEY &&
      rawEnv.JUDGE0_MOCK_MODE !== 'true',
  ),
} as const;

export type Env = typeof env;
