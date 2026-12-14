import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { csrfProtection } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './utils/logger.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { codeRouter } from './modules/code-runner/code.routes.js';
import { curriculumRouter } from './modules/curriculum/curriculum.routes.js';
import { progressRouter } from './modules/progress/progress.routes.js';
import { projectsRouter } from './modules/projects/projects.routes.js';
import { quizRouter } from './modules/quizzes/quiz.routes.js';
import { settingsRouter } from './modules/settings/settings.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { sendSuccess } from './utils/apiResponse.js';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');
  app.use(requestLogger);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(csrfProtection);

  app.get('/', (_req, res) => {
    sendSuccess(res, {
      message: 'TELVA — C++ Interactive Learning Platform API',
    });
  });

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api', settingsRouter);
  app.use('/api', curriculumRouter);
  app.use('/api', progressRouter);
  app.use('/api/quizzes', quizRouter);
  app.use('/api/code', codeRouter);
  app.use('/api/projects', projectsRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
