import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CodeBlock } from '../../components/ui/CodeBlock';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/ui/StatusState';
import { useLearningState } from '../../context/useLearningState';
import { apiRequest, ApiClientError } from '../../lib/apiClient';
import type { LessonQuiz, QuizQuestion } from '../../types/learning';

interface AnswerDraft {
  selectedOptionId?: string;
  orderedIds?: string[];
  shortAnswer?: string;
  codeAnswer?: string;
}

interface AttemptFeedback {
  questionId: string;
  isCorrect: boolean;
  correctOptionId?: string;
  correctOrder?: string[];
  acceptedAnswers?: string[];
  relatedSectionId?: string;
  explanationAr: string;
  functionGrading?: {
    passed: boolean;
    passedTests: number;
    totalTests: number;
    isMock: boolean;
    providerLabel: string;
    mockDisclaimerAr?: string | null;
    compileOutput?: string;
    results: Array<{
      testId: string;
      descriptionAr: string;
      passed: boolean;
      actualOutput: string;
    }>;
  };
}

interface QuizAttemptResult {
  id: string;
  score: number;
  earnedPoints: number;
  totalPoints: number;
  passed: boolean;
  passingScore: number;
  submittedAt: string;
}

const QUESTION_TYPE_LABELS: Record<QuizQuestion['type'], string> = {
  multiple_choice: 'اختيار من متعدد',
  true_false: 'صح أم خطأ',
  predict_output: 'توقّع المخرجات',
  fix_bug: 'اكتشف / أصلح الخطأ',
  ordering: 'ترتيب الخطوات',
  short_answer: 'إجابة قصيرة',
  function_code: 'كتابة دالة C++',
};

export function QuizPage() {
  const navigate = useNavigate();
  const { lessonSlug } = useParams<{ lessonSlug?: string }>();
  const { activeLessonSlug, refreshCurriculum } = useLearningState();

  const resolvedSlug = lessonSlug ?? activeLessonSlug ?? 'pointers';

  const [quiz, setQuiz] = useState<LessonQuiz | null>(null);
  const [pastAttempts, setPastAttempts] = useState<QuizAttemptResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [quizNotFound, setQuizNotFound] = useState(false);

  const [quizMode, setQuizMode] = useState<'graded' | 'practice'>('graded');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answersByQuestion, setAnswersByQuestion] = useState<
    Record<string, AnswerDraft>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingPractice, setIsCheckingPractice] = useState(false);
  const [feedbackByQuestion, setFeedbackByQuestion] = useState<
    Record<string, AttemptFeedback>
  >({});
  const [practiceFeedbackByQuestion, setPracticeFeedbackByQuestion] = useState<
    Record<string, AttemptFeedback>
  >({});
  const [attemptResult, setAttemptResult] = useState<QuizAttemptResult | null>(
    null,
  );
  const [showSummary, setShowSummary] = useState(false);

  const initializeDrafts = useCallback((loadedQuiz: LessonQuiz) => {
    const initial: Record<string, AnswerDraft> = {};
    for (const q of loadedQuiz.questions) {
      if (q.type === 'ordering') {
        initial[q.id] = { orderedIds: q.options.map((o) => o.id) };
      } else if (q.type === 'function_code') {
        initial[q.id] = { codeAnswer: q.starterCode ?? '' };
      }
    }
    setAnswersByQuestion(initial);
  }, []);

  const loadQuiz = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setSubmitError(null);
    setQuizNotFound(false);
    setQuestionIndex(0);
    setFeedbackByQuestion({});
    setPracticeFeedbackByQuestion({});
    setAttemptResult(null);
    setShowSummary(false);

    try {
      const data = await apiRequest<{
        quiz: LessonQuiz;
        attempts: QuizAttemptResult[];
      }>(`/quizzes/by-lesson/${resolvedSlug}`);
      setQuiz(data.quiz);
      setPastAttempts(data.attempts);
      initializeDrafts(data.quiz);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        navigate('/login', {
          state: { from: `/quizzes/${resolvedSlug}` },
          replace: true,
        });
        return;
      }
      if (err instanceof ApiClientError && err.status === 404) {
        setQuizNotFound(true);
        return;
      }
      setLoadError(
        err instanceof ApiClientError
          ? err.message
          : 'تعذر تحميل الاختبار حالياً',
      );
    } finally {
      setIsLoading(false);
    }
  }, [resolvedSlug, navigate, initializeDrafts]);

  useEffect(() => {
    let active = true;
    apiRequest<{
      quiz: LessonQuiz;
      attempts: QuizAttemptResult[];
    }>(`/quizzes/by-lesson/${resolvedSlug}`)
      .then((data) => {
        if (!active) return;
        setQuiz(data.quiz);
        setPastAttempts(data.attempts);
        initializeDrafts(data.quiz);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          navigate('/login', {
            state: { from: `/quizzes/${resolvedSlug}` },
            replace: true,
          });
          return;
        }
        if (err instanceof ApiClientError && err.status === 404) {
          setQuizNotFound(true);
          return;
        }
        setLoadError(
          err instanceof ApiClientError
            ? err.message
            : 'تعذر تحميل الاختبار حالياً',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resolvedSlug, navigate, initializeDrafts]);

  if (isLoading) return <LoadingState message="جاري تحميل الاختبار..." />;
  if (quizNotFound) {
    return (
      <EmptyState
        title="لا يوجد اختبار لهذا الدرس حالياً"
        description="يمكنك العودة للدرس أو تصفح خريطة المسار لاختيار درس آخر."
        action={
          <Button variant="blue" onClick={() => navigate('/map')}>
            رجوع للخريطة
          </Button>
        }
      />
    );
  }
  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => void loadQuiz()} />;
  }
  if (!quiz || quiz.questions.length === 0) {
    return (
      <EmptyState
        title="الاختبار لا يحتوي على أسئلة بعد"
        action={
          <Button variant="blue" onClick={() => navigate('/map')}>
            رجوع للخريطة
          </Button>
        }
      />
    );
  }

  const question = quiz.questions[questionIndex];
  const draft = answersByQuestion[question.id] ?? {};
  const finalFeedback = feedbackByQuestion[question.id];
  const practiceFeedback = practiceFeedbackByQuestion[question.id];
  const activeFeedback = finalFeedback ?? (quizMode === 'practice' ? practiceFeedback : undefined);
  const isLockedSubmitted = Boolean(attemptResult);

  const hasCurrentAnswer = (() => {
    if (
      question.type === 'multiple_choice' ||
      question.type === 'true_false' ||
      question.type === 'predict_output' ||
      question.type === 'fix_bug'
    ) {
      return Boolean(draft.selectedOptionId);
    }
    if (question.type === 'short_answer') {
      return Boolean(draft.shortAnswer?.trim());
    }
    if (question.type === 'ordering') {
      return Boolean(draft.orderedIds && draft.orderedIds.length > 0);
    }
    if (question.type === 'function_code') {
      return Boolean(draft.codeAnswer?.trim());
    }
    return false;
  })();

  const allAnswered = quiz.questions.every((q) => {
    const a = answersByQuestion[q.id];
    if (!a) return false;
    if (q.type === 'short_answer') return Boolean(a.shortAnswer?.trim());
    if (q.type === 'ordering') return Boolean(a.orderedIds && a.orderedIds.length > 0);
    if (q.type === 'function_code') return Boolean(a.codeAnswer?.trim());
    return Boolean(a.selectedOptionId);
  });

  const handleCheckPracticeQuestion = async () => {
    setIsCheckingPractice(true);
    setSubmitError(null);
    try {
      const data = await apiRequest<AttemptFeedback>(
        `/quizzes/${quiz.id}/check-question`,
        {
          method: 'POST',
          body: {
            questionId: question.id,
            ...draft,
          },
        },
      );
      setPracticeFeedbackByQuestion((prev) => ({
        ...prev,
        [question.id]: data,
      }));
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : 'تعذر فحص الإجابة حالياً — إجاباتك محفوظة، يمكنك المحاولة مجدداً.',
      );
    } finally {
      setIsCheckingPractice(false);
    }
  };

  const handleSubmitQuiz = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const answersPayload = quiz.questions.map((q) => ({
        questionId: q.id,
        ...answersByQuestion[q.id],
      }));

      const data = await apiRequest<{
        attempt: QuizAttemptResult;
        feedback: AttemptFeedback[];
      }>(`/quizzes/${quiz.id}/attempts`, {
        method: 'POST',
        body: { answers: answersPayload },
      });

      const fbMap: Record<string, AttemptFeedback> = {};
      for (const item of data.feedback) {
        fbMap[item.questionId] = item;
      }

      setFeedbackByQuestion(fbMap);
      setAttemptResult(data.attempt);
      setPastAttempts((prev) => [data.attempt, ...prev]);
      setShowSummary(true);
      await refreshCurriculum();
    } catch (err) {
      // Preserve student answers & show inline banner instead of wiping screen!
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : 'تعذر تسليم الاختبار بسبب خطأ بالاتصال — إجاباتك محفوظة، أعد المحاولة.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setQuestionIndex(0);
    initializeDrafts(quiz);
    setFeedbackByQuestion({});
    setPracticeFeedbackByQuestion({});
    setAttemptResult(null);
    setShowSummary(false);
    setSubmitError(null);
  };

  const moveOrderingItem = (optId: string, dir: -1 | 1) => {
    if (isLockedSubmitted) return;
    const current = draft.orderedIds ?? question.options.map((o) => o.id);
    const idx = current.indexOf(optId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= current.length) return;
    const next = [...current];
    [next[idx], next[target]] = [next[target], next[idx]];
    setAnswersByQuestion((prev) => ({
      ...prev,
      [question.id]: { ...prev[question.id], orderedIds: next },
    }));
  };

  const isChoiceQuestion =
    question.type === 'predict_output' ||
    question.type === 'multiple_choice' ||
    question.type === 'true_false' ||
    question.type === 'fix_bug';

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-[var(--color-mint)]">
              {question.badgeAr || 'اختبار الدرس'} ·{' '}
              <span className="ltr-inline text-[var(--text-secondary)]">
                {quiz.lessonTitle}
              </span>
            </p>
            <h1 className="mt-1 text-[24px] sm:text-[28px] font-bold text-[var(--text-primary)] leading-snug">
              {quiz.title || 'تقييم الفهم'}
            </h1>
          </div>

          {!isLockedSubmitted ? (
            <div
              role="group"
              aria-label="نمط الاختبار"
              className="flex rounded-2xl bg-[var(--bg-card)] border border-[var(--border-card)] p-1 text-[12px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setQuizMode('graded')}
                className={[
                  'rounded-xl px-3 py-1.5 transition-colors cursor-pointer',
                  quizMode === 'graded'
                    ? 'bg-[var(--color-blue)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                اختبار مُقيّم
              </button>
              <button
                type="button"
                onClick={() => setQuizMode('practice')}
                className={[
                  'rounded-xl px-3 py-1.5 transition-colors cursor-pointer',
                  quizMode === 'practice'
                    ? 'bg-[var(--color-mint)] text-[#071521]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                تدريب بفحص فوري
              </button>
            </div>
          ) : null}
        </div>

        {/* Upfront Completion Policy Notice */}
        {quiz.completionPolicy === 'quiz_required' ||
        quiz.completionPolicy === 'practice_and_gate' ? (
          <div className="rounded-[16px] border border-[var(--color-mint)]/35 bg-[var(--color-mint-soft)]/50 px-4 py-3 text-[13px] text-[var(--text-primary)] flex items-start gap-2.5">
            <ShieldAlert
              className="h-4 w-4 text-[var(--color-mint)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold">
                {quiz.completionPolicy === 'practice_and_gate'
                  ? `سياسة الإكمال: حل ${quiz.requiredPracticeCount ?? 0} تمارين عملية في الدرس + اجتياز سؤال البوابة بنسبة ${quiz.passingScore}%`
                  : `سياسة الإكمال: يتطلب هذا الدرس اجتياز الاختبار بنسبة ${quiz.passingScore}% لإكماله.`}
              </p>
              {quiz.completionPolicy === 'practice_and_gate' ? (
                <p className="text-[12px] text-[var(--text-secondary)]">
                  التمارين العملية المنجزة حالياً:{' '}
                  <strong className="text-[var(--color-mint)]">
                    {quiz.completedExercisesCount ?? 0}
                  </strong>{' '}
                  من {quiz.requiredPracticeCount ?? 0}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Progress Indicator */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
            <span>
              السؤال {questionIndex + 1} من {quiz.questions.length} ·{' '}
              <span className="text-[var(--color-mint)]">
                {QUESTION_TYPE_LABELS[question.type]}
              </span>
            </span>
            <span>نسبة النجاح: {quiz.passingScore}%</span>
          </div>
          <ProgressBar
            completed={questionIndex + 1}
            total={quiz.questions.length}
            label={`تقدم الأسئلة ${questionIndex + 1} من ${quiz.questions.length}`}
          />
        </div>
      </header>

      {/* Preserved Answer Inline Error Banner */}
      {submitError ? (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--color-error)]/60 bg-[#F07883]/15 px-4 py-3 text-[14px] text-[var(--color-error)]"
        >
          {submitError}
        </div>
      ) : null}

      {/* Result Summary & Mistake Review */}
      {showSummary && attemptResult ? (
        <Card
          variant="elevated"
          className="p-6 space-y-4 border-[var(--color-mint)]/35"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {attemptResult.passed ? (
                <CheckCircle2
                  className="h-8 w-8 text-[var(--color-mint)] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="h-8 w-8 text-[var(--color-error)] shrink-0"
                  aria-hidden="true"
                />
              )}
              <div>
                <h2 className="text-[20px] font-bold text-[var(--text-primary)]">
                  {attemptResult.passed
                    ? 'أحسنت! اجتزت التقييم بنجاح'
                    : 'لم تصل لنسبة النجاح بعد — راجع الأخطاء وحاول مجدداً'}
                </h2>
                <p className="text-[14px] text-[var(--text-secondary)]">
                  الدرجة: {attemptResult.score}% ({attemptResult.earnedPoints} /{' '}
                  {attemptResult.totalPoints} نقطة)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={handleReset}
                className="min-h-[40px] py-2 px-4 text-[13px]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>محاولة جديدة</span>
                </span>
              </Button>
              <Link to={`/lessons/${resolvedSlug}`}>
                <Button variant="mint" className="min-h-[40px] py-2 px-4 text-[13px]">
                  العودة للدرس
                </Button>
              </Link>
            </div>
          </div>

          {/* Review All Questions */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
            {quiz.questions.map((q, idx) => {
              const fb = feedbackByQuestion[q.id];
              if (!fb) return null;
              return (
                <div
                  key={q.id}
                  className={[
                    'rounded-2xl border p-3.5 text-[13px] space-y-1.5',
                    fb.isCorrect
                      ? 'border-[var(--color-mint)]/35 bg-[var(--color-mint-soft)]/35'
                      : 'border-[var(--color-error)]/40 bg-[#F07883]/10',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span>
                      {idx + 1}. {q.headingAr}
                    </span>
                    <span
                      className={
                        fb.isCorrect
                          ? 'text-[var(--color-mint)]'
                          : 'text-[var(--color-error)]'
                      }
                    >
                      {fb.isCorrect ? 'إجابة صحيحة' : 'تحتاج مراجعة'}
                    </span>
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {fb.explanationAr}
                  </p>
                  {!fb.isCorrect && fb.relatedSectionId ? (
                    <Link
                      to={`/lessons/${resolvedSlug}#section-${fb.relatedSectionId}`}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-mint)] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>راجع الجزء المرتبط في شرح الدرس</span>
                    </Link>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* Question Card */}
      <Card variant="surface" className="p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <h2 className="text-[19px] font-bold text-[var(--text-primary)]">
            {question.headingAr}
          </h2>
          <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
            {question.promptAr}
          </p>
        </div>

        {question.codeSnippet ? (
          <CodeBlock code={question.codeSnippet} showLineNumbers />
        ) : null}

        {/* Choice Questions (multiple_choice, predict_output, true_false, fix_bug) */}
        {isChoiceQuestion ? (
          <div
            className={
              question.type === 'predict_output' || question.type === 'true_false'
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                : 'space-y-2.5'
            }
          >
            {question.options.map((opt) => {
              const isSelected = draft.selectedOptionId === opt.id;
              const isCorrectOption =
                activeFeedback?.correctOptionId === opt.id;
              const isWrongSelected =
                activeFeedback && isSelected && !activeFeedback.isCorrect;

              let styleClasses =
                'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--color-mint)]/50';
              if (activeFeedback) {
                if (isCorrectOption) {
                  styleClasses =
                    'border-[var(--color-mint)] bg-[var(--color-mint-soft)] text-[var(--color-mint)]';
                } else if (isWrongSelected) {
                  styleClasses =
                    'border-[var(--color-error)] bg-[#F07883]/15 text-[var(--color-error)]';
                }
              } else if (isSelected) {
                styleClasses =
                  'border-[var(--color-mint)] bg-[var(--color-blue)] text-white shadow-[0_0_16px_rgba(131,216,194,0.2)]';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isLockedSubmitted}
                  onClick={() => {
                    setAnswersByQuestion((prev) => ({
                      ...prev,
                      [question.id]: {
                        ...prev[question.id],
                        selectedOptionId: opt.id,
                      },
                    }));
                  }}
                  className={[
                    'min-h-[56px] w-full rounded-[16px] border px-4 py-3 text-[15px] font-semibold transition-all cursor-pointer disabled:cursor-default text-right flex items-center justify-between gap-2',
                    opt.isCodeOrValue ? 'ltr-inline justify-center font-code' : '',
                    styleClasses,
                  ].join(' ')}
                >
                  <span>{opt.label}</span>
                  {isSelected && !activeFeedback ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-mint)] shrink-0" />
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Ordering Question */}
        {question.type === 'ordering' ? (
          <div className="space-y-2">
            {(draft.orderedIds ?? question.options.map((o) => o.id)).map(
              (optId, idx, arr) => {
                const option = question.options.find((o) => o.id === optId);
                if (!option) return null;
                return (
                  <div
                    key={optId}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-blue)] text-[12px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="text-[14px] text-[var(--text-primary)]">
                        {option.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isLockedSubmitted || idx === 0}
                        aria-label="تحريك للأعلى"
                        onClick={() => moveOrderingItem(optId, -1)}
                        className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-white disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={isLockedSubmitted || idx === arr.length - 1}
                        aria-label="تحريك للأسفل"
                        onClick={() => moveOrderingItem(optId, 1)}
                        className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-white disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              },
            )}
          </div>
        ) : null}

        {/* Short Answer Question */}
        {question.type === 'short_answer' ? (
          <div>
            <label
              htmlFor={`short-${question.id}`}
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              اكتب إجابتك هنا:
            </label>
            <input
              id={`short-${question.id}`}
              type="text"
              dir="ltr"
              disabled={isLockedSubmitted}
              value={draft.shortAnswer ?? ''}
              onChange={(e) =>
                setAnswersByQuestion((prev) => ({
                  ...prev,
                  [question.id]: {
                    ...prev[question.id],
                    shortAnswer: e.target.value,
                  },
                }))
              }
              placeholder="اكتب الإجابة المختصرة..."
              className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 font-code text-[15px] text-[var(--text-primary)]"
            />
          </div>
        ) : null}

        {/* Function Writing Question */}
        {question.type === 'function_code' ? (
          <div className="space-y-3">
            {question.functionSignature ? (
              <div className="rounded-xl bg-[var(--bg-card)] px-3.5 py-2 text-[12px] flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">التوقيع:</span>
                <code className="font-code text-[var(--color-mint)] ltr-inline">
                  {question.functionSignature}
                </code>
              </div>
            ) : null}
            <div>
              <label
                htmlFor={`fn-code-${question.id}`}
                className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
              >
                اكتب الدالة المطلوبة (بدون int main):
              </label>
              <textarea
                id={`fn-code-${question.id}`}
                dir="ltr"
                rows={6}
                disabled={isLockedSubmitted}
                value={draft.codeAnswer ?? question.starterCode ?? ''}
                onChange={(e) =>
                  setAnswersByQuestion((prev) => ({
                    ...prev,
                    [question.id]: {
                      ...prev[question.id],
                      codeAnswer: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[#070C1A] p-3.5 font-code text-[13px] text-[#E7EEFF]"
              />
            </div>
          </div>
        ) : null}

        {/* Immediate Practice Mode Check Button */}
        {quizMode === 'practice' && !isLockedSubmitted ? (
          <div className="flex justify-end">
            <Button
              variant="mint"
              isLoading={isCheckingPractice}
              disabled={!hasCurrentAnswer}
              onClick={() => void handleCheckPracticeQuestion()}
              className="min-h-[42px] py-2 px-5 text-[14px]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>تحقق من هذه الإجابة الآن</span>
              </span>
            </Button>
          </div>
        ) : null}

        {/* Explanation Box */}
        <AnimatePresence mode="wait">
          {activeFeedback ? (
            <motion.div
              key={`${question.id}-fb`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className={[
                'rounded-[16px] border p-4 space-y-2',
                activeFeedback.isCorrect
                  ? 'border-[var(--color-mint)]/50 bg-[var(--color-mint-soft)]'
                  : 'border-[var(--color-error)]/50 bg-[#F07883]/10',
              ].join(' ')}
            >
              <div className="flex items-center gap-2 font-bold text-[15px]">
                {activeFeedback.isCorrect ? (
                  <>
                    <CheckCircle2
                      className="h-5 w-5 text-[var(--color-mint)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[var(--color-mint)]">إجابة صحيحة!</span>
                  </>
                ) : (
                  <>
                    <XCircle
                      className="h-5 w-5 text-[var(--color-error)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[var(--color-error)]">
                      إجابة غير دقيقة
                    </span>
                  </>
                )}
              </div>
              <p className="text-[14px] leading-relaxed text-[var(--text-primary)]/90">
                {activeFeedback.explanationAr}
              </p>
              {activeFeedback.relatedSectionId ? (
                <Link
                  to={`/lessons/${resolvedSlug}#section-${activeFeedback.relatedSectionId}`}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--color-mint)] hover:underline"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>العودة لشرح هذه النقطة في الدرس</span>
                </Link>
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Card>

      {/* Navigation & Final Graded Submission */}
      <footer className="space-y-3">
        {quiz.questions.length > 1 ? (
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              disabled={questionIndex === 0}
              onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
            >
              السؤال السابق
            </Button>
            <Button
              variant="outline"
              disabled={questionIndex >= quiz.questions.length - 1}
              onClick={() =>
                setQuestionIndex((i) =>
                  Math.min(quiz.questions.length - 1, i + 1),
                )
              }
            >
              السؤال التالي
            </Button>
          </div>
        ) : null}

        {!isLockedSubmitted ? (
          <Button
            variant="mint"
            fullWidth
            disabled={!allAnswered}
            isLoading={isSubmitting}
            onClick={() => void handleSubmitQuiz()}
          >
            {allAnswered
              ? 'اعتماد وحفظ نتيجة الاختبار'
              : 'أجب عن جميع الأسئلة لاعتماد النتيجة'}
          </Button>
        ) : null}

        <Button
          variant="blue"
          fullWidth
          onClick={() => navigate(`/lessons/${resolvedSlug}`)}
        >
          العودة للدرس
        </Button>

        {pastAttempts.length > 0 ? (
          <Card variant="surface" className="p-4 space-y-2">
            <h3 className="text-[13px] font-semibold text-[var(--text-secondary)]">
              سجل محاولاتك ({pastAttempts.length})
            </h3>
            <div className="space-y-1.5">
              {pastAttempts.slice(0, 4).map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between text-[13px]"
                >
                  <span
                    className={
                      att.passed
                        ? 'text-[var(--color-mint)] font-semibold'
                        : 'text-[var(--color-error)]'
                    }
                  >
                    {att.passed ? 'ناجح' : 'لم ينجح'} — {att.score}%
                  </span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    {new Date(att.submittedAt).toLocaleDateString('ar-EG')}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        ) : null}
      </footer>
    </div>
  );
}
