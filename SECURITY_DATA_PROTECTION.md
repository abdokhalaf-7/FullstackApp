# Security, Token & Data Protection Architecture

This document explains how credentials, tokens, user data, and transport layers are protected in the C++ Interactive Learning Platform.

## 1. Password Hashing (Irreversible)
- Passwords are **never** stored in plaintext and **never** encrypted reversibly.
- All student and admin passwords are hashed using `bcryptjs` with `12` salt rounds before persistence in `User.passwordHash` (`server/src/modules/auth/auth.routes.ts` and `server/src/seed/runSeed.ts`).
- `User.passwordHash` has `select: false` at the Mongoose schema level (`server/src/models/User.ts`), ensuring standard queries and API responses never leak password hashes.
- Login and password changes verify credentials with constant-time `bcrypt.compare()`.

## 2. Access & Refresh Token Protection
- **Access Tokens (`access_token` cookie):**
  - Signed JWT (`HS256` only) with configurable `ACCESS_TOKEN_EXPIRES_IN` (default `15m`), `JWT_ISSUER`, `JWT_AUDIENCE`, `sub`, `role`, `tokenVersion`, and `type: 'access'`.
  - Middleware (`server/src/middleware/auth.ts`) strictly enforces `algorithms: ['HS256']`, issuer, audience, expiration, `type === 'access'`, active account status (`status === 'active'`), and `tokenVersion` equality against MongoDB.
- **Refresh Tokens (`refresh_token` cookie & MongoDB `RefreshToken` collection):**
  - Never stored raw in MongoDB. Every issued refresh token is hashed using `SHA-256` (`sha256Hash()` in `server/src/utils/crypto.ts`) prior to saving in `RefreshToken.tokenHash`.
  - **Rotation:** Every `POST /api/auth/refresh` verifies both the JWT signature/type (`type === 'refresh'`) and the hashed database record, immediately marks the consumed token as revoked (`revokedAt`, `replacedByTokenHash`), and issues a fresh access + refresh token pair in the same token `familyId`.
  - **Reuse Detection:** Replaying an already-revoked refresh token immediately revokes all active tokens belonging to that `familyId`, logs `refresh_token_reuse_detected`, and returns `401 TOKEN_REUSE_DETECTED`.
  - **Revocation Triggers:** Single-session `POST /api/auth/logout` revokes the token record; `POST /api/auth/logout-all`, password change (`PATCH /api/auth/me`), and admin account disabling (`PATCH /api/admin/students/:studentId/status`) increment `User.tokenVersion` and revoke active `RefreshToken` records.

## 3. Authenticated Encryption at Rest (AES-256-GCM)
- Reversible authenticated encryption (`encryptSensitive()` / `decryptSensitive()` in `server/src/utils/crypto.ts`) uses Node `crypto` AES-256-GCM (`v1:<ivHex>:<authTagHex>:<cipherHex>`) keyed by `ENCRYPTION_KEY` (64 hex chars / 32 bytes).
- Currently applied to reversible sensitive student-authored fields such as Capstone Project personal progress notes (`ProjectProgress.notes` in `server/src/modules/projects/projects.routes.ts`).
- Legacy unencrypted values (without the `v1:` prefix) remain readable for seamless backward compatibility until next save.

## 4. Key Management, Rotation & Recovery Implications
- **Secret Isolation:** `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `ENCRYPTION_KEY` must live strictly in host environment variables (e.g. Render/Railway secrets), never in source code or Git. Production startup rejects missing, short (`< 32` chars), or `.env.example` placeholder secrets (`server/src/config/env.ts`).
- **Rotating JWT Secrets:** Forces immediate invalidation of existing JWT cookies; users simply re-authenticate cleanly.
- **Rotating `ENCRYPTION_KEY` (Recovery Implications):** Ciphertext encrypted with a previous `ENCRYPTION_KEY` **cannot** be decrypted if the old key is discarded before re-encrypting stored rows. Before rotating `ENCRYPTION_KEY`, run a background migration script that decrypts existing `v1:...` values with the old key and re-encrypts them with the new key (or support a temporary dual-key decryption window) so student notes are not permanently lost.

## 5. Cookies, CSRF, Origin Checks & Transport Security
- **HttpOnly Cookies:** `access_token` and `refresh_token` are `httpOnly: true`, `sameSite: env.COOKIE_SAME_SITE` (`lax` for same-site dev, `none` + mandatory `secure: true` for cross-origin production deployments such as Vercel -> Render).
- **Double-Submit CSRF & Origin Allowlist:** `server/src/middleware/csrf.ts` verifies `Origin`/`Referer` against `CORS_ORIGIN` on mutating requests and enforces matching `csrf_token` / `x-csrf-token` header—including on `/api/auth/refresh` and `/api/auth/logout`—paired with an in-memory CSRF fallback in `client/src/lib/apiClient.ts` for cross-origin deployments where `document.cookie` cannot read the API domain cookie.
- **HTTPS / TLS & Proxy:** Express configures `app.set('trust proxy', env.TRUST_PROXY)` behind TLS-terminating reverse proxies, uses `helmet()` security headers, and enforces `secure: true` cookies over HTTPS in production.

## 6. Sanitized Logging, Rate Limiting & Data Classification Summary

| Data Category | Storage / Protection Method | Exposed in Logs / API? |
| :--- | :--- | :--- |
| User passwords | `bcryptjs` (12 salt rounds, irreversible) | Never |
| Refresh tokens | `SHA-256` hash in MongoDB + `HttpOnly` cookie | Never |
| Access tokens | `HS256` signed JWT in `HttpOnly` cookie | Never |
| Student project notes | `AES-256-GCM` encrypted at rest + HTTPS in transit | Decrypted only for owning user |
| Hidden function test cases | Stored server-side in `LessonContent`; stripped in `GET` responses | Never sent to client |
| API traffic | HTTPS/TLS in production; structured metadata logging (`method`, path without query, `statusCode`, `durationMs`, `userRole`) | Bodies, headers, cookies never logged |
