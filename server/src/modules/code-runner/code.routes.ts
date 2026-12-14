import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { requireAuth } from '../../middleware/auth.js';
import { ExerciseSubmissionModel } from '../../models/ExerciseSubmission.js';
import { LessonModel } from '../../models/Lesson.js';
import { LessonContentModel } from '../../models/LessonContent.js';
import { ProgressModel } from '../../models/Progress.js';
import { codeExecuteSchema } from '../../schemas/learning.schemas.js';
import { AppError, sendSuccess } from '../../utils/apiResponse.js';
import { gradeFunctionSubmission } from './functionHarness.service.js';
import { executeCppCode } from './judge0.service.js';

export const codeRouter = Router();

const executeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'تم تجاوز الحد الأقصى لتشغيل الكود في الدقيقة. انتظر قليلاً.',
    },
  },
});

codeRouter.get('/status', requireAuth, (_req, res) => {
  sendSuccess(res, {
    mode: env.isJudge0Configured ? 'judge0' : 'mock',
    standard: 'C++17',
    limits: {
      maxSourceBytes: 16000,
      maxStdinBytes: 4000,
      cpuTimeSeconds: 5,
      memoryKb: 128000,
    },
  });
});

codeRouter.get('/submissions', requireAuth, async (req, res, next) => {
  try {
    const submissions = await ExerciseSubmissionModel.find({
      userId: req.user!._id,
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    sendSuccess(res, {
      submissions: submissions.map((s) => ({
        id: String(s._id),
        status: s.status,
        stdout: s.stdout,
        stderr: s.stderr,
        compileOutput: s.compileOutput,
        executionTimeMs: s.executionTimeMs,
        memoryKb: s.memoryKb,
        isMock: s.isMock,
        createdAt: s.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

codeRouter.post(
  '/execute',
  requireAuth,
  executeLimiter,
  async (req, res, next) => {
    try {
      const body = codeExecuteSchema.parse(req.body);

      let result;
      try {
        result = await executeCppCode(body.sourceCode, body.stdin);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Code execution failed';
        throw new AppError(
          502,
          'CODE_RUNNER_UNAVAILABLE',
          `تعذر الاتصال بخدمة تنفيذ الكود: ${msg}`,
        );
      }

      const submission = await ExerciseSubmissionModel.create({
        userId: req.user!._id,
        lessonId: body.lessonId ?? null,
        sourceCode: body.sourceCode,
        stdin: body.stdin,
        standard: 'C++17',
        status: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
        compileOutput: result.compileOutput,
        executionTimeMs: result.executionTimeMs,
        memoryKb: result.memoryKb,
        isMock: result.isMock,
      });

      sendSuccess(res, {
        submissionId: String(submission._id),
        result,
      });
    } catch (err) {
      next(err);
    }
  },
);

const gradeFunctionBodySchema = z.object({
  lessonId: z.string().trim().min(1),
  exerciseId: z.string().trim().min(1),
  sourceCode: z.string().max(16000).default(''),
  traceAnswer: z.string().max(500).optional(),
});

codeRouter.post(
  '/grade-function',
  requireAuth,
  executeLimiter,
  async (req, res, next) => {
    try {
      const body = gradeFunctionBodySchema.parse(req.body);
      const [lesson, content] = await Promise.all([
        LessonModel.findOne({ _id: body.lessonId, status: 'published' }),
        LessonContentModel.findOne({ lessonId: body.lessonId }).lean(),
      ]);

      if (!lesson || !content) {
        throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس أو محتواه غير موجود');
      }

      const exercise = (content.practiceExercises ?? []).find(
        (ex) => ex.id === body.exerciseId,
      );
      if (!exercise) {
        throw new AppError(404, 'EXERCISE_NOT_FOUND', 'التمرين غير موجود في هذا الدرس');
      }

      let gradingResult;
      if (exercise.kind === 'trace') {
        const expected = (exercise.expectedStdout ?? '').trim();
        const studentAns = (body.traceAnswer ?? '').trim();
        const passed = Boolean(studentAns) && studentAns === expected;
        gradingResult = {
          passed,
          passedTests: passed ? 1 : 0,
          totalTests: 1,
          isMock: false,
          providerLabel: 'Output Trace Evaluator',
          mockDisclaimerAr: null,
          status: passed ? ('accepted' as const) : ('wrong_answer' as const),
          compileOutput: '',
          stderr: '',
          results: [
            {
              testId: 'trace-check',
              descriptionAr: 'مقارنة ناتج التتبع المتوقع',
              passed,
              actualOutput: studentAns || '(فارغ)',
              expectedOutput: passed ? expected : undefined,
              isHidden: false,
            },
          ],
        };
      } else {
        const testCases = exercise.testCases ?? [];
        gradingResult = await gradeFunctionSubmission({
          studentCode: body.sourceCode,
          functionSignature: exercise.functionSignature,
          testCases,
        });
      }

      const submission = await ExerciseSubmissionModel.create({
        userId: req.user!._id,
        lessonId: lesson._id,
        exerciseId: exercise.id,
        sourceCode: body.sourceCode || body.traceAnswer || '(trace)',
        stdin: '',
        standard: 'C++17',
        status: gradingResult.status,
        stdout: gradingResult.results.map((r) => r.actualOutput).join('\n'),
        stderr: gradingResult.stderr,
        compileOutput: gradingResult.compileOutput,
        executionTimeMs: 0,
        memoryKb: 0,
        isMock: gradingResult.isMock,
        passed: gradingResult.passed,
        passedTests: gradingResult.passedTests,
        totalTests: gradingResult.totalTests,
        results: gradingResult.results.map((r) => ({
          testId: r.testId,
          descriptionAr: r.descriptionAr,
          passed: r.passed,
          actualOutput: r.actualOutput,
          isHidden: r.isHidden,
        })),
      });

      let progress = await ProgressModel.findOne({
        userId: req.user!._id,
        lessonId: lesson._id,
      });

      if (!progress) {
        progress = new ProgressModel({
          userId: req.user!._id,
          lessonId: lesson._id,
          status: 'in_progress',
        });
      } else if (progress.status === 'not_started') {
        progress.status = 'in_progress';
      }

      if (gradingResult.passed) {
        const currentSolved = new Set(progress.completedExercises ?? []);
        currentSolved.add(exercise.id);
        progress.completedExercises = Array.from(currentSolved);
      }

      await progress.save();

      sendSuccess(res, {
        submissionId: String(submission._id),
        grading: gradingResult,
        completedExercises: progress.completedExercises ?? [],
        explanationAr: gradingResult.passed ? exercise.explanationAr : null,
      });
    } catch (err) {
      next(err);
    }
  },
);
