import { z } from 'zod';

export const contentStatusSchema = z.enum(['draft', 'published', 'archived']);
export const completionPolicySchema = z.enum([
  'manual',
  'video_or_manual',
  'quiz_required',
  'practice_and_gate',
]);

export const practiceTestCaseSchema = z.object({
  id: z.string().trim().min(1).max(60),
  descriptionAr: z.string().trim().min(1).max(300),
  harnessCode: z.string().min(1).max(8000),
  expectedStdout: z.string().max(4000),
  isHidden: z.boolean().default(false),
});

export const problemSourceRefSchema = z.object({
  sourceTrack: z.enum(['Basics', 'Loops', 'Functions']),
  sourceLesson: z.string().trim().min(1).max(160),
  sourceProblem: z.string().trim().min(1).max(200),
  adaptationType: z.enum(['adapted', 'extended', 'supporting_trace']),
});

export const practiceExerciseSchema = z.object({
  id: z.string().trim().min(1).max(80),
  titleEn: z.string().trim().min(1).max(160),
  titleAr: z.string().trim().min(1).max(160),
  promptAr: z.string().trim().min(1).max(3000),
  difficulty: z.enum(['trace', 'easy', 'fix_bug', 'function', 'challenge']),
  kind: z.enum(['trace', 'fix_bug', 'function_code']),
  order: z.coerce.number().int().min(1).default(1),
  functionSignature: z.string().trim().max(200).optional(),
  starterCode: z.string().min(1).max(12000),
  expectedStdout: z.string().max(4000).optional(),
  explanationAr: z.string().trim().min(1).max(2000),
  sampleCalls: z
    .array(
      z.object({
        input: z.string().trim().max(300),
        expected: z.string().trim().max(300),
      }),
    )
    .optional(),
  edgeCasesAr: z.array(z.string().trim().max(300)).optional(),
  testCases: z.array(practiceTestCaseSchema).optional(),
  sourceRef: problemSourceRefSchema.optional(),
});

export const memoryCellSchema = z.object({
  id: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(40),
  address: z.string().trim().min(1).max(32),
  value: z.string().max(80).nullable(),
  type: z.enum(['value', 'pointer']),
  highlight: z.enum(['none', 'active', 'mutated', 'target']).optional(),
  pointsToId: z.string().trim().max(40).optional(),
});

export const animationStepSchema = z.object({
  id: z.string().trim().min(1).max(40),
  captionAr: z.string().trim().min(1).max(600),
  highlightLine: z.number().int().min(0).max(200).nullable(),
  cells: z.array(memoryCellSchema).max(16),
});

export const animationBlockSchema = z.object({
  id: z.string().trim().min(1).max(60),
  type: z.enum(['memory_visualization', 'step_flow']),
  title: z.string().trim().min(1).max(100),
  code: z.string().min(1).max(4000),
  steps: z.array(animationStepSchema).min(1).max(30),
});

export const lessonSectionSchema = z.object({
  id: z.string().trim().min(1).max(60),
  headingAr: z.string().trim().min(1).max(200),
  bodyAr: z.string().trim().min(1).max(5000),
  codeExample: z
    .object({
      title: z.string().trim().min(1).max(200),
      code: z.string().min(1).max(6000),
      standard: z.string().trim().max(20).optional(),
    })
    .optional(),
});

export const videoAssetSchema = z.object({
  provider: z.enum(['cloudinary', 'external', 'none']).default('none'),
  assetId: z.string().trim().max(200).nullable().optional(),
  publicId: z.string().trim().max(250).nullable().optional(),
  url: z
    .string()
    .trim()
    .url('يجب إدخال رابط فيديو صحيح')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  thumbnailUrl: z
    .string()
    .trim()
    .url('يجب إدخال رابط صورة مصغرة صحيح')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  title: z.string().trim().max(200).optional(),
  durationSeconds: z.coerce.number().min(0).max(36000).optional(),
  captionsUrl: z.string().trim().nullable().optional(),
  hasCaptions: z.boolean().optional(),
});

export const quizOptionSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(400),
  isCodeOrValue: z.boolean().optional(),
});

export const quizQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(50),
    type: z.enum([
      'predict_output',
      'multiple_choice',
      'true_false',
      'fix_bug',
      'ordering',
      'short_answer',
      'function_code',
    ]),
    badgeAr: z.string().trim().min(1).max(60).default('تمرين'),
    headingAr: z.string().trim().min(1).max(200),
    promptAr: z.string().trim().min(1).max(1000),
    codeSnippet: z.string().max(4000).optional(),
    options: z.array(quizOptionSchema).default([]),
    correctOptionId: z.string().trim().optional(),
    correctOrder: z.array(z.string()).optional(),
    acceptedAnswers: z.array(z.string()).optional(),
    functionSignature: z.string().trim().max(200).optional(),
    starterCode: z.string().max(10000).optional(),
    testCases: z.array(practiceTestCaseSchema).optional(),
    isGateQuestion: z.boolean().optional(),
    relatedSectionId: z.string().trim().max(80).optional(),
    explanationAr: z.string().trim().min(1).max(2000),
    points: z.coerce.number().int().min(1).max(100).default(10),
    difficulty: z.enum(['easy', 'medium', 'hard']).default('easy'),
    order: z.coerce.number().int().min(1).default(1),
  })
  .superRefine((q, ctx) => {
    if (
      q.type === 'predict_output' ||
      q.type === 'multiple_choice' ||
      q.type === 'true_false' ||
      q.type === 'fix_bug'
    ) {
      if (q.options.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'يجب توفير خيارين على الأقل للأسئلة الاختيارية',
        });
      }
      if (
        !q.correctOptionId ||
        !q.options.some((opt) => opt.id === q.correctOptionId)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'يجب تحديد إجابة صحيحة واحدة على الأقل موجودة ضمن الخيارات',
        });
      }
    }
    if (q.type === 'ordering' && (!q.correctOrder || q.correctOrder.length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'يجب تحديد الترتيب الصحيح لعنصرين على الأقل',
      });
    }
    if (
      q.type === 'short_answer' &&
      (!q.acceptedAnswers || q.acceptedAnswers.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'يجب إضافة إجابة نموذجية مقبولة واحدة على الأقل',
      });
    }
    if (
      q.type === 'function_code' &&
      (!q.testCases || q.testCases.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'يجب توفير حالة اختبار واحدة على الأقل لأسئلة كتابة الدوال',
      });
    }
  });

export const unitCreateSchema = z.object({
  trackSlug: z.string().trim().min(2).max(80).default('cpp-core'),
  title: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(1000).default(''),
  order: z.coerce.number().int().min(1),
  thumbnailUrl: z.string().trim().url().nullable().optional(),
  status: contentStatusSchema.default('draft'),
});

export const unitUpdateSchema = unitCreateSchema.partial();

export const lessonCreateSchema = z.object({
  trackSlug: z.string().trim().min(2).max(80).default('cpp-core'),
  unitId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(160),
  shortTitle: z.string().trim().max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/),
  lessonNumber: z.coerce.number().int().min(1).optional(),
  order: z.coerce.number().int().min(1),
  estimatedDuration: z.coerce.number().int().min(1).max(180).default(5),
  contentTags: z.string().trim().max(100).default('فيديو، أنيميشن'),
  objectives: z.array(z.string().trim()).default([]),
  prerequisites: z.array(z.string().trim()).default([]),
  completionPolicy: completionPolicySchema.default('manual'),
  requiredPracticeCount: z.coerce.number().int().min(0).max(30).default(0),
  status: contentStatusSchema.default('draft'),
});

export const lessonUpdateSchema = lessonCreateSchema.partial();

export const lessonContentUpdateSchema = z.object({
  sections: z.array(lessonSectionSchema).default([]),
  videoAsset: videoAssetSchema.optional(),
  animationBlocks: z.array(animationBlockSchema).default([]),
  codeExamples: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        title: z.string().trim().min(1),
        description: z.string().trim().optional(),
        code: z.string().min(1),
        standard: z.string().trim().default('C++17'),
      }),
    )
    .default([]),
  practiceExercises: z.array(practiceExerciseSchema).default([]),
  starterCode: z.string().max(15000).optional(),
});

export const quizUpsertSchema = z.object({
  title: z.string().trim().min(2).max(160),
  passingScore: z.coerce.number().int().min(0).max(100).default(60),
  attemptsAllowed: z.coerce.number().int().min(1).nullable().default(null),
  status: contentStatusSchema.default('published'),
  questions: z.array(quizQuestionSchema).min(1),
});

export const progressPatchSchema = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed']).optional(),
  lastPositionSeconds: z.coerce.number().min(0).max(86400).optional(),
  videoCompleted: z.boolean().optional(),
  markComplete: z.boolean().optional(),
});

export const codeExecuteSchema = z.object({
  sourceCode: z.string().trim().min(1, 'الكود فارغ').max(16000),
  stdin: z.string().max(4000).default(''),
  lessonId: z.string().trim().optional(),
});
