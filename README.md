# C++ Interactive Learning Platform

Arabic RTL, mobile-first interactive C++ learning platform built with React + TypeScript (`client/`), Express 5 + TypeScript (`server/`), and MongoDB.

## Project Structure

- `client/` — Vite + React 19 + TypeScript + Tailwind CSS v4 + Framer Motion + Monaco Editor
- `server/` — Express 5 + TypeScript + Mongoose + Zod + HttpOnly Cookie Auth + CSRF + RBAC + Judge0 Adapter + Cloudinary

## Learning Tracks & Curriculum
- **Track 1 — C++ Core (`cpp-core`)**: 8 Units, 56 Lessons covering Basics, Control Flow, Functions Intro, Arrays & Strings, Pointers & References, Dynamic Memory, OOP, and STL & Modern C++.
- **Track 2 — Functions Track (`functions` — مسار الدوال)**: 3 Units, 9 Progressive Lessons adapting familiar Basics & Loops problems into reusable functions (`void`, parameters, return values, scope, pass-by-value vs pass-by-reference, loops inside functions, helper composition, recursion call stacks, and modular Number Analyzer capstone).
- **Capstone Projects**: 3 end-to-end projects with acceptance checklists, notes (encrypted at rest via AES-256-GCM), and GitHub repo links.

## Environment Setup

1. Copy environment templates:
   - `server/.env.example` → `server/.env`
   - `client/.env.example` → `client/.env` (optional locally; Vite proxies `/api` to `http://localhost:5000`)
2. Required production variables in `server/.env`:
   - `MONGODB_URI` — MongoDB Atlas SRV connection string
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — strong random secrets (`>= 32` chars, distinct from dev placeholders)
   - `ENCRYPTION_KEY` — 64-char hex string (`openssl rand -hex 32`) for AES-256-GCM at-rest encryption
   - `CORS_ORIGIN` — exact deployed frontend URL(s)
   - `COOKIE_SAME_SITE=none` when frontend and backend are on different domains over HTTPS
3. External service integrations (optional in development):
   - **Cloudinary**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (external video URLs remain supported without keys)
   - **Judge0**: set `JUDGE0_MOCK_MODE=false` and configure `JUDGE0_API_URL`, `JUDGE0_API_KEY`, `JUDGE0_API_HOST` (otherwise Mock Sandbox mode runs with clear UI labeling)

See [SECURITY_DATA_PROTECTION.md](./SECURITY_DATA_PROTECTION.md) for full details on password hashing, token rotation/reuse detection, encryption at rest, and key rotation.

## Local Setup, Seed & Verification Commands

### 1. Seed Database (2 Tracks, 11 Units, 65 Lessons, 3 Capstones)
```bash
cd server
npm install
npm run seed
```
Non-production development accounts:
- Student (`28/56` Core completed): `student@cpp-learn.local` / `Student123!`
- Admin (CMS): `admin@cpp-learn.local` / `Admin123!`

### 2. Run Backend (`server/`)
```bash
cd server
npm run dev       # Express API on http://localhost:5000
npm run typecheck # tsc --noEmit
npm run test      # Vitest + Supertest API & security tests
npm run build     # Compile TypeScript to dist/
npm start         # Run production build
```

### 3. Run Frontend (`client/`)
```bash
cd client
npm install
npm run dev       # Vite dev server on http://localhost:5173
npm run lint      # ESLint
npm run typecheck # tsc -b --noEmit
npm run test      # Vitest + React Testing Library UI tests
npm run build     # Production Vite bundle in client/dist/
```

## Production Deployment

- **Frontend (Vercel):** Uses root `vercel.json`. Set `VITE_API_URL=https://<your-api-host>/api` in Vercel environment variables.
- **Backend (Render / Railway):** Uses root `render.yaml` (`rootDir: server`, build `npm install && npm run build`, start `npm start`, health check `/api/health`). Set all secret variables (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY`, `CORS_ORIGIN`, `COOKIE_SAME_SITE=none`) in the hosting dashboard before booting.
- **Production Seed:** Run `npm run seed` once against production MongoDB with explicit `SEED_ADMIN_EMAIL` and a strong `SEED_ADMIN_PASSWORD` (`>= 12` chars). No default demo student or weak admin accounts are created when `NODE_ENV=production`.
