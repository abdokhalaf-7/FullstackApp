import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AuditLogModel } from '../../models/AuditLog.js';
import { ContactMessageModel } from '../../models/ContactMessage.js';
import { LessonModel } from '../../models/Lesson.js';
import { LessonContentModel } from '../../models/LessonContent.js';
import { MediaAssetModel } from '../../models/MediaAsset.js';
import { ProgressModel } from '../../models/Progress.js';
import { ProjectModel } from '../../models/Project.js';
import { QuizModel } from '../../models/Quiz.js';
import { QuizAttemptModel } from '../../models/QuizAttempt.js';
import { RefreshTokenModel } from '../../models/RefreshToken.js';
import { SiteSettingsModel } from '../../models/SiteSettings.js';
import { TrackModel } from '../../models/Track.js';
import { UnitModel } from '../../models/Unit.js';
import { UserModel } from '../../models/User.js';
import {
  contentStatusSchema,
  lessonContentUpdateSchema,
  lessonCreateSchema,
  lessonUpdateSchema,
  quizUpsertSchema,
  unitCreateSchema,
  unitUpdateSchema,
} from '../../schemas/learning.schemas.js';
import { AppError, sendSuccess } from '../../utils/apiResponse.js';
import { recordAuditLog } from '../../utils/audit.js';
import { buildWhatsAppUrl, normalizePhoneNumber } from '../../utils/phone.js';
import {
  deleteVideoFromCloudinary,
  uploadVideoBufferToCloudinary,
} from '../media/cloudinary.service.js';

export const adminRouter = Router();

// Enforce authentication and admin role on every admin route
adminRouter.use(requireAuth, requireRole('admin'));

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-matroska',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_VIDEO_MIMES.has(file.mimetype)) {
      cb(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'صيغة الفيديو غير مدعومة. الصيغ المسموحة: MP4, WebM, MOV, MKV',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

// 1. Dashboard Overview
adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [
      studentCount,
      unitCount,
      publishedLessons,
      draftLessons,
      archivedLessons,
      quizCount,
      mediaCount,
      projectCount,
      recentLogs,
    ] = await Promise.all([
      UserModel.countDocuments({ role: 'student' }),
      UnitModel.countDocuments(),
      LessonModel.countDocuments({ status: 'published' }),
      LessonModel.countDocuments({ status: 'draft' }),
      LessonModel.countDocuments({ status: 'archived' }),
      QuizModel.countDocuments(),
      MediaAssetModel.countDocuments(),
      ProjectModel.countDocuments(),
      AuditLogModel.find().sort({ timestamp: -1 }).limit(12).lean(),
    ]);

    sendSuccess(res, {
      metrics: {
        studentCount,
        unitCount,
        publishedLessons,
        draftLessons,
        archivedLessons,
        totalLessons: publishedLessons + draftLessons + archivedLessons,
        quizCount,
        mediaCount,
        projectCount,
      },
      integrations: {
        cloudinaryConfigured: env.isCloudinaryConfigured,
        judge0Configured: env.isJudge0Configured,
      },
      recentLogs: recentLogs.map((log) => ({
        id: String(log._id),
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        timestamp: log.timestamp,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// 2. Tracks & Units Management
adminRouter.get('/tracks', async (_req, res, next) => {
  try {
    const tracks = await TrackModel.find().sort({ order: 1 }).lean();
    sendSuccess(res, {
      tracks: tracks.map((t) => ({
        id: String(t._id),
        slug: t.slug,
        titleEn: t.titleEn,
        titleAr: t.titleAr,
        description: t.description,
        order: t.order,
        badgeColor: t.badgeColor,
        status: t.status,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/units', async (_req, res, next) => {
  try {
    const [units, lessons] = await Promise.all([
      UnitModel.find().sort({ order: 1 }).lean(),
      LessonModel.find().sort({ order: 1 }).lean(),
    ]);

    const countByUnit = new Map<string, number>();
    for (const l of lessons) {
      const k = String(l.unitId);
      countByUnit.set(k, (countByUnit.get(k) ?? 0) + 1);
    }

    sendSuccess(res, {
      units: units.map((u) => ({
        id: String(u._id),
        trackSlug: u.trackSlug || 'cpp-core',
        title: u.title,
        slug: u.slug,
        description: u.description,
        order: u.order,
        thumbnailUrl: u.thumbnailUrl,
        status: u.status,
        lessonsCount: countByUnit.get(String(u._id)) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/units', async (req, res, next) => {
  try {
    const body = unitCreateSchema.parse(req.body);
    const existing = await UnitModel.findOne({ slug: body.slug });
    if (existing) {
      throw new AppError(409, 'SLUG_EXISTS', 'يوجد وحدة بنفس الـ slug');
    }

    const unit = await UnitModel.create(body);
    await recordAuditLog({
      adminId: req.user!._id,
      action: 'CREATE_UNIT',
      entityType: 'unit',
      entityId: String(unit._id),
      metadata: { title: unit.title },
    });

    sendSuccess(res, { unit: { id: String(unit._id), ...body } }, 201);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/units/reorder', async (req, res, next) => {
  try {
    const schema = z.object({
      orderedIds: z.array(z.string().min(1)).min(1),
    });
    const { orderedIds } = schema.parse(req.body);

    await Promise.all(
      orderedIds.map((id, index) =>
        UnitModel.findByIdAndUpdate(id, { order: index + 1 }),
      ),
    );

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'REORDER_UNITS',
      entityType: 'unit',
      entityId: 'batch',
      metadata: { count: orderedIds.length },
    });

    sendSuccess(res, { reordered: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/units/:unitId', async (req, res, next) => {
  try {
    const body = unitUpdateSchema.parse(req.body);
    const unit = await UnitModel.findByIdAndUpdate(
      req.params.unitId,
      { $set: body },
      { returnDocument: 'after', runValidators: true },
    );
    if (!unit) {
      throw new AppError(404, 'UNIT_NOT_FOUND', 'الوحدة غير موجودة');
    }

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'UPDATE_UNIT',
      entityType: 'unit',
      entityId: String(unit._id),
      metadata: { title: unit.title, status: unit.status },
    });

    sendSuccess(res, {
      unit: {
        id: String(unit._id),
        title: unit.title,
        slug: unit.slug,
        description: unit.description,
        order: unit.order,
        thumbnailUrl: unit.thumbnailUrl,
        status: unit.status,
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/units/:unitId', async (req, res, next) => {
  try {
    const lessonsCount = await LessonModel.countDocuments({
      unitId: req.params.unitId,
    });
    if (lessonsCount > 0) {
      throw new AppError(
        400,
        'UNIT_NOT_EMPTY',
        'لا يمكن حذف وحدة تحتوي على دروس. انقل الدروس أو أرشف الوحدة.',
      );
    }

    const deleted = await UnitModel.findByIdAndDelete(req.params.unitId);
    if (!deleted) {
      throw new AppError(404, 'UNIT_NOT_FOUND', 'الوحدة غير موجودة');
    }

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'DELETE_UNIT',
      entityType: 'unit',
      entityId: String(deleted._id),
      metadata: { title: deleted.title },
    });

    sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

// 3. Lessons Management
adminRouter.get('/lessons', async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.unitId) {
      filter.unitId = String(req.query.unitId);
    }
    if (req.query.status) {
      filter.status = contentStatusSchema.parse(String(req.query.status));
    }

    const [lessons, contents, quizzes] = await Promise.all([
      LessonModel.find(filter).sort({ order: 1, lessonNumber: 1 }).lean(),
      LessonContentModel.find().lean(),
      QuizModel.find().lean(),
    ]);

    const contentMap = new Map(contents.map((c) => [String(c.lessonId), c]));
    const quizMap = new Map(quizzes.map((q) => [String(q.lessonId), q]));

    sendSuccess(res, {
      lessons: lessons.map((l) => {
        const c = contentMap.get(String(l._id));
        const q = quizMap.get(String(l._id));
        return {
          id: String(l._id),
          trackSlug: l.trackSlug || 'cpp-core',
          unitId: String(l.unitId),
          title: l.title,
          shortTitle: l.shortTitle,
          slug: l.slug,
          lessonNumber: l.lessonNumber,
          order: l.order,
          estimatedDuration: l.estimatedDuration,
          contentTags: l.contentTags,
          completionPolicy: l.completionPolicy,
          requiredPracticeCount: l.requiredPracticeCount ?? 0,
          status: l.status,
          hasVideo: Boolean(c?.videoAsset?.url),
          animationCount: c?.animationBlocks?.length ?? 0,
          practiceCount: c?.practiceExercises?.length ?? 0,
          questionsCount: q?.questions?.length ?? 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/lessons', async (req, res, next) => {
  try {
    const body = lessonCreateSchema.parse(req.body);
    const unit = await UnitModel.findById(body.unitId);
    if (!unit) {
      throw new AppError(404, 'UNIT_NOT_FOUND', 'الوحدة المختارة غير موجودة');
    }

    const existingSlug = await LessonModel.findOne({ slug: body.slug });
    if (existingSlug) {
      throw new AppError(409, 'SLUG_EXISTS', 'يوجد درس بنفس الـ slug');
    }

    const maxLesson = await LessonModel.findOne()
      .sort({ lessonNumber: -1 })
      .lean();
    const lessonNumber =
      body.lessonNumber ?? (maxLesson ? maxLesson.lessonNumber + 1 : 1);

    const lesson = await LessonModel.create({
      ...body,
      lessonNumber,
      shortTitle: body.shortTitle || body.title,
    });

    await LessonContentModel.create({
      lessonId: lesson._id,
      sections: [
        {
          id: 'intro',
          headingAr: `مقدمة عن ${lesson.title}`,
          bodyAr: 'أضف الشرح العربي للدرس من لوحة التحكم.',
        },
      ],
      videoAsset: { provider: 'none', hasCaptions: false, durationSeconds: 0 },
      animationBlocks: [],
      codeExamples: [],
    });

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'CREATE_LESSON',
      entityType: 'lesson',
      entityId: String(lesson._id),
      metadata: { title: lesson.title },
    });

    sendSuccess(
      res,
      {
        lesson: {
          id: String(lesson._id),
          unitId: String(lesson.unitId),
          title: lesson.title,
          slug: lesson.slug,
          lessonNumber: lesson.lessonNumber,
          order: lesson.order,
          status: lesson.status,
          completionPolicy: lesson.completionPolicy,
        },
      },
      201,
    );
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/lessons/reorder', async (req, res, next) => {
  try {
    const schema = z.object({
      orderedIds: z.array(z.string().min(1)).min(1),
    });
    const { orderedIds } = schema.parse(req.body);

    await Promise.all(
      orderedIds.map((id, index) =>
        LessonModel.findByIdAndUpdate(id, { order: index + 1 }),
      ),
    );

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'REORDER_LESSONS',
      entityType: 'lesson',
      entityId: 'batch',
      metadata: { count: orderedIds.length },
    });

    sendSuccess(res, { reordered: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/lessons/:lessonId', async (req, res, next) => {
  try {
    const body = lessonUpdateSchema.parse(req.body);
    const lesson = await LessonModel.findByIdAndUpdate(
      req.params.lessonId,
      { $set: body },
      { returnDocument: 'after', runValidators: true },
    );

    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
    }

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'UPDATE_LESSON',
      entityType: 'lesson',
      entityId: String(lesson._id),
      metadata: { title: lesson.title, status: lesson.status },
    });

    sendSuccess(res, {
      lesson: {
        id: String(lesson._id),
        unitId: String(lesson.unitId),
        title: lesson.title,
        shortTitle: lesson.shortTitle,
        slug: lesson.slug,
        lessonNumber: lesson.lessonNumber,
        order: lesson.order,
        estimatedDuration: lesson.estimatedDuration,
        contentTags: lesson.contentTags,
        completionPolicy: lesson.completionPolicy,
        status: lesson.status,
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/lessons/:lessonId', async (req, res, next) => {
  try {
    const lessonId = String(req.params.lessonId);
    const [progressCount, attemptsCount] = await Promise.all([
      ProgressModel.countDocuments({ lessonId }),
      QuizAttemptModel.countDocuments({ lessonId }),
    ]);

    const force = req.query.force === 'true';
    if ((progressCount > 0 || attemptsCount > 0) && !force) {
      throw new AppError(
        409,
        'LESSON_HAS_STUDENT_DATA',
        'الدرس مرتبط بسجلات تقدم أو محاولات طلاب. يُفضل أرشفته بدلاً من حذفه، أو تأكيد الحذف.',
        { progressCount, attemptsCount },
      );
    }

    const deleted = await LessonModel.findByIdAndDelete(lessonId);
    if (!deleted) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
    }

    await Promise.all([
      LessonContentModel.deleteOne({ lessonId: deleted._id }),
      QuizModel.deleteOne({ lessonId: deleted._id }),
    ]);

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'DELETE_LESSON',
      entityType: 'lesson',
      entityId: String(deleted._id),
      metadata: { title: deleted.title, forced: force },
    });

    sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

// 4. Lesson Content, Animation & Preview
adminRouter.get('/lessons/:lessonId/content', async (req, res, next) => {
  try {
    const lesson = await LessonModel.findById(req.params.lessonId).lean();
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
    }

    const content = await LessonContentModel.findOne({
      lessonId: lesson._id,
    }).lean();

    sendSuccess(res, {
      lesson: {
        id: String(lesson._id),
        trackSlug: lesson.trackSlug || 'cpp-core',
        unitId: String(lesson.unitId),
        title: lesson.title,
        shortTitle: lesson.shortTitle,
        slug: lesson.slug,
        lessonNumber: lesson.lessonNumber,
        estimatedDuration: lesson.estimatedDuration,
        completionPolicy: lesson.completionPolicy,
        requiredPracticeCount: lesson.requiredPracticeCount ?? 0,
        status: lesson.status,
      },
      content: content ?? {
        sections: [],
        videoAsset: { provider: 'none', hasCaptions: false, durationSeconds: 0 },
        animationBlocks: [],
        codeExamples: [],
        practiceExercises: [],
        starterCode: '',
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/lessons/:lessonId/content', async (req, res, next) => {
  try {
    const body = lessonContentUpdateSchema.parse(req.body);
    const lesson = await LessonModel.findById(req.params.lessonId);
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
    }

    const updated = await LessonContentModel.findOneAndUpdate(
      { lessonId: lesson._id },
      {
        $set: {
          sections: body.sections,
          ...(body.videoAsset ? { videoAsset: body.videoAsset } : {}),
          animationBlocks: body.animationBlocks,
          codeExamples: body.codeExamples,
          ...(body.practiceExercises !== undefined
            ? { practiceExercises: body.practiceExercises }
            : {}),
          ...(body.starterCode !== undefined
            ? { starterCode: body.starterCode }
            : {}),
        },
        $inc: { version: 1 },
      },
      { upsert: true, returnDocument: 'after' },
    );

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'UPDATE_LESSON_CONTENT',
      entityType: 'lessonContent',
      entityId: String(lesson._id),
      metadata: {
        lessonTitle: lesson.title,
        version: updated.version,
      },
    });

    sendSuccess(res, { content: updated });
  } catch (err) {
    next(err);
  }
});

// 5. Quiz Management
adminRouter.get('/lessons/:lessonId/quiz', async (req, res, next) => {
  try {
    const lesson = await LessonModel.findById(req.params.lessonId).lean();
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
    }
    const quiz = await QuizModel.findOne({ lessonId: lesson._id }).lean();
    sendSuccess(res, { quiz: quiz ?? null });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/lessons/:lessonId/quiz', async (req, res, next) => {
  try {
    const body = quizUpsertSchema.parse(req.body);
    const lesson = await LessonModel.findById(req.params.lessonId);
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'الدرس غير موجود');
    }

    const quiz = await QuizModel.findOneAndUpdate(
      { lessonId: lesson._id },
      { $set: { ...body, lessonId: lesson._id } },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'UPSERT_QUIZ',
      entityType: 'quiz',
      entityId: String(quiz._id),
      metadata: {
        lessonTitle: lesson.title,
        questionsCount: quiz.questions.length,
      },
    });

    sendSuccess(res, { quiz });
  } catch (err) {
    next(err);
  }
});

// 6. Media & Cloudinary Video Management
adminRouter.get('/media/config', (_req, res) => {
  sendSuccess(res, {
    cloudinaryConfigured: env.isCloudinaryConfigured,
    requiredEnvVars: [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ],
  });
});

adminRouter.get('/media', async (_req, res, next) => {
  try {
    const assets = await MediaAssetModel.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    sendSuccess(res, {
      assets: assets.map((a) => ({
        id: String(a._id),
        provider: a.provider,
        assetId: a.assetId,
        publicId: a.publicId,
        url: a.url,
        thumbnailUrl: a.thumbnailUrl,
        title: a.title,
        durationSeconds: a.durationSeconds,
        mimeType: a.mimeType,
        bytes: a.bytes,
        createdAt: a.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/media/upload',
  upload.single('video'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError(400, 'FILE_REQUIRED', 'يرجى اختيار ملف فيديو للرفع');
      }

      const title =
        typeof req.body.title === 'string' && req.body.title.trim()
          ? req.body.title.trim()
          : req.file.originalname;

      const uploaded = await uploadVideoBufferToCloudinary(
        req.file.buffer,
        req.file.originalname,
      );

      const asset = await MediaAssetModel.create({
        provider: 'cloudinary',
        assetId: uploaded.assetId,
        publicId: uploaded.publicId,
        url: uploaded.url,
        thumbnailUrl: uploaded.thumbnailUrl,
        title,
        durationSeconds: uploaded.durationSeconds,
        mimeType: req.file.mimetype,
        bytes: uploaded.bytes,
        uploadedBy: req.user!._id,
      });

      if (typeof req.body.lessonId === 'string' && req.body.lessonId.trim()) {
        await LessonContentModel.findOneAndUpdate(
          { lessonId: req.body.lessonId.trim() },
          {
            $set: {
              videoAsset: {
                provider: 'cloudinary',
                assetId: asset.assetId,
                publicId: asset.publicId,
                url: asset.url,
                thumbnailUrl: asset.thumbnailUrl,
                title: asset.title,
                durationSeconds: asset.durationSeconds,
                hasCaptions: false,
              },
            },
          },
          { upsert: true },
        );
      }

      await recordAuditLog({
        adminId: req.user!._id,
        action: 'UPLOAD_VIDEO',
        entityType: 'mediaAsset',
        entityId: String(asset._id),
        metadata: { title: asset.title, provider: 'cloudinary' },
      });

      sendSuccess(res, { asset }, 201);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post('/media/external', async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(1).max(200),
      url: z.string().trim().url('رابط الفيديو غير صحيح'),
      thumbnailUrl: z
        .string()
        .trim()
        .url()
        .nullable()
        .optional()
        .or(z.literal('').transform(() => null)),
      durationSeconds: z.coerce.number().min(0).max(36000).default(0),
      hasCaptions: z.boolean().default(false),
      lessonId: z.string().trim().optional(),
    });

    const body = schema.parse(req.body);

    const asset = await MediaAssetModel.create({
      provider: 'external',
      assetId: `ext-${Date.now()}`,
      publicId: null,
      url: body.url,
      thumbnailUrl: body.thumbnailUrl ?? null,
      title: body.title,
      durationSeconds: body.durationSeconds,
      mimeType: 'video/mp4',
      bytes: 0,
      uploadedBy: req.user!._id,
    });

    if (body.lessonId) {
      await LessonContentModel.findOneAndUpdate(
        { lessonId: body.lessonId },
        {
          $set: {
            videoAsset: {
              provider: 'external',
              assetId: asset.assetId,
              publicId: null,
              url: body.url,
              thumbnailUrl: body.thumbnailUrl ?? null,
              title: body.title,
              durationSeconds: body.durationSeconds,
              hasCaptions: body.hasCaptions,
            },
          },
        },
        { upsert: true },
      );
    }

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'ATTACH_EXTERNAL_VIDEO',
      entityType: 'mediaAsset',
      entityId: String(asset._id),
      metadata: { title: body.title },
    });

    sendSuccess(res, { asset }, 201);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/media/:assetId', async (req, res, next) => {
  try {
    const asset = await MediaAssetModel.findByIdAndDelete(req.params.assetId);
    if (!asset) {
      throw new AppError(404, 'MEDIA_NOT_FOUND', 'ملف الفيديو غير موجود');
    }

    if (asset.provider === 'cloudinary' && asset.publicId) {
      await deleteVideoFromCloudinary(asset.publicId);
    }

    await LessonContentModel.updateMany(
      { 'videoAsset.assetId': asset.assetId },
      {
        $set: {
          videoAsset: {
            provider: 'none',
            hasCaptions: false,
            durationSeconds: 0,
          },
        },
      },
    );

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'DELETE_VIDEO',
      entityType: 'mediaAsset',
      entityId: String(asset._id),
      metadata: { title: asset.title },
    });

    sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

// 7. Capstone Projects Management
adminRouter.get('/projects', async (_req, res, next) => {
  try {
    const projects = await ProjectModel.find().sort({ order: 1 }).lean();
    sendSuccess(res, {
      projects: projects.map((p) => ({
        id: String(p._id),
        itemNumber: p.itemNumber,
        order: p.order,
        title: p.title,
        slug: p.slug,
        description: p.description,
        goalAr: p.goalAr,
        skills: p.skills,
        requirements: p.requirements,
        suggestedSteps: p.suggestedSteps,
        acceptanceCriteria: p.acceptanceCriteria,
        status: p.status,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/projects', async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(2).max(160),
      slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9-]+$/),
      description: z.string().trim().min(2).max(2000),
      goalAr: z.string().trim().min(2).max(2000),
      skills: z.array(z.string()).default([]),
      requirements: z.array(z.string()).default([]),
      suggestedSteps: z.array(z.string()).default([]),
      acceptanceCriteria: z.array(z.string()).default([]),
      status: contentStatusSchema.default('draft'),
    });
    const body = schema.parse(req.body);
    const existing = await ProjectModel.findOne({ slug: body.slug });
    if (existing) {
      throw new AppError(409, 'SLUG_EXISTS', 'يوجد مشروع بنفس الـ slug');
    }
    const maxOrderDoc = await ProjectModel.findOne().sort({ order: -1 }).lean();
    const nextOrder = (maxOrderDoc?.order ?? 0) + 1;
    const project = await ProjectModel.create({
      ...body,
      order: nextOrder,
      itemNumber: 56 + nextOrder,
    });
    await recordAuditLog({
      adminId: req.user!._id,
      action: 'CREATE_PROJECT',
      entityType: 'project',
      entityId: String(project._id),
      metadata: { title: project.title },
    });
    sendSuccess(res, { project }, 201);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/projects/:projectId', async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(2).max(160).optional(),
      description: z.string().trim().min(2).max(2000).optional(),
      goalAr: z.string().trim().min(2).max(2000).optional(),
      skills: z.array(z.string()).optional(),
      requirements: z.array(z.string()).optional(),
      suggestedSteps: z.array(z.string()).optional(),
      acceptanceCriteria: z.array(z.string()).optional(),
      status: contentStatusSchema.optional(),
    });
    const body = schema.parse(req.body);
    const project = await ProjectModel.findByIdAndUpdate(
      req.params.projectId,
      { $set: body },
      { returnDocument: 'after', runValidators: true },
    );
    if (!project) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'المشروع غير موجود');
    }

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'UPDATE_PROJECT',
      entityType: 'project',
      entityId: String(project._id),
      metadata: { title: project.title, status: project.status },
    });

    sendSuccess(res, { project });
  } catch (err) {
    next(err);
  }
});

// 8. Students Management
adminRouter.get('/students', async (req, res, next) => {
  try {
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 25) || 25));
    const filter: Record<string, unknown> = { role: 'student' };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const [students, totalStudents, totalPublishedLessons, progressRows, attemptsRows] =
      await Promise.all([
        UserModel.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        UserModel.countDocuments(filter),
        LessonModel.countDocuments({ status: 'published' }),
        ProgressModel.find({ status: 'completed' }).lean(),
        QuizAttemptModel.find().lean(),
      ]);

    const completedByUser = new Map<string, number>();
    for (const row of progressRows) {
      const k = String(row.userId);
      completedByUser.set(k, (completedByUser.get(k) ?? 0) + 1);
    }

    const attemptsByUser = new Map<string, number>();
    for (const att of attemptsRows) {
      const k = String(att.userId);
      attemptsByUser.set(k, (attemptsByUser.get(k) ?? 0) + 1);
    }

    sendSuccess(res, {
      students: students.map((s) => ({
        id: String(s._id),
        name: s.name,
        email: s.email,
        status: s.status,
        lastLessonSlug: s.lastLessonSlug,
        lastLoginAt: s.lastLoginAt,
        createdAt: s.createdAt,
        completedLessons: completedByUser.get(String(s._id)) ?? 0,
        totalLessons: totalPublishedLessons,
        quizAttemptsCount: attemptsByUser.get(String(s._id)) ?? 0,
      })),
      pagination: {
        page,
        limit,
        total: totalStudents,
        totalPages: Math.max(1, Math.ceil(totalStudents / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/students/:studentId', async (req, res, next) => {
  try {
    const student = await UserModel.findOne({
      _id: req.params.studentId,
      role: 'student',
    }).lean();

    if (!student) {
      throw new AppError(404, 'STUDENT_NOT_FOUND', 'الطالب غير موجود');
    }

    const [progressRows, attempts, allLessons] = await Promise.all([
      ProgressModel.find({ userId: student._id }).lean(),
      QuizAttemptModel.find({ userId: student._id })
        .sort({ submittedAt: -1 })
        .limit(20)
        .lean(),
      LessonModel.find().lean(),
    ]);

    const lessonMap = new Map(allLessons.map((l) => [String(l._id), l]));

    sendSuccess(res, {
      student: {
        id: String(student._id),
        name: student.name,
        email: student.email,
        status: student.status,
        lastLessonSlug: student.lastLessonSlug,
        lastLoginAt: student.lastLoginAt,
        createdAt: student.createdAt,
      },
      progress: progressRows.map((p) => {
        const l = lessonMap.get(String(p.lessonId));
        return {
          lessonId: String(p.lessonId),
          lessonTitle: l?.title ?? 'درس',
          lessonSlug: l?.slug ?? '',
          status: p.status,
          completedExercisesCount: p.completedExercises?.length ?? 0,
          quizPassed: p.quizPassed,
          completedAt: p.completedAt,
        };
      }),
      recentAttempts: attempts.map((a) => {
        const l = lessonMap.get(String(a.lessonId));
        return {
          id: String(a._id),
          lessonTitle: l?.title ?? 'درس',
          score: a.score,
          passed: a.passed,
          submittedAt: a.submittedAt,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/students/:studentId/status', async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['active', 'disabled']),
    });
    const { status } = schema.parse(req.body);
    const updateOps =
      status === 'disabled'
        ? { $set: { status }, $inc: { tokenVersion: 1 } }
        : { $set: { status } };

    const student = await UserModel.findOneAndUpdate(
      { _id: req.params.studentId, role: 'student' },
      updateOps,
      { returnDocument: 'after' },
    );

    if (!student) {
      throw new AppError(404, 'STUDENT_NOT_FOUND', 'الطالب غير موجود');
    }

    if (status === 'disabled') {
      await RefreshTokenModel.updateMany(
        { userId: student._id, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    }

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'UPDATE_STUDENT_STATUS',
      entityType: 'user',
      entityId: String(student._id),
      metadata: { status },
    });

    sendSuccess(res, {
      student: {
        id: String(student._id),
        name: student.name,
        email: student.email,
        status: student.status,
      },
    });
  } catch (err) {
    next(err);
  }
});

// 9. Platform Contact & WhatsApp Settings
const optionalPhoneSchema = z
  .string()
  .trim()
  .max(32)
  .default('')
  .transform((val, ctx) => {
    if (!val) return '';
    try {
      return normalizePhoneNumber(val);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : 'رقم الهاتف غير صالح',
      });
      return z.NEVER;
    }
  });

const optionalUrlSchema = z
  .string()
  .trim()
  .max(300)
  .optional()
  .or(z.literal(''))
  .transform((v) => (v ? v.trim() : ''))
  .refine(
    (v) => !v || /^https?:\/\/.+/.test(v),
    'يجب أن يبدأ الرابط بـ http:// أو https://',
  );

const contactSettingsSchema = z.object({
  contactPhone: optionalPhoneSchema,
  whatsappNumber: optionalPhoneSchema,
  contactEmail: z
    .string()
    .trim()
    .max(160)
    .default('')
    .refine(
      (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      'صيغة البريد الإلكتروني غير صحيحة',
    ),
  whatsappDefaultMessage: z.string().trim().max(300).default(''),
  socialLinks: z
    .object({
      github: optionalUrlSchema,
      youtube: optionalUrlSchema,
      linkedin: optionalUrlSchema,
    })
    .default({ github: '', youtube: '', linkedin: '' }),
});

adminRouter.get('/settings/contact', async (_req, res, next) => {
  try {
    const [settingsDoc, messages] = await Promise.all([
      SiteSettingsModel.findOne({ key: 'default' }).lean(),
      ContactMessageModel.find().sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    const whatsappNumber = settingsDoc?.whatsappNumber ?? '';
    const whatsappDefaultMessage = settingsDoc?.whatsappDefaultMessage ?? '';

    sendSuccess(res, {
      settings: {
        contactPhone: settingsDoc?.contactPhone ?? '',
        whatsappNumber,
        whatsappUrl: buildWhatsAppUrl(whatsappNumber, whatsappDefaultMessage),
        contactEmail: settingsDoc?.contactEmail ?? '',
        whatsappDefaultMessage,
        socialLinks: settingsDoc?.socialLinks ?? {},
        updatedAt: settingsDoc?.updatedAt ?? null,
      },
      messages: messages.map((m) => ({
        id: String(m._id),
        name: m.name,
        email: m.email,
        phone: m.phone ?? '',
        subject: m.subject,
        message: m.message,
        status: m.status,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/settings/contact', async (req, res, next) => {
  try {
    const body = contactSettingsSchema.parse(req.body);

    const updated = await SiteSettingsModel.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          key: 'default',
          contactPhone: body.contactPhone,
          whatsappNumber: body.whatsappNumber,
          contactEmail: body.contactEmail,
          whatsappDefaultMessage: body.whatsappDefaultMessage,
          socialLinks: body.socialLinks,
          updatedBy: req.user!._id,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );

    await recordAuditLog({
      adminId: req.user!._id,
      action: 'UPDATE_CONTACT_SETTINGS',
      entityType: 'siteSettings',
      entityId: String(updated._id),
      metadata: {
        hasPhone: Boolean(updated.contactPhone),
        hasWhatsapp: Boolean(updated.whatsappNumber),
        hasEmail: Boolean(updated.contactEmail),
      },
    });

    sendSuccess(res, {
      settings: {
        contactPhone: updated.contactPhone,
        whatsappNumber: updated.whatsappNumber,
        whatsappUrl: buildWhatsAppUrl(
          updated.whatsappNumber,
          updated.whatsappDefaultMessage,
        ),
        isWhatsappConfigured: Boolean(updated.whatsappNumber),
        contactEmail: updated.contactEmail,
        whatsappDefaultMessage: updated.whatsappDefaultMessage,
        socialLinks: updated.socialLinks ?? {},
        updatedAt: updated.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/contact-messages/:messageId', async (req, res, next) => {
  try {
    const { status } = z
      .object({ status: z.enum(['new', 'reviewed']) })
      .parse(req.body);
    const updated = await ContactMessageModel.findByIdAndUpdate(
      req.params.messageId,
      { $set: { status } },
      { returnDocument: 'after' },
    );
    if (!updated) {
      throw new AppError(404, 'MESSAGE_NOT_FOUND', 'الرسالة غير موجودة');
    }
    sendSuccess(res, {
      message: {
        id: String(updated._id),
        status: updated.status,
      },
    });
  } catch (err) {
    next(err);
  }
});
