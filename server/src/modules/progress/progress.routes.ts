import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { LessonModel } from '../../models/Lesson.js';
import { LessonContentModel } from '../../models/LessonContent.js';
import { ProgressModel } from '../../models/Progress.js';
import { ProjectModel } from '../../models/Project.js';
import { ProjectProgressModel } from '../../models/ProjectProgress.js';
import { QuizAttemptModel } from '../../models/QuizAttempt.js';
import { UnitModel } from '../../models/Unit.js';
import { progressPatchSchema } from '../../schemas/learning.schemas.js';
import { AppError, sendSuccess } from '../../utils/apiResponse.js';

export const progressRouter = Router();

progressRouter.get('/me/progress', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!._id;
    const [units, lessons, progressRows, attempts, projects, projectProgress] =
      await Promise.all([
        UnitModel.find({ status: 'published' }).sort({ order: 1 }).lean(),
        LessonModel.find({ status: 'published' }).sort({ order: 1 }).lean(),
        ProgressModel.find({ userId }).lean(),
        QuizAttemptModel.find({ userId })
          .sort({ submittedAt: -1 })
          .limit(20)
          .lean(),
        ProjectModel.find({ status: 'published' }).sort({ order: 1 }).lean(),
        ProjectProgressModel.find({ userId }).lean(),
      ]);

    const publishedUnitIds = new Set(units.map((u) => String(u._id)));
    const publishedLessons = lessons.filter((l) =>
      publishedUnitIds.has(String(l.unitId)),
    );
    const lessonById = new Map(
      publishedLessons.map((l) => [String(l._id), l]),
    );
    const progressMap = new Map(
      progressRows.map((p) => [String(p.lessonId), p]),
    );

    const completedLessons = publishedLessons.filter(
      (l) => progressMap.get(String(l._id))?.status === 'completed',
    ).length;

    const unitStats = units.map((unit) => {
      const unitLessons = publishedLessons.filter(
        (l) => String(l.unitId) === String(unit._id),
      );
      const completed = unitLessons.filter(
        (l) => progressMap.get(String(l._id))?.status === 'completed',
      ).length;
      return {
        unitId: String(unit._id),
        title: unit.title,
        order: unit.order,
        completed,
        total: unitLessons.length,
      };
    });

    const projectProgressMap = new Map(
      projectProgress.map((pp) => [String(pp.projectId), pp]),
    );

    sendSuccess(res, {
      completedLessons,
      totalLessons: publishedLessons.length,
      percentage:
        publishedLessons.length > 0
          ? Math.round((completedLessons / publishedLessons.length) * 100)
          : 0,
      lastLessonSlug: req.user!.lastLessonSlug,
      unitStats,
      recentAttempts: attempts.map((a) => {
        const l = lessonById.get(String(a.lessonId));
        return {
          id: String(a._id),
          lessonId: String(a.lessonId),
          lessonTitle: l?.title ?? 'Lesson',
          lessonSlug: l?.slug ?? '',
          score: a.score,
          passed: a.passed,
          submittedAt: a.submittedAt,
        };
      }),
      projects: projects.map((p) => {
        const pp = projectProgressMap.get(String(p._id));
        return {
          id: String(p._id),
          title: p.title,
          slug: p.slug,
          status: pp?.status ?? 'not_started',
          completedCriteriaCount: pp?.completedCriteria.length ?? 0,
          totalCriteriaCount: p.acceptanceCriteria.length,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

progressRouter.patch(
  '/progress/:lessonId',
  requireAuth,
  async (req, res, next) => {
    try {
      const body = progressPatchSchema.parse(req.body);
      const lessonId = String(req.params.lessonId ?? '');

      const lesson = await LessonModel.findOne({
        _id: lessonId,
        status: 'published',
      });
      if (!lesson) {
        throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
      }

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

      if (body.lastPositionSeconds !== undefined) {
        progress.lastPositionSeconds = body.lastPositionSeconds;
        if (progress.status === 'not_started') {
          progress.status = 'in_progress';
        }
      }

      if (body.videoCompleted !== undefined) {
        progress.videoCompleted = body.videoCompleted;
      }

      const wantsComplete =
        body.markComplete === true || body.status === 'completed';

      if (wantsComplete) {
        if (
          lesson.completionPolicy === 'quiz_required' &&
          !progress.quizPassed
        ) {
          throw new AppError(
            400,
            'QUIZ_REQUIRED',
            'يتطلب هذا الدرس اجتياز الاختبار أولاً لإكماله.',
          );
        }
        if (lesson.completionPolicy === 'practice_and_gate') {
          const content = await LessonContentModel.findOne({ lessonId: lesson._id }).lean();
          const totalExercises = content?.practiceExercises?.length ?? 0;
          const requiredCount = Math.max(
            lesson.requiredPracticeCount ?? 0,
            totalExercises > 0 ? Math.ceil(totalExercises / 2) : 0,
          );
          const solvedCount = progress.completedExercises?.length ?? 0;
          if (solvedCount < requiredCount) {
            throw new AppError(
              400,
              'PRACTICE_REQUIRED',
              `يجب حل ${requiredCount} تمارين عملية على الأقل قبل إتمام الدرس (تم حل ${solvedCount}).`,
            );
          }
          if (!progress.gatePassed && !progress.quizPassed) {
            throw new AppError(
              400,
              'GATE_REQUIRED',
              'يتطلب هذا الدرس الإجابة الصحيحة على سؤال البوابة (Gate Question) أولاً.',
            );
          }
        }
        progress.status = 'completed';
        if (!progress.completedAt) {
          progress.completedAt = new Date();
        }
      } else if (body.status && body.status !== 'completed') {
        progress.status = body.status;
        if (body.status !== 'not_started' && progress.completedAt) {
          // Keep completedAt null if explicitly reset
          progress.completedAt = null;
        }
      }

      await progress.save();

      sendSuccess(res, {
        progress: {
          lessonId: String(progress.lessonId),
          status: progress.status,
          lastPositionSeconds: progress.lastPositionSeconds,
          videoCompleted: progress.videoCompleted,
          completedExercises: progress.completedExercises ?? [],
          quizPassed: progress.quizPassed,
          gatePassed: progress.gatePassed ?? progress.quizPassed,
          completedAt: progress.completedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
