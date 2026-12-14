import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { LessonModel } from '../../models/Lesson.js';
import { LessonContentModel } from '../../models/LessonContent.js';
import { ProgressModel } from '../../models/Progress.js';
import { ProjectModel } from '../../models/Project.js';
import { QuizModel } from '../../models/Quiz.js';
import { TrackModel } from '../../models/Track.js';
import { UnitModel } from '../../models/Unit.js';
import { AppError, sendSuccess } from '../../utils/apiResponse.js';

export const curriculumRouter = Router();

curriculumRouter.get('/curriculum', optionalAuth, async (req, res, next) => {
  try {
    const requestedTrack =
      typeof req.query.track === 'string' && req.query.track.trim().length > 0
        ? req.query.track.trim().toLowerCase()
        : null;

    const unitFilter: Record<string, unknown> =
      requestedTrack === 'cpp-core'
        ? {
            status: 'published',
            $or: [
              { trackSlug: 'cpp-core' },
              { trackSlug: { $exists: false } },
              { trackSlug: null },
            ],
          }
        : requestedTrack
          ? { status: 'published', trackSlug: requestedTrack }
          : { status: 'published' };

    const [tracks, units, lessons, projects] = await Promise.all([
      TrackModel.find({ status: 'published' }).sort({ order: 1 }).lean(),
      UnitModel.find(unitFilter).sort({ order: 1 }).lean(),
      LessonModel.find({ status: 'published' })
        .sort({ order: 1, lessonNumber: 1 })
        .lean(),
      ProjectModel.find({ status: 'published' }).sort({ order: 1 }).lean(),
    ]);

    const progressByLessonId = new Map<
      string,
      {
        status: 'not_started' | 'in_progress' | 'completed';
        lastPositionSeconds: number;
        videoCompleted: boolean;
        quizPassed: boolean;
      }
    >();

    if (req.user) {
      const progressRows = await ProgressModel.find({
        userId: req.user._id,
      }).lean();
      for (const row of progressRows) {
        progressByLessonId.set(String(row.lessonId), {
          status: row.status,
          lastPositionSeconds: row.lastPositionSeconds,
          videoCompleted: row.videoCompleted,
          quizPassed: row.quizPassed,
        });
      }
    }

    const lessonsByUnit = new Map<string, typeof lessons>();
    for (const lesson of lessons) {
      const key = String(lesson.unitId);
      const list = lessonsByUnit.get(key) ?? [];
      list.push(lesson);
      lessonsByUnit.set(key, list);
    }

    const orderedPublishedLessons = units.flatMap((u) => {
      const unitLessons = lessonsByUnit.get(String(u._id)) ?? [];
      return unitLessons.sort((a, b) => a.order - b.order);
    });

    const firstUncompleted = orderedPublishedLessons.find(
      (l) => progressByLessonId.get(String(l._id))?.status !== 'completed',
    );

    const activeLessonSlug =
      req.user?.lastLessonSlug &&
      orderedPublishedLessons.some((l) => l.slug === req.user?.lastLessonSlug)
        ? req.user.lastLessonSlug
        : (firstUncompleted?.slug ?? orderedPublishedLessons[0]?.slug ?? null);

    let completedCount = 0;

    const mappedUnits = units.map((unit) => {
      const unitLessons = (lessonsByUnit.get(String(unit._id)) ?? []).sort(
        (a, b) => a.order - b.order,
      );

      const mappedLessons = unitLessons.map((lesson) => {
        const prog = progressByLessonId.get(String(lesson._id));
        let uiStatus: 'completed' | 'current' | 'upcoming' = 'upcoming';
        if (prog?.status === 'completed') {
          uiStatus = 'completed';
          completedCount += 1;
        } else if (lesson.slug === activeLessonSlug) {
          uiStatus = 'current';
        }

        return {
          id: String(lesson._id),
          trackSlug: lesson.trackSlug || unit.trackSlug || 'cpp-core',
          lessonNumber: lesson.lessonNumber,
          unitId: String(lesson.unitId),
          slug: lesson.slug,
          title: lesson.title,
          shortTitle: lesson.shortTitle || lesson.title,
          order: lesson.order,
          estimatedMinutes: lesson.estimatedDuration,
          contentTags: lesson.contentTags,
          completionPolicy: lesson.completionPolicy,
          requiredPracticeCount: lesson.requiredPracticeCount ?? 0,
          status: uiStatus,
          progress: prog ?? {
            status: 'not_started',
            lastPositionSeconds: 0,
            videoCompleted: false,
            quizPassed: false,
          },
        };
      });

      return {
        id: String(unit._id),
        trackSlug: unit.trackSlug || 'cpp-core',
        order: unit.order,
        title: unit.title,
        slug: unit.slug,
        description: unit.description,
        lessons: mappedLessons,
      };
    });

    sendSuccess(res, {
      tracks: tracks.map((t) => ({
        id: String(t._id),
        slug: t.slug,
        titleEn: t.titleEn,
        titleAr: t.titleAr,
        description: t.description,
        order: t.order,
        badgeColor: t.badgeColor,
      })),
      units: mappedUnits,
      totalLessons: orderedPublishedLessons.length,
      completedLessons: completedCount,
      activeLessonSlug,
      projects: projects.map((p) => ({
        id: String(p._id),
        itemNumber: p.itemNumber,
        order: p.order,
        title: p.title,
        slug: p.slug,
        summary: p.description,
        skills: p.skills,
      })),
    });
  } catch (err) {
    next(err);
  }
});

curriculumRouter.get('/lessons/:slug', requireAuth, async (req, res, next) => {
  try {
    const slug = String(req.params.slug ?? '').toLowerCase();
    const lesson = await LessonModel.findOne({
      slug,
      status: 'published',
    }).lean();

    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود أو غير منشور');
    }

    const unit = await UnitModel.findOne({
      _id: lesson.unitId,
      status: 'published',
    }).lean();

    if (!unit) {
      throw new AppError(404, 'UNIT_NOT_FOUND', 'الوحدة المرتبطة غير منشورة');
    }

    const [content, quiz, progress, allUnits, allLessons] = await Promise.all([
      LessonContentModel.findOne({ lessonId: lesson._id }).lean(),
      QuizModel.findOne({ lessonId: lesson._id, status: 'published' }).lean(),
      ProgressModel.findOne({
        userId: req.user!._id,
        lessonId: lesson._id,
      }).lean(),
      UnitModel.find({ status: 'published' }).sort({ order: 1 }).lean(),
      LessonModel.find({ status: 'published' }).sort({ order: 1 }).lean(),
    ]);

    const unitOrderMap = new Map(
      allUnits.map((u) => [String(u._id), u.order]),
    );
    const orderedLessons = allLessons
      .filter((l) => unitOrderMap.has(String(l.unitId)))
      .sort((a, b) => {
        const ua = unitOrderMap.get(String(a.unitId)) ?? 999;
        const ub = unitOrderMap.get(String(b.unitId)) ?? 999;
        return ua !== ub ? ua - ub : a.order - b.order;
      });

    const currentIndex = orderedLessons.findIndex(
      (l) => String(l._id) === String(lesson._id),
    );
    const prevLesson =
      currentIndex > 0 ? orderedLessons[currentIndex - 1] : null;
    const nextLesson =
      currentIndex >= 0 && currentIndex < orderedLessons.length - 1
        ? orderedLessons[currentIndex + 1]
        : null;

    // Update student's last visited lesson
    req.user!.lastLessonSlug = lesson.slug;
    await req.user!.save();

    sendSuccess(res, {
      lesson: {
        id: String(lesson._id),
        trackSlug: lesson.trackSlug || unit.trackSlug || 'cpp-core',
        lessonNumber: lesson.lessonNumber,
        unitId: String(unit._id),
        unitNumber: unit.order,
        unitTitle: unit.title,
        slug: lesson.slug,
        title: lesson.title,
        shortTitle: lesson.shortTitle || lesson.title,
        estimatedMinutes: lesson.estimatedDuration,
        objectives: lesson.objectives,
        completionPolicy: lesson.completionPolicy,
        requiredPracticeCount: lesson.requiredPracticeCount ?? 0,
        videoAsset: content?.videoAsset ?? {
          provider: 'none',
          hasCaptions: false,
          durationSeconds: 0,
        },
        animationBlocks: content?.animationBlocks ?? [],
        sections: content?.sections ?? [],
        codeExamples: content?.codeExamples ?? [],
        practiceExercises: (content?.practiceExercises ?? []).map((ex) => ({
          id: ex.id,
          titleEn: ex.titleEn,
          titleAr: ex.titleAr,
          promptAr: ex.promptAr,
          difficulty: ex.difficulty,
          kind: ex.kind,
          order: ex.order,
          functionSignature: ex.functionSignature,
          starterCode: ex.starterCode,
          explanationAr: ex.explanationAr,
          sampleCalls: ex.sampleCalls ?? [],
          edgeCasesAr: ex.edgeCasesAr ?? [],
          sourceRef: ex.sourceRef,
          visibleTestCount: (ex.testCases ?? []).filter((tc) => !tc.isHidden).length,
          totalTestCount: (ex.testCases ?? []).length,
          visibleTests: (ex.testCases ?? [])
            .filter((tc) => !tc.isHidden)
            .map((tc) => ({ id: tc.id, descriptionAr: tc.descriptionAr })),
        })),
        starterCode:
          content?.starterCode ??
          '#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}',
        hasQuiz: Boolean(quiz && quiz.questions.length > 0),
        prevLessonSlug: prevLesson?.slug ?? null,
        nextLessonSlug: nextLesson?.slug ?? null,
        progress: progress
          ? {
              status: progress.status,
              lastPositionSeconds: progress.lastPositionSeconds,
              videoCompleted: progress.videoCompleted,
              completedExercises: progress.completedExercises ?? [],
              quizPassed: progress.quizPassed,
              gatePassed: progress.gatePassed ?? progress.quizPassed,
              completedAt: progress.completedAt,
            }
          : {
              status: 'not_started',
              lastPositionSeconds: 0,
              videoCompleted: false,
              completedExercises: [],
              quizPassed: false,
              gatePassed: false,
              completedAt: null,
            },
      },
    });
  } catch (err) {
    next(err);
  }
});
