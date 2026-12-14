import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { LessonModel } from '../models/Lesson.js';
import { LessonContentModel } from '../models/LessonContent.js';
import { ProgressModel } from '../models/Progress.js';
import { ProjectModel } from '../models/Project.js';
import { QuizModel } from '../models/Quiz.js';
import { TrackModel } from '../models/Track.js';
import { UnitModel } from '../models/Unit.js';
import { UserModel } from '../models/User.js';
import { SEED_FUNCTIONS_UNITS, SEED_TRACKS } from './functionsTrackSeed.js';
import { SEED_PROJECTS, SEED_UNITS } from './seedData.js';

export async function runSeed(): Promise<void> {
  for (const trackSeed of SEED_TRACKS) {
    await TrackModel.findOneAndUpdate(
      { slug: trackSeed.slug },
      { $setOnInsert: trackSeed },
      { upsert: true, returnDocument: 'after' },
    );
  }

  let lessonCounter = 0;
  const seededLessonIds: Array<{ id: string; lessonNumber: number; slug: string }> =
    [];

  for (const unitSeed of SEED_UNITS) {
    const unit = await UnitModel.findOneAndUpdate(
      { slug: unitSeed.slug },
      {
        $setOnInsert: {
          trackSlug: 'cpp-core',
          title: unitSeed.title,
          slug: unitSeed.slug,
          description: unitSeed.description,
          order: unitSeed.order,
          status: 'published',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    let lessonOrder = 0;
    for (const lessonSeed of unitSeed.lessons) {
      lessonCounter += 1;
      lessonOrder += 1;

      const lesson = await LessonModel.findOneAndUpdate(
        { slug: lessonSeed.slug },
        {
          $setOnInsert: {
            trackSlug: 'cpp-core',
            unitId: unit._id,
            title: lessonSeed.title,
            shortTitle: lessonSeed.shortTitle ?? lessonSeed.title,
            slug: lessonSeed.slug,
            lessonNumber: lessonCounter,
            order: lessonOrder,
            estimatedDuration: lessonSeed.estimatedDuration ?? 5,
            contentTags: lessonSeed.contentTags ?? 'فيديو، أنيميشن',
            objectives: [
              `فهم مفهوم ${lessonSeed.title} في C++`,
              `تطبيق أمثلة عملية على ${lessonSeed.title}`,
            ],
            completionPolicy: 'manual',
            status: 'published',
          },
        },
        { upsert: true, returnDocument: 'after' },
      );

      seededLessonIds.push({
        id: String(lesson._id),
        lessonNumber: lesson.lessonNumber,
        slug: lesson.slug,
      });

      const defaultSections = lessonSeed.sections ?? [
        {
          id: `${lesson.slug}-intro`,
          headingAr: `نظرة عامة على ${lessonSeed.title}`,
          bodyAr: `في هذا الدرس من وحدة ${unitSeed.title} سنتعرف على مفهوم ${lessonSeed.title} في لغة C++ وكيفية استخدامه عملياً بشكل آمن وواضح.`,
          codeExample: {
            title: `مثال عملي: ${lessonSeed.title}`,
            code:
              lessonSeed.starterCode ??
              `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "${lessonSeed.title}" << endl;\n    return 0;\n}`,
            standard: 'C++17',
          },
        },
      ];

      await LessonContentModel.findOneAndUpdate(
        { lessonId: lesson._id },
        {
          $setOnInsert: {
            lessonId: lesson._id,
            sections: defaultSections,
            videoAsset: {
              provider: 'none',
              hasCaptions: false,
              durationSeconds: 240,
              title: `شرح ${lessonSeed.title}`,
            },
            animationBlocks: lessonSeed.animationBlocks ?? [],
            codeExamples: [
              {
                id: `${lesson.slug}-ex-1`,
                title: `مثال ${lessonSeed.title}`,
                code:
                  lessonSeed.starterCode ??
                  `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "${lessonSeed.title}" << endl;\n    return 0;\n}`,
                standard: 'C++17',
              },
            ],
            starterCode:
              lessonSeed.starterCode ??
              `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Testing ${lessonSeed.title}" << endl;\n    return 0;\n}`,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );

      if (lessonSeed.quiz) {
        await QuizModel.findOneAndUpdate(
          { lessonId: lesson._id },
          {
            $setOnInsert: {
              lessonId: lesson._id,
              title: lessonSeed.quiz.title,
              passingScore: lessonSeed.quiz.passingScore,
              attemptsAllowed: null,
              status: 'published',
              questions: lessonSeed.quiz.questions,
            },
          },
          { upsert: true, returnDocument: 'after' },
        );
      }
    }
  }

  for (const fnUnitSeed of SEED_FUNCTIONS_UNITS) {
    const fnUnit = await UnitModel.findOneAndUpdate(
      { slug: fnUnitSeed.slug },
      {
        $setOnInsert: {
          trackSlug: fnUnitSeed.trackSlug,
          title: fnUnitSeed.title,
          slug: fnUnitSeed.slug,
          description: fnUnitSeed.description,
          order: fnUnitSeed.order,
          status: 'published',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    for (const fnLesson of fnUnitSeed.lessons) {
      const lesson = await LessonModel.findOneAndUpdate(
        { slug: fnLesson.slug },
        {
          $setOnInsert: {
            trackSlug: fnUnitSeed.trackSlug,
            unitId: fnUnit._id,
            title: fnLesson.title,
            shortTitle: fnLesson.shortTitle,
            slug: fnLesson.slug,
            lessonNumber: fnLesson.lessonNumber,
            order: fnLesson.order,
            estimatedDuration: fnLesson.estimatedDuration,
            contentTags: fnLesson.contentTags,
            objectives: fnLesson.objectives,
            completionPolicy: 'practice_and_gate',
            requiredPracticeCount: fnLesson.requiredPracticeCount,
            status: 'published',
          },
        },
        { upsert: true, returnDocument: 'after' },
      );

      await LessonContentModel.findOneAndUpdate(
        { lessonId: lesson._id },
        {
          $setOnInsert: {
            lessonId: lesson._id,
            sections: fnLesson.sections,
            videoAsset: {
              provider: 'none',
              hasCaptions: false,
              durationSeconds: 0,
              title: `شرح ${fnLesson.title}`,
            },
            animationBlocks: fnLesson.animationBlocks,
            codeExamples: [],
            practiceExercises: fnLesson.practiceExercises,
            starterCode: fnLesson.starterCode,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );

      await QuizModel.findOneAndUpdate(
        { lessonId: lesson._id },
        {
          $setOnInsert: {
            lessonId: lesson._id,
            title: fnLesson.quiz.title,
            passingScore: fnLesson.quiz.passingScore,
            attemptsAllowed: null,
            status: 'published',
            questions: fnLesson.quiz.questions,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );
    }
  }

  for (const projSeed of SEED_PROJECTS) {
    await ProjectModel.findOneAndUpdate(
      { slug: projSeed.slug },
      { $setOnInsert: projSeed },
      { upsert: true, returnDocument: 'after' },
    );
  }

  // Seed default development accounts only in non-production, or explicit secure admin in production
  if (env.NODE_ENV === 'production') {
    if (
      env.SEED_ADMIN_EMAIL &&
      env.SEED_ADMIN_PASSWORD &&
      !env.SEED_ADMIN_PASSWORD.startsWith('replace-') &&
      env.SEED_ADMIN_PASSWORD !== 'Admin123!' &&
      env.SEED_ADMIN_PASSWORD.length >= 12
    ) {
      const existingAdmin = await UserModel.findOne({ email: env.SEED_ADMIN_EMAIL });
      if (!existingAdmin) {
        await UserModel.create({
          name: 'مدير المنصة',
          email: env.SEED_ADMIN_EMAIL,
          passwordHash: await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12),
          role: 'admin',
          status: 'active',
        });
        console.info(`[seed] Created production admin account: ${env.SEED_ADMIN_EMAIL}`);
      }
    }
  } else {
    const adminEmail = env.SEED_ADMIN_EMAIL ?? 'admin@cpp-learn.local';
    const adminPassword = env.SEED_ADMIN_PASSWORD ?? 'Admin123!';

    const existingAdmin = await UserModel.findOne({ email: adminEmail });
    if (!existingAdmin) {
      await UserModel.create({
        name: 'مدير المنصة',
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 12),
        role: 'admin',
        status: 'active',
      });
      console.info(`[seed] Created admin account: ${adminEmail}`);
    }
  }

  if (env.NODE_ENV !== 'production') {
    const studentEmail = 'student@cpp-learn.local';
    let student = await UserModel.findOne({ email: studentEmail });
    if (!student) {
      student = await UserModel.create({
        name: 'طالب تجريبي',
        email: studentEmail,
        passwordHash: await bcrypt.hash('Student123!', 12),
        role: 'student',
        status: 'active',
        lastLessonSlug: 'pointers',
      });

      // Seed 28 completed lessons matching the SRS reference progress (28 / 56)
      const first28 = seededLessonIds.filter((l) => l.lessonNumber <= 28);
      await ProgressModel.insertMany(
        first28.map((l) => ({
          userId: student!._id,
          lessonId: l.id,
          status: 'completed',
          completedAt: new Date(),
        })),
      );
      console.info(
        `[seed] Created demo student (${studentEmail}) with 28/56 completed lessons.`,
      );
    }
  }

  // Ensure legacy Core units/lessons created prior to multi-track support receive trackSlug: 'cpp-core'
  await Promise.all([
    UnitModel.updateMany(
      { $or: [{ trackSlug: { $exists: false } }, { trackSlug: null }] },
      { $set: { trackSlug: 'cpp-core' } },
    ),
    LessonModel.updateMany(
      { $or: [{ trackSlug: { $exists: false } }, { trackSlug: null }] },
      { $set: { trackSlug: 'cpp-core' } },
    ),
  ]);

  console.info(
    `[seed] Completed: ${SEED_TRACKS.length} tracks, ${SEED_UNITS.length + SEED_FUNCTIONS_UNITS.length} units, ${seededLessonIds.length + SEED_FUNCTIONS_UNITS.reduce((acc, u) => acc + u.lessons.length, 0)} lessons, ${SEED_PROJECTS.length} capstone projects.`,
  );
}

async function main() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('[seed] Cannot run seed without an active MongoDB connection.');
    process.exit(1);
  }
  await runSeed();
  await disconnectDatabase();
}

const isDirectRun = process.argv[1]?.includes('runSeed');
if (isDirectRun) {
  main().catch((err) => {
    console.error('[seed] Failed:', err);
    process.exit(1);
  });
}
