import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Terminal,
  Video,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CodeBlock } from '../../components/ui/CodeBlock';
import { ErrorState, LoadingState } from '../../components/ui/StatusState';
import { useLearningState } from '../../context/useLearningState';
import { apiRequest, ApiClientError } from '../../lib/apiClient';
import type { LessonDetail } from '../../types/learning';
import { LessonVideoPlayer } from './LessonVideoPlayer';
import { MemoryAnimationPlayer } from './MemoryAnimationPlayer';
import { PracticeExercisesPanel } from './PracticeExercisesPanel';

export function PointerLessonPage() {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug?: string }>();
  const { activeLessonSlug, setActiveLessonSlug, refreshCurriculum } =
    useLearningState();

  const resolvedSlug = slug ?? activeLessonSlug ?? 'pointers';

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const loadLesson = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setActionMessage(null);
    try {
      const data = await apiRequest<{ lesson: LessonDetail }>(
        `/lessons/${resolvedSlug}`,
      );
      setLesson(data.lesson);
      setActiveLessonSlug(data.lesson.slug);
      setShowVideo(Boolean(data.lesson.videoAsset?.url));
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        navigate('/login', {
          state: { from: `/lessons/${resolvedSlug}` },
          replace: true,
        });
        return;
      }
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'تعذر تحميل محتوى الدرس حالياً',
      );
    } finally {
      setIsLoading(false);
    }
  }, [resolvedSlug, navigate, setActiveLessonSlug]);

  useEffect(() => {
    let active = true;
    apiRequest<{ lesson: LessonDetail }>(`/lessons/${resolvedSlug}`)
      .then((data) => {
        if (!active) return;
        setLesson(data.lesson);
        setActiveLessonSlug(data.lesson.slug);
        setShowVideo(Boolean(data.lesson.videoAsset?.url));
        setErrorMessage(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          navigate('/login', {
            state: { from: `/lessons/${resolvedSlug}` },
            replace: true,
          });
          return;
        }
        setErrorMessage(
          err instanceof ApiClientError
            ? err.message
            : 'تعذر تحميل محتوى الدرس حالياً',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resolvedSlug, navigate, setActiveLessonSlug]);

  const handleSaveVideoProgress = async (
    positionSeconds: number,
    videoCompleted: boolean,
  ) => {
    if (!lesson) return;
    try {
      await apiRequest(`/progress/${lesson.id}`, {
        method: 'PATCH',
        body: { lastPositionSeconds: positionSeconds, videoCompleted },
      });
      if (videoCompleted) {
        void refreshCurriculum();
      }
    } catch {
      // Non-blocking background video progress update
    }
  };

  const handleMarkComplete = async () => {
    if (!lesson) return;
    setIsCompleting(true);
    setActionMessage(null);
    try {
      const data = await apiRequest<{
        progress: NonNullable<LessonDetail['progress']>;
      }>(`/progress/${lesson.id}`, {
        method: 'PATCH',
        body: { markComplete: true },
      });
      setLesson((prev) =>
        prev ? { ...prev, progress: data.progress } : prev,
      );
      setActionMessage({
        type: 'success',
        text: 'تم تسجيل إكمال الدرس وحفظ التقدم.',
      });
      void refreshCurriculum();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'تعذر تحديث حالة الإكمال',
      });
    } finally {
      setIsCompleting(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="جاري تحميل الدرس..." />;
  }

  if (errorMessage || !lesson) {
    return (
      <ErrorState
        message={errorMessage ?? 'الدرس غير متاح'}
        onRetry={() => void loadLesson()}
      />
    );
  }

  const isCompleted = lesson.progress?.status === 'completed';
  const primaryAnimation = lesson.animationBlocks?.[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Lesson Header (matching Reference 2) */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[14px] font-medium text-[var(--text-secondary)]">
            درس {lesson.lessonNumber} •{' '}
            <span className="ltr-inline">{lesson.unitTitle}</span>
          </p>
          <h1 className="mt-0.5 text-[28px] sm:text-[32px] font-bold text-[var(--text-primary)] leading-tight ltr-inline">
            {lesson.title}
          </h1>
        </div>

        {isCompleted ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-mint-soft)] border border-[var(--color-mint)]/30 px-3 py-1 text-[12px] font-semibold text-[var(--color-mint)] shrink-0">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>مكتمل</span>
          </span>
        ) : null}
      </header>

      {/* Interactive Memory Animation (Reference 2 hero when lesson has animationBlocks) */}
      {primaryAnimation ? (
        <MemoryAnimationPlayer animation={primaryAnimation} />
      ) : null}

      {/* Quiz & Playground CTAs */}
      <div className="space-y-2.5 pt-1">
        {lesson.hasQuiz ? (
          <Button
            variant="blue"
            fullWidth
            onClick={() => navigate(`/quizzes/${lesson.slug}`)}
            className="text-[16px]"
          >
            جاهز للتمرين (Quiz)
          </Button>
        ) : null}

        <Button
          variant="outline"
          fullWidth
          onClick={() =>
            navigate('/playground', {
              state: {
                starterCode: lesson.starterCode,
                lessonId: lesson.id,
                lessonTitle: lesson.title,
              },
            })
          }
        >
          <span className="inline-flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[var(--color-mint)]" />
            <span>جرّب الكود في المختبر (C++ Playground)</span>
          </span>
        </Button>
      </div>

      {/* Video Player Section */}
      <section aria-label="شرح الفيديو" className="space-y-3 pt-1">
        <button
          type="button"
          aria-expanded={showVideo}
          onClick={() => setShowVideo((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-right cursor-pointer hover:border-[var(--color-mint)]/40 transition-colors"
        >
          <span className="flex items-center gap-2.5 text-[14px] font-semibold text-[var(--text-primary)]">
            <Video
              className="h-4 w-4 text-[var(--color-mint)]"
              aria-hidden="true"
            />
            <span>
              {lesson.videoAsset.title || 'فيديو الشرح القصير'}
              {lesson.videoAsset.url ? ' (متاح)' : ''}
            </span>
          </span>
          <ChevronDown
            className={[
              'h-4 w-4 text-[var(--text-secondary)] transition-transform',
              showVideo ? 'rotate-180' : '',
            ].join(' ')}
            aria-hidden="true"
          />
        </button>

        {showVideo ? (
          <LessonVideoPlayer
            videoAsset={lesson.videoAsset}
            initialPositionSeconds={lesson.progress?.lastPositionSeconds ?? 0}
            onProgressSave={(pos, done) =>
              void handleSaveVideoProgress(pos, done)
            }
          />
        ) : null}
      </section>

      {/* Structured Arabic Lesson Sections */}
      <section aria-label="شرح الدرس" className="space-y-4">
        {lesson.sections.map((section) => (
          <Card
            key={section.id}
            id={`section-${section.id}`}
            variant="surface"
            className="p-5 space-y-3 scroll-mt-6"
          >
            <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
              {section.headingAr}
            </h2>
            <p className="text-[16px] leading-[1.75] text-[var(--text-secondary)]">
              {section.bodyAr}
            </p>
            {section.codeExample ? (
              <div className="pt-1 space-y-2">
                <p className="text-[13px] font-medium text-[var(--color-mint)]">
                  {section.codeExample.title}
                </p>
                <CodeBlock code={section.codeExample.code} showLineNumbers />
              </div>
            ) : null}
          </Card>
        ))}
      </section>

      {/* Practice Exercises (Progressive Basics -> Loops -> Functions) */}
      {lesson.practiceExercises && lesson.practiceExercises.length > 0 ? (
        <PracticeExercisesPanel
          lessonId={lesson.id}
          exercises={lesson.practiceExercises}
          completedIds={lesson.progress?.completedExercises ?? []}
          requiredCount={lesson.requiredPracticeCount ?? 0}
          onCompletedChange={(ids) => {
            setLesson((prev) =>
              prev
                ? {
                    ...prev,
                    progress: {
                      status: prev.progress?.status ?? 'in_progress',
                      lastPositionSeconds:
                        prev.progress?.lastPositionSeconds ?? 0,
                      videoCompleted: prev.progress?.videoCompleted ?? false,
                      quizPassed: prev.progress?.quizPassed ?? false,
                      completedExercises: ids,
                    },
                  }
                : prev,
            );
          }}
        />
      ) : null}

      {actionMessage ? (
        <div
          role="status"
          className={[
            'rounded-2xl border px-4 py-3 text-[14px]',
            actionMessage.type === 'success'
              ? 'border-[var(--color-mint)]/50 bg-[var(--color-mint-soft)] text-[var(--color-mint)]'
              : 'border-[var(--color-error)]/50 bg-[#F07883]/10 text-[var(--color-error)]',
          ].join(' ')}
        >
          {actionMessage.text}
        </div>
      ) : null}

      {/* Completion & Prev/Next Lesson Footer */}
      <footer className="space-y-3 pt-2">
        {lesson.completionPolicy === 'practice_and_gate' && !isCompleted ? (
          <Card variant="elevated" className="p-3.5 text-[13px] text-[var(--text-secondary)]">
            لإتمام هذا الدرس: أكمل{' '}
            <span className="font-bold text-[var(--color-mint)]">
              {lesson.requiredPracticeCount ?? 0} تمارين عملية
            </span>{' '}
            على الأقل ثم اجتز{' '}
            <span className="font-bold text-[var(--color-mint)]">
              سؤال البوابة (Quiz)
            </span>
            .
          </Card>
        ) : null}

        <Button
          variant={isCompleted ? 'outline' : 'mint'}
          fullWidth
          isLoading={isCompleting}
          onClick={() => void handleMarkComplete()}
          disabled={isCompleted}
        >
          {isCompleted ? 'تم إكمال هذا الدرس' : 'تحديد الدرس كمكتمل'}
        </Button>

        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            disabled={!lesson.prevLessonSlug}
            onClick={() =>
              lesson.prevLessonSlug &&
              navigate(`/lessons/${lesson.prevLessonSlug}`)
            }
          >
            <span className="inline-flex items-center gap-1.5">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              <span>الدرس السابق</span>
            </span>
          </Button>

          <Button
            variant="outline"
            disabled={!lesson.nextLessonSlug}
            onClick={() =>
              lesson.nextLessonSlug &&
              navigate(`/lessons/${lesson.nextLessonSlug}`)
            }
          >
            <span className="inline-flex items-center gap-1.5">
              <span>الدرس التالي</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </span>
          </Button>
        </div>
      </footer>
    </div>
  );
}
