import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronLeft, Code2, FunctionSquare, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { ErrorState, LoadingState } from '../../components/ui/StatusState';
import { useAuth } from '../../context/useAuth';
import { useLearningState } from '../../context/useLearningState';
import type { LessonSummary } from '../../types/learning';

export function CourseMapPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const {
    tracks,
    units,
    projects,
    completedCount,
    totalCount,
    isLoading,
    error,
    refreshCurriculum,
    setActiveLessonSlug,
  } = useLearningState();

  const [showAllUnitLessons, setShowAllUnitLessons] = useState(false);
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);
  const selectedTrack = searchParams.get('track') ?? 'all';

  if (isLoading && units.length === 0) {
    return <LoadingState message="جاري تحميل خريطة المسار..." />;
  }

  if (error && units.length === 0) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void refreshCurriculum()}
      />
    );
  }

  const filteredUnits =
    selectedTrack === 'all'
      ? units
      : units.filter((u) => (u.trackSlug ?? 'cpp-core') === selectedTrack);

  const displayedTotal = filteredUnits.reduce((s, u) => s + u.lessons.length, 0);
  const displayedCompleted = filteredUnits.reduce(
    (s, u) => s + u.lessons.filter((l) => l.status === 'completed').length,
    0,
  );

  const currentUnit =
    filteredUnits.find((u) => u.lessons.some((l) => l.status === 'current')) ??
    filteredUnits.find((u) => u.lessons.some((l) => l.status !== 'completed')) ??
    filteredUnits[0];

  const nextLesson =
    currentUnit?.lessons.find((l) => l.status === 'current') ??
    currentUnit?.lessons.find((l) => l.status !== 'completed') ??
    currentUnit?.lessons[0];

  const visiblePathLessons = showAllUnitLessons
    ? (currentUnit?.lessons ?? [])
    : (currentUnit?.lessons.slice(0, 4) ?? []);

  const handleOpenLesson = (lesson: LessonSummary) => {
    setActiveLessonSlug(lesson.slug);
    navigate(`/lessons/${lesson.slug}`);
  };

  return (
    <div className="space-y-7">
      {!user ? (
        <Card
          variant="elevated"
          className="p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-[13px] text-[var(--text-secondary)]">
            تتصفح المنهج كزائر. سجل الدخول لفتح الدروس والتمارين وحفظ تقدمك.
          </p>
          <Link to="/login">
            <Button variant="mint" className="min-h-[38px] py-1.5 px-4 text-[13px]">
              تسجيل الدخول
            </Button>
          </Link>
        </Card>
      ) : null}

      {/* Header */}
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-[var(--text-primary)] leading-snug">
            كمّل من حيث وقفت
          </h1>
          {currentUnit ? (
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              الوحدة {currentUnit.order}:{' '}
              <span className="ltr-inline font-medium text-[var(--text-primary)]/90">
                {currentUnit.title}
              </span>
            </p>
          ) : null}
        </div>

        <ProgressRing
          completed={selectedTrack === 'all' ? completedCount : displayedCompleted}
          total={selectedTrack === 'all' ? totalCount : displayedTotal}
          size={84}
        />
      </header>

      {/* Track Switcher */}
      <div
        role="tablist"
        aria-label="تصفية حسب المسار التعليمي"
        className="flex flex-wrap items-center gap-2 rounded-[18px] bg-[var(--bg-card)] border border-[var(--border-card)] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedTrack === 'all'}
          onClick={() => setSearchParams({})}
          className={[
            'rounded-[13px] px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer',
            selectedTrack === 'all'
              ? 'bg-[var(--color-blue)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          ].join(' ')}
        >
          جميع المسارات ({totalCount})
        </button>
        {(tracks.length > 0
          ? tracks
          : [
              { slug: 'cpp-core', titleAr: 'المسار الأساسي', titleEn: 'C++ Core' },
              { slug: 'functions', titleAr: 'مسار الدوال', titleEn: 'Functions' },
            ]
        ).map((track) => {
          const isSelected = selectedTrack === track.slug;
          const trackLessons = units
            .filter((u) => (u.trackSlug ?? 'cpp-core') === track.slug)
            .reduce((s, u) => s + u.lessons.length, 0);
          return (
            <button
              key={track.slug}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSearchParams({ track: track.slug })}
              className={[
                'inline-flex items-center gap-1.5 rounded-[13px] px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer',
                isSelected
                  ? track.slug === 'functions'
                    ? 'bg-[var(--color-mint)] text-[#071521]'
                    : 'bg-[var(--color-blue)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              ].join(' ')}
            >
              {track.slug === 'functions' ? (
                <FunctionSquare className="h-3.5 w-3.5" aria-hidden="true" />
              ) : null}
              <span>
                {track.titleAr} ({trackLessons})
              </span>
            </button>
          );
        })}
      </div>

      {/* Next Lesson Gradient Card */}
      {nextLesson ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <button
            type="button"
            onClick={() => handleOpenLesson(nextLesson)}
            className="w-full text-right cursor-pointer group focus-visible:rounded-[22px]"
          >
            <Card
              variant="gradient"
              className="p-5 sm:p-6 transition-transform duration-150 group-hover:scale-[1.01] group-active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[13px] font-medium text-white/80">
                    الدرس التالي
                  </p>
                  <h2 className="mt-1 text-[26px] sm:text-[28px] font-bold text-white leading-tight ltr-inline">
                    {nextLesson.title}
                  </h2>
                  <p className="mt-2 text-[14px] text-white/85">
                    {nextLesson.estimatedMinutes} دقائق، {nextLesson.contentTags}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-transform group-hover:-translate-x-0.5">
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </Card>
          </button>
        </motion.div>
      ) : null}

      {/* Current Unit Vertical Path */}
      {currentUnit ? (
        <section aria-labelledby="unit-path-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="unit-path-heading"
              className="text-[15px] font-semibold text-[var(--text-secondary)]"
            >
              مسار{' '}
              <span className="ltr-inline text-[var(--text-secondary)]">
                {currentUnit.title}
              </span>
            </h2>
            {currentUnit.lessons.length > 4 ? (
              <button
                type="button"
                onClick={() => setShowAllUnitLessons((prev) => !prev)}
                className="text-[13px] font-medium text-[var(--color-mint)] hover:underline cursor-pointer"
              >
                {showAllUnitLessons
                  ? 'عرض أقل'
                  : `عرض كل الدروس (${currentUnit.lessons.length})`}
              </button>
            ) : null}
          </div>

          <div className="relative pr-2">
            <ul className="space-y-0">
              {visiblePathLessons.map((lesson, idx) => {
                const isLast = idx === visiblePathLessons.length - 1;
                const isCompleted = lesson.status === 'completed';
                const isCurrent = lesson.status === 'current';

                return (
                  <li
                    key={lesson.id}
                    className="relative flex items-center gap-4 pb-6 last:pb-1"
                  >
                    {!isLast ? (
                      <span
                        aria-hidden="true"
                        className="absolute right-[9px] top-[22px] bottom-0 w-[2px] bg-[#243052]"
                      />
                    ) : null}

                    <span
                      aria-hidden="true"
                      className={[
                        'relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all',
                        isCompleted
                          ? 'bg-[var(--color-mint)]'
                          : isCurrent
                            ? 'bg-white ring-4 ring-[var(--color-mint)]/30 shadow-[0_0_16px_rgba(131,216,194,0.65)]'
                            : 'bg-[#243052] border border-[#35446E]',
                      ].join(' ')}
                    />

                    <button
                      type="button"
                      onClick={() => handleOpenLesson(lesson)}
                      className="flex flex-1 items-center justify-between gap-3 rounded-xl px-2 py-1 text-right transition-colors hover:bg-[var(--bg-elevated)]/60 cursor-pointer"
                    >
                      <span
                        className={[
                          'ltr-inline text-[16px] sm:text-[17px]',
                          isCurrent
                            ? 'font-bold text-[var(--text-primary)]'
                            : isCompleted
                              ? 'font-medium text-[var(--text-primary)]/90'
                              : 'font-normal text-[var(--text-secondary)]',
                        ].join(' ')}
                      >
                        {lesson.shortTitle ?? lesson.title}
                      </span>

                      {isCurrent ? (
                        <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-mint)]">
                          الحالي
                        </span>
                      ) : isCompleted ? (
                        <span className="text-[12px] text-[var(--color-mint)]">
                          مكتمل
                        </span>
                      ) : (
                        <span className="text-[12px] text-[var(--text-muted)]">
                          درس {lesson.lessonNumber}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {/* All Units */}
      <section aria-labelledby="all-units-heading" className="space-y-4">
        <h2
          id="all-units-heading"
          className="text-[15px] font-semibold text-[var(--text-secondary)]"
        >
          كل الوحدات
        </h2>

        <div className="space-y-4">
          {filteredUnits.map((unit) => {
            const unitCompleted = unit.lessons.filter(
              (l) => l.status === 'completed',
            ).length;
            const unitTotal = unit.lessons.length;
            const isExpanded = expandedUnitId === unit.id;
            const isFunctionsUnit = unit.trackSlug === 'functions';

            return (
              <div key={unit.id} className="rounded-[18px] transition-colors">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setExpandedUnitId((prev) =>
                      prev === unit.id ? null : unit.id,
                    )
                  }
                  className="w-full text-right cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      {isFunctionsUnit ? (
                        <span className="rounded-full bg-[var(--color-mint-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-mint)]">
                          Functions
                        </span>
                      ) : null}
                      <span className="ltr-inline text-[15px] sm:text-[16px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-mint)] transition-colors">
                        {unit.title}
                      </span>
                      <ChevronDown
                        className={[
                          'h-4 w-4 text-[var(--text-secondary)] transition-transform duration-200',
                          isExpanded ? 'rotate-180' : '',
                        ].join(' ')}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="text-[14px] font-medium text-[var(--text-secondary)] tabular-nums shrink-0">
                      {unitCompleted}/{unitTotal}
                    </span>
                  </div>
                  <ProgressBar
                    completed={unitCompleted}
                    total={unitTotal}
                    label={`${unit.title}: ${unitCompleted} من ${unitTotal}`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-card)] p-2.5 space-y-1">
                        {unit.lessons.map((lesson) => (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => handleOpenLesson(lesson)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={[
                                  'h-2.5 w-2.5 rounded-full shrink-0',
                                  lesson.status === 'completed'
                                    ? 'bg-[var(--color-mint)]'
                                    : lesson.status === 'current'
                                      ? 'bg-white ring-2 ring-[var(--color-mint)]/50'
                                      : 'bg-[#2C395F]',
                                ].join(' ')}
                              />
                              <span className="ltr-inline truncate text-[14px] text-[var(--text-primary)]">
                                {lesson.title}
                              </span>
                            </span>
                            <span className="text-[12px] text-[var(--text-secondary)] shrink-0">
                              درس {lesson.lessonNumber}
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Capstone Projects Overview */}
      <section aria-labelledby="capstones-heading" className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-[var(--color-mint)]"
              aria-hidden="true"
            />
            <h2
              id="capstones-heading"
              className="text-[15px] font-semibold text-[var(--text-secondary)]"
            >
              المشاريع الختامية ({projects.length})
            </h2>
          </div>
          <Link
            to="/projects"
            className="text-[13px] font-medium text-[var(--color-mint)] hover:underline"
          >
            عرض التفاصيل
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => navigate(`/projects/${project.slug}`)}
              className="text-right cursor-pointer"
            >
              <Card
                variant="elevated"
                className="p-4 h-full hover:border-[var(--color-mint)]/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-medium text-[var(--color-mint)]">
                    مشروع #{project.itemNumber}
                  </span>
                  <Code2
                    className="h-4 w-4 text-[var(--text-secondary)]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="ltr-inline text-[14px] font-bold text-[var(--text-primary)]">
                  {project.title}
                </h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                  {project.summary}
                </p>
              </Card>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
