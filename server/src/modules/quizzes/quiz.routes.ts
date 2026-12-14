import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { LessonModel } from '../../models/Lesson.js';
import { LessonContentModel } from '../../models/LessonContent.js';
import { ProgressModel } from '../../models/Progress.js';
import { QuizModel, type QuizQuestionData } from '../../models/Quiz.js';
import {
  QuizAttemptModel,
  type QuizAnswerSubmission,
} from '../../models/QuizAttempt.js';
import { AppError, sendSuccess } from '../../utils/apiResponse.js';
import { gradeFunctionSubmission } from '../code-runner/functionHarness.service.js';

export const quizRouter = Router();

const singleAnswerSchema = z.object({
  questionId: z.string().trim().min(1),
  selectedOptionId: z.string().trim().optional(),
  orderedIds: z.array(z.string()).optional(),
  shortAnswer: z.string().optional(),
  codeAnswer: z.string().max(12000).optional(),
});

const submitAttemptSchema = z.object({
  answers: z.array(singleAnswerSchema).min(1),
});

async function evaluateQuestionAnswer(
  question: QuizQuestionData,
  userAns: z.infer<typeof singleAnswerSchema> | undefined,
) {
  let isCorrect = false;
  let functionGrading = undefined;

  if (userAns) {
    if (
      question.type === 'predict_output' ||
      question.type === 'multiple_choice' ||
      question.type === 'true_false' ||
      question.type === 'fix_bug'
    ) {
      isCorrect = userAns.selectedOptionId === question.correctOptionId;
    } else if (question.type === 'ordering') {
      const expected = question.correctOrder ?? [];
      const actual = userAns.orderedIds ?? [];
      isCorrect =
        expected.length > 0 &&
        expected.length === actual.length &&
        expected.every((val, idx) => val === actual[idx]);
    } else if (question.type === 'short_answer') {
      const normalized = (userAns.shortAnswer ?? '').trim().toLowerCase();
      isCorrect = (question.acceptedAnswers ?? []).some(
        (acc) => acc.trim().toLowerCase() === normalized,
      );
    } else if (question.type === 'function_code') {
      const testCases = question.testCases ?? [];
      functionGrading = await gradeFunctionSubmission({
        studentCode: userAns.codeAnswer ?? '',
        functionSignature: question.functionSignature,
        testCases,
      });
      isCorrect = functionGrading.passed;
    }
  }

  return { isCorrect, functionGrading };
}

quizRouter.get(
  '/by-lesson/:lessonSlug',
  requireAuth,
  async (req, res, next) => {
    try {
      const slug = String(req.params.lessonSlug ?? '').toLowerCase();
      const lesson = await LessonModel.findOne({
        slug,
        status: 'published',
      }).lean();
      if (!lesson) {
        throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
      }

      const [quiz, content, progress] = await Promise.all([
        QuizModel.findOne({
          lessonId: lesson._id,
          status: 'published',
        }).lean(),
        LessonContentModel.findOne({ lessonId: lesson._id }).lean(),
        ProgressModel.findOne({
          userId: req.user!._id,
          lessonId: lesson._id,
        }).lean(),
      ]);

      if (!quiz) {
        throw new AppError(
          404,
          'QUIZ_NOT_FOUND',
          'لا يوجد اختبار منشور لهذا الدرس حالياً',
        );
      }

      const attempts = await QuizAttemptModel.find({
        userId: req.user!._id,
        quizId: quiz._id,
      })
        .sort({ submittedAt: -1 })
        .limit(10)
        .lean();

      const totalExercises = content?.practiceExercises?.length ?? 0;
      const requiredPracticeCount = Math.max(
        lesson.requiredPracticeCount ?? 0,
        lesson.completionPolicy === 'practice_and_gate' && totalExercises > 0
          ? Math.ceil(totalExercises / 2)
          : 0,
      );

      // Strip correct answers and hidden test cases before sending to student
      const sanitizedQuestions = [...quiz.questions]
        .sort((a, b) => a.order - b.order)
        .map((q) => ({
          id: q.id,
          type: q.type,
          badgeAr: q.badgeAr,
          headingAr: q.headingAr,
          promptAr: q.promptAr,
          codeSnippet: q.codeSnippet,
          options: q.options,
          functionSignature: q.functionSignature,
          starterCode: q.starterCode,
          isGateQuestion: Boolean(q.isGateQuestion),
          relatedSectionId: q.relatedSectionId,
          visibleTests: (q.testCases ?? [])
            .filter((tc) => !tc.isHidden)
            .map((tc) => ({ id: tc.id, descriptionAr: tc.descriptionAr })),
          points: q.points,
          difficulty: q.difficulty,
          order: q.order,
        }));

      sendSuccess(res, {
        quiz: {
          id: String(quiz._id),
          lessonId: String(lesson._id),
          lessonSlug: lesson.slug,
          lessonTitle: lesson.title,
          trackSlug: lesson.trackSlug || 'cpp-core',
          completionPolicy: lesson.completionPolicy,
          requiredPracticeCount,
          completedExercisesCount: progress?.completedExercises?.length ?? 0,
          title: quiz.title,
          passingScore: quiz.passingScore,
          attemptsAllowed: quiz.attemptsAllowed,
          questions: sanitizedQuestions,
        },
        attempts: attempts.map((a) => ({
          id: String(a._id),
          score: a.score,
          passed: a.passed,
          earnedPoints: a.earnedPoints,
          totalPoints: a.totalPoints,
          submittedAt: a.submittedAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

quizRouter.post(
  '/:quizId/check-question',
  requireAuth,
  async (req, res, next) => {
    try {
      const body = singleAnswerSchema.parse(req.body);
      const quiz = await QuizModel.findOne({
        _id: req.params.quizId,
        status: 'published',
      }).lean();

      if (!quiz) {
        throw new AppError(404, 'QUIZ_NOT_FOUND', 'الاختبار غير موجود');
      }

      const question = quiz.questions.find((q) => q.id === body.questionId);
      if (!question) {
        throw new AppError(404, 'QUESTION_NOT_FOUND', 'السؤال غير موجود');
      }

      const { isCorrect, functionGrading } = await evaluateQuestionAnswer(
        question,
        body,
      );

      sendSuccess(res, {
        questionId: question.id,
        isCorrect,
        explanationAr: question.explanationAr,
        relatedSectionId: question.relatedSectionId,
        correctOptionId: isCorrect ? question.correctOptionId : undefined,
        functionGrading,
      });
    } catch (err) {
      next(err);
    }
  },
);

quizRouter.post(
  '/:quizId/attempts',
  requireAuth,
  async (req, res, next) => {
    try {
      const body = submitAttemptSchema.parse(req.body);
      const quiz = await QuizModel.findOne({
        _id: req.params.quizId,
        status: 'published',
      });

      if (!quiz) {
        throw new AppError(404, 'QUIZ_NOT_FOUND', 'الاختبار غير موجود');
      }

      const lesson = await LessonModel.findById(quiz.lessonId);
      if (!lesson) {
        throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
      }

      if (quiz.attemptsAllowed !== null) {
        const previousCount = await QuizAttemptModel.countDocuments({
          userId: req.user!._id,
          quizId: quiz._id,
        });
        if (previousCount >= quiz.attemptsAllowed) {
          throw new AppError(
            400,
            'MAX_ATTEMPTS_REACHED',
            'تم استنفاد عدد المحاولات المسموح به لهذا الاختبار',
          );
        }
      }

      const answerMap = new Map(body.answers.map((a) => [a.questionId, a]));

      let totalPoints = 0;
      let earnedPoints = 0;
      const gradedAnswers: QuizAnswerSubmission[] = [];
      const feedback: Array<{
        questionId: string;
        isCorrect: boolean;
        correctOptionId?: string;
        correctOrder?: string[];
        acceptedAnswers?: string[];
        relatedSectionId?: string;
        explanationAr: string;
        functionGrading?: Awaited<ReturnType<typeof gradeFunctionSubmission>>;
      }> = [];

      for (const question of quiz.questions) {
        const pts = question.points || 10;
        totalPoints += pts;

        const userAns = answerMap.get(question.id);
        const { isCorrect, functionGrading } = await evaluateQuestionAnswer(
          question,
          userAns,
        );

        const qEarned = isCorrect ? pts : 0;
        earnedPoints += qEarned;

        gradedAnswers.push({
          questionId: question.id,
          selectedOptionId: userAns?.selectedOptionId,
          orderedIds: userAns?.orderedIds,
          shortAnswer: userAns?.shortAnswer,
          codeAnswer: userAns?.codeAnswer,
          isCorrect,
          earnedPoints: qEarned,
        });

        feedback.push({
          questionId: question.id,
          isCorrect,
          correctOptionId: question.correctOptionId,
          correctOrder: question.correctOrder,
          acceptedAnswers: question.acceptedAnswers,
          relatedSectionId: question.relatedSectionId,
          explanationAr: question.explanationAr,
          functionGrading,
        });
      }

      const score =
        totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
      const passed = score >= quiz.passingScore;

      const attempt = await QuizAttemptModel.create({
        userId: req.user!._id,
        quizId: quiz._id,
        lessonId: lesson._id,
        answers: gradedAnswers,
        score,
        totalPoints,
        earnedPoints,
        passed,
        submittedAt: new Date(),
      });

      if (passed) {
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
        }
        progress.quizPassed = true;
        progress.gatePassed = true;

        if (lesson.completionPolicy === 'quiz_required') {
          progress.status = 'completed';
          progress.completedAt = progress.completedAt ?? new Date();
        } else if (lesson.completionPolicy === 'practice_and_gate') {
          const content = await LessonContentModel.findOne({
            lessonId: lesson._id,
          }).lean();
          const totalExercises = content?.practiceExercises?.length ?? 0;
          const requiredCount = Math.max(
            lesson.requiredPracticeCount ?? 0,
            totalExercises > 0 ? Math.ceil(totalExercises / 2) : 0,
          );
          if ((progress.completedExercises?.length ?? 0) >= requiredCount) {
            progress.status = 'completed';
            progress.completedAt = progress.completedAt ?? new Date();
          } else if (progress.status === 'not_started') {
            progress.status = 'in_progress';
          }
        } else if (progress.status === 'not_started') {
          progress.status = 'in_progress';
        }
        await progress.save();
      }

      sendSuccess(
        res,
        {
          attempt: {
            id: String(attempt._id),
            score,
            earnedPoints,
            totalPoints,
            passed,
            passingScore: quiz.passingScore,
            submittedAt: attempt.submittedAt,
          },
          feedback,
        },
        201,
      );
    } catch (err) {
      next(err);
    }
  },
);
