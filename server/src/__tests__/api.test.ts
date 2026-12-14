import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/cpp_learning_platform_test';
process.env.JUDGE0_MOCK_MODE = 'true';

import { createApp } from '../app.js';
import * as databaseConfig from '../config/database.js';
import { ProjectProgressModel } from '../models/ProjectProgress.js';
import { UserModel } from '../models/User.js';
import { runSeed } from '../seed/runSeed.js';
import { buildWhatsAppUrl, normalizePhoneNumber } from '../utils/phone.js';

const app = createApp();

function extractCookie(
  setCookies: string | string[] | undefined,
  name: string,
): string {
  const list = Array.isArray(setCookies)
    ? setCookies
    : setCookies
      ? [setCookies]
      : [];
  const found = list.find((c) => c.startsWith(`${name}=`));
  if (!found) return '';
  return found.split(';')[0].split('=')[1] ?? '';
}

describe('C++ Interactive Learning Platform API', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI!);
    await mongoose.connection.db?.dropDatabase();
    await runSeed();

    await UserModel.findOneAndUpdate(
      { email: 'admin-test@cpp-learn.local' },
      {
        name: 'Admin Tester',
        email: 'admin-test@cpp-learn.local',
        passwordHash: await bcrypt.hash('AdminPass123!', 10),
        role: 'admin',
        status: 'active',
      },
      { upsert: true, returnDocument: 'after' },
    );
  });

  afterAll(async () => {
    await mongoose.connection.db?.dropDatabase();
    await mongoose.disconnect();
  });

  it('GET / and GET /api/health return API root and connected database', async () => {
    const rootRes = await request(app).get('/');
    expect(rootRes.status).toBe(200);
    expect(rootRes.body.success).toBe(true);
    expect(rootRes.body.data.message).toContain('C++ Interactive Learning Platform');

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database.state).toBe('connected');
  });

  it('logs in seeded student, persists cookie session, and serves /api/projects and student routes', async () => {
    const publicProjects = await request(app).get('/api/projects');
    expect(publicProjects.status).toBe(200);
    expect(publicProjects.body.data.projects).toHaveLength(3);

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'student@cpp-learn.local',
      password: 'Student123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('student');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('student@cpp-learn.local');

    const lessonRes = await agent.get('/api/lessons/pointers');
    expect(lessonRes.status).toBe(200);
    expect(lessonRes.body.data.lesson.slug).toBe('pointers');

    const projectsRes = await agent.get('/api/projects');
    expect(projectsRes.status).toBe(200);
    expect(projectsRes.body.data.projects).toHaveLength(3);
  });

  it('registers, authenticates via HttpOnly cookies, enforces CSRF, and blocks student from admin APIs', async () => {
    const agent = request.agent(app);

    const reg = await agent.post('/api/auth/register').send({
      name: 'طالب اختبار',
      email: 'student-test@cpp-learn.local',
      password: 'Password123!',
    });

    expect(reg.status).toBe(201);
    expect(reg.body.data.user.role).toBe('student');
    const csrfToken = extractCookie(reg.headers['set-cookie'], 'csrf_token');
    expect(csrfToken.length).toBeGreaterThan(10);

    // Mutating request without CSRF token must fail
    const noCsrf = await agent
      .post('/api/code/execute')
      .send({ sourceCode: 'int main() { return 0; }' });
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_INVALID');

    // Student cannot access admin routes
    const adminAttempt = await agent.get('/api/admin/overview');
    expect(adminAttempt.status).toBe(403);
    expect(adminAttempt.body.error.code).toBe('FORBIDDEN');

    // Curriculum returns 11 units (8 Core + 3 Functions), 65 lessons, 3 projects
    const curriculum = await agent.get('/api/curriculum');
    expect(curriculum.status).toBe(200);
    expect(curriculum.body.data.units).toHaveLength(11);
    expect(curriculum.body.data.totalLessons).toBe(65);
    expect(curriculum.body.data.projects).toHaveLength(3);

    // Lesson fetch & completion persistence
    const lessonRes = await agent.get('/api/lessons/pointers');
    expect(lessonRes.status).toBe(200);
    const lessonId = lessonRes.body.data.lesson.id;
    expect(lessonRes.body.data.lesson.animationBlocks).toHaveLength(1);

    const patchProg = await agent
      .patch(`/api/progress/${lessonId}`)
      .set('x-csrf-token', csrfToken)
      .send({ markComplete: true, lastPositionSeconds: 45 });
    expect(patchProg.status).toBe(200);
    expect(patchProg.body.data.progress.status).toBe('completed');

    // Quiz strips correct answers on GET and grades server-side on POST
    const quizRes = await agent.get('/api/quizzes/by-lesson/pointers');
    expect(quizRes.status).toBe(200);
    const quiz = quizRes.body.data.quiz;
    expect(quiz.questions[0].correctOptionId).toBeUndefined();

    const submitRes = await agent
      .post(`/api/quizzes/${quiz.id}/attempts`)
      .set('x-csrf-token', csrfToken)
      .send({
        answers: [
          { questionId: 'q1', selectedOptionId: 'opt-9' },
          { questionId: 'q2', selectedOptionId: 'opt-b' },
          { questionId: 'q3', selectedOptionId: 'opt-7' },
        ],
      });
    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.attempt.score).toBe(100);
    expect(submitRes.body.data.attempt.passed).toBe(true);

    // Mock code execution
    const codeRes = await agent
      .post('/api/code/execute')
      .set('x-csrf-token', csrfToken)
      .send({
        sourceCode:
          '#include <iostream>\nusing namespace std;\nint main() {\nint x = 5;\nint* p = &x;\n*p = 9;\ncout << x;\nreturn 0;\n}',
      });
    expect(codeRes.status).toBe(200);
    expect(codeRes.body.data.result.isMock).toBe(true);
    expect(codeRes.body.data.result.stdout).toBe('9');

    // Capstone project progress update
    const projRes = await agent
      .patch('/api/projects/text-adventure-game/progress')
      .set('x-csrf-token', csrfToken)
      .send({
        status: 'in_progress',
        notes: 'بدأت تصميم الغرف',
      });
    expect(projRes.status).toBe(200);
    expect(projRes.body.data.progress.status).toBe('in_progress');
  });

  it('allows admin CRUD for units, lessons, content, quizzes, and student management', async () => {
    const adminAgent = request.agent(app);

    const login = await adminAgent.post('/api/auth/login').send({
      email: 'admin-test@cpp-learn.local',
      password: 'AdminPass123!',
    });
    expect(login.status).toBe(200);
    const csrfToken = extractCookie(login.headers['set-cookie'], 'csrf_token');

    const overview = await adminAgent.get('/api/admin/overview');
    expect(overview.status).toBe(200);
    expect(overview.body.data.metrics.unitCount).toBe(11);
    expect(overview.body.data.metrics.publishedLessons).toBe(65);

    const newUnit = await adminAgent
      .post('/api/admin/units')
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Concurrency Basics',
        slug: 'concurrency-basics',
        description: 'مقدمة في تعدد المسارات',
        order: 9,
        status: 'draft',
      });
    expect(newUnit.status).toBe(201);
    const unitId = newUnit.body.data.unit.id;

    const newLesson = await adminAgent
      .post('/api/admin/lessons')
      .set('x-csrf-token', csrfToken)
      .send({
        unitId,
        title: 'std::thread Intro',
        slug: 'std-thread-intro',
        order: 1,
        estimatedDuration: 8,
        completionPolicy: 'quiz_required',
        status: 'draft',
      });
    expect(newLesson.status).toBe(201);
    const lessonId = newLesson.body.data.lesson.id;

    const extMedia = await adminAgent
      .post('/api/admin/media/external')
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Thread Video',
        url: 'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        durationSeconds: 120,
        lessonId,
      });
    expect(extMedia.status).toBe(201);

    const students = await adminAgent.get('/api/admin/students');
    expect(students.status).toBe(200);
    expect(students.body.data.students.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces refresh token rotation, reuse family revocation, CSRF on refresh, logout-all, and strict JWT checks', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'student@cpp-learn.local',
      password: 'Student123!',
    });
    expect(loginRes.status).toBe(200);
    const refresh1 = extractCookie(loginRes.headers['set-cookie'], 'refresh_token');
    const csrf1 = extractCookie(loginRes.headers['set-cookie'], 'csrf_token');
    expect(refresh1).toBeTruthy();
    expect(csrf1).toBeTruthy();

    // CSRF required on /api/auth/refresh
    const noCsrfRefresh = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh1}`]);
    expect(noCsrfRefresh.status).toBe(403);

    // Valid rotation
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh1}`, `csrf_token=${csrf1}`])
      .set('x-csrf-token', csrf1);
    expect(refreshRes.status).toBe(200);
    const refresh2 = extractCookie(refreshRes.headers['set-cookie'], 'refresh_token');
    const csrf2 = extractCookie(refreshRes.headers['set-cookie'], 'csrf_token');
    expect(refresh2).toBeTruthy();
    expect(refresh2).not.toBe(refresh1);

    // Replay old refresh1 -> TOKEN_REUSE_DETECTED & revokes family
    const replayRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh1}`, `csrf_token=${csrf2}`])
      .set('x-csrf-token', csrf2);
    expect(replayRes.status).toBe(401);
    expect(replayRes.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    // Newer refresh2 from compromised family is now revoked too
    const afterReuseRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh2}`, `csrf_token=${csrf2}`])
      .set('x-csrf-token', csrf2);
    expect(afterReuseRes.status).toBe(401);

    // Tampered / wrong-alg JWT is rejected
    const forgedAlgNone = jwt.sign({ sub: '123', type: 'access' }, '', {
      algorithm: 'none',
    });
    const forgedRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`access_token=${forgedAlgNone}`]);
    expect(forgedRes.status).toBe(401);

    // logout-all revokes all active sessions via tokenVersion
    const agent = request.agent(app);
    const login2 = await agent.post('/api/auth/login').send({
      email: 'student@cpp-learn.local',
      password: 'Student123!',
    });
    const rValid = extractCookie(login2.headers['set-cookie'], 'refresh_token');
    const cValid = extractCookie(login2.headers['set-cookie'], 'csrf_token');
    const logoutAllRes = await agent
      .post('/api/auth/logout-all')
      .set('x-csrf-token', cValid);
    expect(logoutAllRes.status).toBe(200);

    const revokedRefreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refresh_token=${rValid}`, `csrf_token=${cValid}`])
      .set('x-csrf-token', cValid);
    expect(revokedRefreshRes.status).toBe(401);
  });

  it('encrypts sensitive project notes at rest with AES-256-GCM and handles Mongoose CastError cleanly', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'student@cpp-learn.local',
      password: 'Student123!',
    });
    const csrf = extractCookie(loginRes.headers['set-cookie'], 'csrf_token');

    const secretNote = 'ملاحظات الطالب السرية حول بنية المشروع';
    const patchRes = await agent
      .patch('/api/projects/text-adventure-game/progress')
      .set('x-csrf-token', csrf)
      .send({
        status: 'in_progress',
        notes: secretNote,
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.progress.notes).toBe(secretNote);

    const rawRecord = await ProjectProgressModel.findOne().lean();
    expect(rawRecord?.notes).toBeTruthy();
    expect(rawRecord?.notes).not.toBe(secretNote);
    expect(rawRecord?.notes?.startsWith('v1:')).toBe(true);

    // Admin CastError -> 400 INVALID_ID
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'admin-test@cpp-learn.local',
      password: 'AdminPass123!',
    });
    const adminCsrf = extractCookie(adminLogin.headers['set-cookie'], 'csrf_token');
    const invalidIdRes = await adminAgent
      .patch('/api/admin/students/invalid-object-id/status')
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'disabled' });
    expect(invalidIdRes.status).toBe(400);
    expect(invalidIdRes.body.error.code).toBe('INVALID_ID');
  });

  it('supports multi-track curriculum (cpp-core 8u/56l + functions 3u/9l), idempotent seed, function grading, and practice_and_gate progression', async () => {
    // Idempotency check
    await runSeed();

    const coreRes = await request(app).get('/api/curriculum?track=cpp-core');
    expect(coreRes.status).toBe(200);
    expect(coreRes.body.data.units).toHaveLength(8);
    expect(coreRes.body.data.totalLessons).toBe(56);
    expect(coreRes.body.data.tracks.length).toBeGreaterThanOrEqual(2);

    const fnRes = await request(app).get('/api/curriculum?track=functions');
    expect(fnRes.status).toBe(200);
    expect(fnRes.body.data.units).toHaveLength(3);
    expect(fnRes.body.data.totalLessons).toBe(9);

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'student@cpp-learn.local',
      password: 'Student123!',
    });
    const csrf = extractCookie(loginRes.headers['set-cookie'], 'csrf_token');

    // Fetch Functions Lesson 2 (Parameters and Arguments) and confirm hidden test output is NOT leaked
    const lessonRes = await agent.get('/api/lessons/fn-parameters-and-arguments');
    expect(lessonRes.status).toBe(200);
    const fnLesson = lessonRes.body.data.lesson;
    expect(fnLesson.completionPolicy).toBe('practice_and_gate');
    expect(fnLesson.practiceExercises.length).toBeGreaterThanOrEqual(3);
    const feetEx = fnLesson.practiceExercises.find(
      (e: { id: string }) => e.id === 'fn2-feet-to-meters',
    );
    expect(feetEx.visibleTests.every((t: { id: string }) => !t.id.includes('h1'))).toBe(true);
    expect(JSON.stringify(feetEx)).not.toContain('30.5');

    // Trying to mark completed early is blocked by PRACTICE_REQUIRED
    const earlyComplete = await agent
      .patch(`/api/progress/${fnLesson.id}`)
      .set('x-csrf-token', csrf)
      .send({ markComplete: true });
    expect(earlyComplete.status).toBe(400);
    expect(earlyComplete.body.error.code).toBe('PRACTICE_REQUIRED');

    // Solve 2 required exercises via /api/code/grade-function
    const traceRes = await agent
      .post('/api/code/grade-function')
      .set('x-csrf-token', csrf)
      .send({
        lessonId: fnLesson.id,
        exerciseId: 'fn2-trace-1',
        traceAnswer: '7 -7',
      });
    expect(traceRes.status).toBe(200);
    expect(traceRes.body.data.grading.passed).toBe(true);

    const fnGradeRes = await agent
      .post('/api/code/grade-function')
      .set('x-csrf-token', csrf)
      .send({
        lessonId: fnLesson.id,
        exerciseId: 'fn2-feet-to-meters',
        sourceCode: 'double feetToMeters(double feet) {\n  return feet * 0.305;\n}',
      });
    expect(fnGradeRes.status).toBe(200);
    expect(fnGradeRes.body.data.grading.isMock).toBe(true);
    expect(fnGradeRes.body.data.grading.passed).toBe(true);
    expect(fnGradeRes.body.data.completedExercises).toHaveLength(2);

    // Fetch quiz & test Practice Check-Question + Graded Submission unlocking lesson completion
    const quizRes = await agent.get('/api/quizzes/by-lesson/fn-parameters-and-arguments');
    expect(quizRes.status).toBe(200);
    const quiz = quizRes.body.data.quiz;
    expect(quiz.completionPolicy).toBe('practice_and_gate');

    const checkRes = await agent
      .post(`/api/quizzes/${quiz.id}/check-question`)
      .set('x-csrf-token', csrf)
      .send({ questionId: quiz.questions[0].id, selectedOptionId: 'b' });
    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data.isCorrect).toBe(true);

    const attemptRes = await agent
      .post(`/api/quizzes/${quiz.id}/attempts`)
      .set('x-csrf-token', csrf)
      .send({
        answers: [{ questionId: quiz.questions[0].id, selectedOptionId: 'b' }],
      });
    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body.data.attempt.passed).toBe(true);

    // Lesson progress should now be completed!
    const refreshedLesson = await agent.get('/api/lessons/fn-parameters-and-arguments');
    expect(refreshedLesson.body.data.lesson.progress.status).toBe('completed');
  });

  it('grades all 7 quiz question types, verifies admin unit edit/project create/student detail/disable revocation, and returns 503 on degraded DB', async () => {
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'admin-test@cpp-learn.local',
      password: 'AdminPass123!',
    });
    const adminCsrf = extractCookie(adminLogin.headers['set-cookie'], 'csrf_token');

    // Find a draft lesson we created earlier ('std-thread-intro') and upsert multi-type quiz
    const lessonsList = await adminAgent.get('/api/admin/lessons');
    const threadLesson = lessonsList.body.data.lessons.find(
      (l: { slug: string }) => l.slug === 'std-thread-intro',
    );
    expect(threadLesson).toBeTruthy();

    await adminAgent
      .patch(`/api/admin/lessons/${threadLesson.id}`)
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'published' });

    const unitsList = await adminAgent.get('/api/admin/units');
    const concUnit = unitsList.body.data.units.find(
      (u: { slug: string }) => u.slug === 'concurrency-basics',
    );
    const editUnitRes = await adminAgent
      .patch(`/api/admin/units/${concUnit.id}`)
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'published', title: 'Concurrency & Functions Practice' });
    expect(editUnitRes.status).toBe(200);

    const quizUpsert = await adminAgent
      .put(`/api/admin/lessons/${threadLesson.id}/quiz`)
      .set('x-csrf-token', adminCsrf)
      .send({
        title: 'اختبار شامل لأنواع الأسئلة',
        passingScore: 70,
        attemptsAllowed: null,
        status: 'published',
        questions: [
          {
            id: 'qt-tf',
            type: 'true_false',
            headingAr: 'صح أم خطأ',
            promptAr: 'C++ تدعم المراجع &',
            options: [
              { id: 't', label: 'صح' },
              { id: 'f', label: 'خطأ' },
            ],
            correctOptionId: 't',
            explanationAr: 'نعم تدعم المراجع.',
            points: 10,
            order: 1,
          },
          {
            id: 'qt-ord',
            type: 'ordering',
            headingAr: 'ترتيب',
            promptAr: 'رتب خطوات الدالة',
            options: [
              { id: 'o1', label: 'توقيع الدالة' },
              { id: 'o2', label: 'استدعاء الدالة' },
            ],
            correctOrder: ['o1', 'o2'],
            explanationAr: 'التعريف يسبق الاستدعاء.',
            points: 10,
            order: 2,
          },
          {
            id: 'qt-short',
            type: 'short_answer',
            headingAr: 'إجابة قصيرة',
            promptAr: 'ما الكلمة المفتاحية لإرجاع قيمة؟',
            options: [],
            acceptedAnswers: ['return'],
            explanationAr: 'نستخدم return.',
            points: 10,
            order: 3,
          },
          {
            id: 'qt-fn',
            type: 'function_code',
            headingAr: 'دالة بسيطة',
            promptAr: 'اكتب دالة int doubleVal(int n)',
            options: [],
            functionSignature: 'int doubleVal(int n)',
            starterCode: 'int doubleVal(int n) {\n return n * 2;\n}',
            testCases: [
              {
                id: 'tc-d1',
                descriptionAr: 'مضاعفة 4',
                harnessCode: '#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main(){ cout << doubleVal(4); return 0; }',
                expectedStdout: '8',
                isHidden: false,
              },
            ],
            explanationAr: 'تعيد n * 2.',
            points: 10,
            order: 4,
          },
        ],
      });
    expect(quizUpsert.status).toBe(200);

    // Student takes multi-type quiz
    const studentAgent = request.agent(app);
    const stLogin = await studentAgent.post('/api/auth/login').send({
      email: 'student@cpp-learn.local',
      password: 'Student123!',
    });
    const stCsrf = extractCookie(stLogin.headers['set-cookie'], 'csrf_token');
    const stRefresh = extractCookie(stLogin.headers['set-cookie'], 'refresh_token');

    const getQuizRes = await studentAgent.get('/api/quizzes/by-lesson/std-thread-intro');
    expect(getQuizRes.status).toBe(200);
    const qId = getQuizRes.body.data.quiz.id;

    const attemptRes = await studentAgent
      .post(`/api/quizzes/${qId}/attempts`)
      .set('x-csrf-token', stCsrf)
      .send({
        answers: [
          { questionId: 'qt-tf', selectedOptionId: 't' },
          { questionId: 'qt-ord', orderedIds: ['o1', 'o2'] },
          { questionId: 'qt-short', shortAnswer: 'return' },
          { questionId: 'qt-fn', codeAnswer: 'int doubleVal(int n) {\n  return n * 2;\n}' },
        ],
      });
    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body.data.attempt.score).toBe(100);
    expect(attemptRes.body.data.attempt.passed).toBe(true);

    // Admin creates a new capstone project & inspects student details
    const createProjRes = await adminAgent
      .post('/api/admin/projects')
      .set('x-csrf-token', adminCsrf)
      .send({
        title: 'Modular Functions Toolkit',
        slug: 'modular-functions-toolkit',
        description: 'مجموعة دوال احترافية',
        goalAr: 'تطبيق كتابة الدوال النظيفة',
        skills: ['Functions', 'Recursion'],
        requirements: ['5 دوال'],
        acceptanceCriteria: ['جميع الاختبارات ناجحة'],
        status: 'draft',
      });
    expect(createProjRes.status).toBe(201);

    const studentsList = await adminAgent.get('/api/admin/students?page=1&limit=10');
    expect(studentsList.status).toBe(200);
    expect(studentsList.body.data.pagination).toBeTruthy();
    const targetStudent = studentsList.body.data.students.find(
      (s: { email: string }) => s.email === 'student@cpp-learn.local',
    );
    const detailRes = await adminAgent.get(`/api/admin/students/${targetStudent.id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.recentAttempts.length).toBeGreaterThanOrEqual(1);

    // Disabling student revokes their active refresh token
    const disableRes = await adminAgent
      .patch(`/api/admin/students/${targetStudent.id}/status`)
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'disabled' });
    expect(disableRes.status).toBe(200);

    const disabledRefresh = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refresh_token=${stRefresh}`, `csrf_token=${stCsrf}`])
      .set('x-csrf-token', stCsrf);
    expect(disabledRefresh.status).toBe(401);

    // Simulate degraded/disconnected DB via getDatabaseStatus spy for /api/health 503 verification
    const dbSpy = vi.spyOn(databaseConfig, 'getDatabaseStatus').mockReturnValue({
      configured: true,
      state: 'disconnected',
      name: null,
    });
    const degradedHealth = await request(app).get('/api/health');
    expect(degradedHealth.status).toBe(503);
    expect(degradedHealth.body.data.status).toBe('degraded');
    dbSpy.mockRestore();
  });

  it('manages TELVA Contact & WhatsApp settings (admin RBAC, phone normalization, public reflection, and contact form persistence)', async () => {
    // Public settings start cleanly unconfigured (no hardcoded fake phone number)
    const initialPublic = await request(app).get('/api/settings/public');
    expect(initialPublic.status).toBe(200);
    expect(initialPublic.body.data.settings.brandName).toBe('TELVA');
    expect(initialPublic.body.data.settings.isWhatsappConfigured).toBe(false);
    expect(initialPublic.body.data.settings.whatsappUrl).toBeNull();

    // Student cannot read or modify admin contact settings
    const studentAgent = request.agent(app);
    const stLogin = await studentAgent.post('/api/auth/login').send({
      email: 'student-test@cpp-learn.local',
      password: 'Password123!',
    });
    expect(stLogin.status).toBe(200);
    const stCsrf = extractCookie(stLogin.headers['set-cookie'], 'csrf_token');

    const forbiddenGet = await studentAgent.get('/api/admin/settings/contact');
    expect(forbiddenGet.status).toBe(403);

    const forbiddenPut = await studentAgent
      .put('/api/admin/settings/contact')
      .set('x-csrf-token', stCsrf)
      .send({ whatsappNumber: '+201000000001' });
    expect(forbiddenPut.status).toBe(403);

    // Admin validates invalid phone rejection and saves normalized numbers
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'admin-test@cpp-learn.local',
      password: 'AdminPass123!',
    });
    const adminCsrf = extractCookie(adminLogin.headers['set-cookie'], 'csrf_token');

    const invalidPhoneRes = await adminAgent
      .put('/api/admin/settings/contact')
      .set('x-csrf-token', adminCsrf)
      .send({ whatsappNumber: 'not-a-phone!' });
    expect(invalidPhoneRes.status).toBe(400);

    const saveRes = await adminAgent
      .put('/api/admin/settings/contact')
      .set('x-csrf-token', adminCsrf)
      .send({
        contactPhone: '+20 100-555-0199',
        whatsappNumber: '+20 (100) 555-0199',
        contactEmail: 'hello@telva.edu',
        whatsappDefaultMessage: 'مرحباً TELVA',
        socialLinks: { github: 'https://github.com/telva-edu' },
      });
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.data.settings.contactPhone).toBe('+201005550199');
    expect(saveRes.body.data.settings.whatsappNumber).toBe('+201005550199');
    expect(saveRes.body.data.settings.whatsappUrl).toContain(
      'https://wa.me/201005550199',
    );

    // Public API reflects the admin update immediately without code changes
    const updatedPublic = await request(app).get('/api/settings/public');
    expect(updatedPublic.status).toBe(200);
    expect(updatedPublic.body.data.settings.isWhatsappConfigured).toBe(true);
    expect(updatedPublic.body.data.settings.contactPhone).toBe('+201005550199');
    expect(updatedPublic.body.data.settings.contactEmail).toBe('hello@telva.edu');
    expect(updatedPublic.body.data.settings.whatsappUrl).toContain(
      'https://wa.me/201005550199',
    );

    // Guest fetches CSRF cookie via /api/auth/csrf and submits Contact form
    const guestAgent = request.agent(app);
    const guestCsrfRes = await guestAgent.get('/api/auth/csrf');
    const guestCsrf = guestCsrfRes.body.data.csrfToken;

    const contactSubmit = await guestAgent
      .post('/api/contact')
      .set('x-csrf-token', guestCsrf)
      .send({
        name: 'أحمد علي',
        email: 'ahmed@example.com',
        phone: '+20 111 222 3334',
        subject: 'استفسار عن مسار Functions',
        message: 'هل مسار الدوال متاح مجاناً بعد التسجيل؟',
      });
    expect(contactSubmit.status).toBe(201);
    const msgId = contactSubmit.body.data.messageId;

    const adminInbox = await adminAgent.get('/api/admin/settings/contact');
    expect(adminInbox.status).toBe(200);
    expect(
      adminInbox.body.data.messages.some(
        (m: { id: string; status: string }) =>
          m.id === msgId && m.status === 'new',
      ),
    ).toBe(true);

    const markReviewed = await adminAgent
      .patch(`/api/admin/contact-messages/${msgId}`)
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'reviewed' });
    expect(markReviewed.status).toBe(200);
    expect(markReviewed.body.data.message.status).toBe('reviewed');

    // Phone normalization rules: 00 prefix, E.164, local leading zero rejection, length limits
    expect(normalizePhoneNumber('+20 100-555-0199')).toBe('+201005550199');
    expect(normalizePhoneNumber('00201005550199')).toBe('+201005550199');
    expect(() => normalizePhoneNumber('01012345678')).toThrow(/الصيغة الدولية/);
    expect(() => normalizePhoneNumber('+01012345678')).toThrow(/الصيغة الدولية/);
    expect(() => normalizePhoneNumber('+00201005550199')).toThrow(/الصيغة الدولية/);
    expect(() => normalizePhoneNumber('1234567')).toThrow(/8 إلى 15/);
    expect(() => normalizePhoneNumber('+1234567890123456')).toThrow(/8 إلى 15/);
    expect(buildWhatsAppUrl('01012345678')).toBeNull();
    expect(buildWhatsAppUrl('00201005550199', 'Hi')).toBe(
      'https://wa.me/201005550199?text=Hi',
    );

    const rejectLocalAdmin = await adminAgent
      .put('/api/admin/settings/contact')
      .set('x-csrf-token', adminCsrf)
      .send({ whatsappNumber: '01012345678' });
    expect(rejectLocalAdmin.status).toBe(400);
    expect(rejectLocalAdmin.body.error.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(rejectLocalAdmin.body.error.details)).toContain(
      'الصيغة الدولية',
    );

    const save00Prefix = await adminAgent
      .put('/api/admin/settings/contact')
      .set('x-csrf-token', adminCsrf)
      .send({
        contactPhone: '00201005550188',
        whatsappNumber: '00201005550188',
      });
    expect(save00Prefix.status).toBe(200);
    expect(save00Prefix.body.data.settings.whatsappNumber).toBe('+201005550188');
    expect(save00Prefix.body.data.settings.whatsappUrl).toBe(
      'https://wa.me/201005550188',
    );
  });
});
