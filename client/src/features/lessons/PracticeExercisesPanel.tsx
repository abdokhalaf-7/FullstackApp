import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CodeBlock } from '../../components/ui/CodeBlock';
import { apiRequest, ApiClientError } from '../../lib/apiClient';
import type { PracticeExercise } from '../../types/learning';

interface GradingResult {
  passed: boolean;
  passedTests: number;
  totalTests: number;
  isMock: boolean;
  providerLabel: string;
  mockDisclaimerAr: string | null;
  status: string;
  compileOutput: string;
  stderr: string;
  results: Array<{
    testId: string;
    descriptionAr: string;
    passed: boolean;
    actualOutput: string;
    expectedOutput?: string;
    isHidden: boolean;
  }>;
}

const DIFFICULTY_META: Record<
  PracticeExercise['difficulty'],
  { label: string; badgeClass: string }
> = {
  trace: {
    label: '1 · تتبع الناتج',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  },
  easy: {
    label: '2 · دالة بسيطة',
    badgeClass: 'bg-emerald-500/15 text-[var(--color-mint)] border-[var(--color-mint)]/30',
  },
  fix_bug: {
    label: '3 · إصلاح خطأ',
    badgeClass: 'bg-amber-500/15 text-[var(--color-warning)] border-amber-400/30',
  },
  function: {
    label: '4 · دالة بمعاملات',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  },
  challenge: {
    label: '5 · تحدٍ تطبيقي',
    badgeClass: 'bg-rose-500/15 text-[var(--color-error)] border-rose-400/30',
  },
};

export function PracticeExercisesPanel({
  lessonId,
  exercises,
  completedIds,
  requiredCount,
  onCompletedChange,
}: {
  lessonId: string;
  exercises: PracticeExercise[];
  completedIds: string[];
  requiredCount: number;
  onCompletedChange: (ids: string[]) => void;
}) {
  const [codeById, setCodeById] = useState<Record<string, string>>(() =>
    Object.fromEntries(exercises.map((ex) => [ex.id, ex.starterCode])),
  );
  const [traceById, setTraceById] = useState<Record<string, string>>({});
  const [gradingById, setGradingById] = useState<Record<string, GradingResult>>(
    {},
  );
  const [explanationById, setExplanationById] = useState<Record<string, string>>(
    {},
  );
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [errorById, setErrorById] = useState<Record<string, string>>({});

  if (exercises.length === 0) return null;

  const solvedCount = completedIds.length;
  const sortedExercises = [...exercises].sort((a, b) => a.order - b.order);

  const handleGrade = async (ex: PracticeExercise) => {
    setSubmittingId(ex.id);
    setErrorById((prev) => ({ ...prev, [ex.id]: '' }));
    try {
      const data = await apiRequest<{
        grading: GradingResult;
        completedExercises: string[];
        explanationAr: string | null;
      }>('/code/grade-function', {
        method: 'POST',
        body: {
          lessonId,
          exerciseId: ex.id,
          sourceCode:
            ex.kind === 'trace'
              ? ex.starterCode
              : (codeById[ex.id] ?? ex.starterCode),
          traceAnswer: ex.kind === 'trace' ? (traceById[ex.id] ?? '') : undefined,
        },
      });
      setGradingById((prev) => ({ ...prev, [ex.id]: data.grading }));
      if (data.explanationAr) {
        setExplanationById((prev) => ({
          ...prev,
          [ex.id]: data.explanationAr!,
        }));
      }
      onCompletedChange(data.completedExercises);
    } catch (err) {
      setErrorById((prev) => ({
        ...prev,
        [ex.id]:
          err instanceof ApiClientError
            ? err.message
            : 'تعذر تقييم التمرين حالياً',
      }));
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section aria-label="التمارين العملية المتدرجة" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Code2
            className="h-5 w-5 text-[var(--color-mint)]"
            aria-hidden="true"
          />
          <h2 className="text-[19px] font-bold text-[var(--text-primary)]">
            تمارين تطبيقية متدرجة ({solvedCount}/{sortedExercises.length})
          </h2>
        </div>
        {requiredCount > 0 ? (
          <span
            className={[
              'rounded-full px-3 py-1 text-[12px] font-semibold border',
              solvedCount >= requiredCount
                ? 'bg-[var(--color-mint-soft)] text-[var(--color-mint)] border-[var(--color-mint)]/35'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
            ].join(' ')}
          >
            المطلوب لاجتياز الدرس: {requiredCount} تمارين على الأقل + سؤال البوابة
          </span>
        ) : null}
      </div>

      <div className="space-y-4">
        {sortedExercises.map((ex) => {
          const isSolved = completedIds.includes(ex.id);
          const diffMeta = DIFFICULTY_META[ex.difficulty];
          const grading = gradingById[ex.id];
          const errMsg = errorById[ex.id];

          return (
            <Card
              key={ex.id}
              variant="surface"
              className={[
                'p-5 space-y-4 transition-colors',
                isSolved ? 'border-[var(--color-mint)]/45' : '',
              ].join(' ')}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={[
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                        diffMeta.badgeClass,
                      ].join(' ')}
                    >
                      {diffMeta.label}
                    </span>
                    {ex.sourceRef ? (
                      <span className="rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                        مُحوّل من {ex.sourceRef.sourceTrack}:{' '}
                        <span className="ltr-inline">
                          {ex.sourceRef.sourceProblem}
                        </span>
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-[17px] font-bold text-[var(--text-primary)]">
                    {ex.titleAr}{' '}
                    <span className="ltr-inline text-[13px] font-medium text-[var(--text-secondary)]">
                      ({ex.titleEn})
                    </span>
                  </h3>
                </div>

                {isSolved ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-mint-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--color-mint)]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>تم الحل</span>
                  </span>
                ) : null}
              </div>

              <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                {ex.promptAr}
              </p>

              {ex.functionSignature ? (
                <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-[var(--text-secondary)]">
                    التوقيع المطلوب:
                  </span>
                  <code className="font-code text-[13px] text-[var(--color-mint)] ltr-inline">
                    {ex.functionSignature}
                  </code>
                </div>
              ) : null}

              {ex.sampleCalls && ex.sampleCalls.length > 0 ? (
                <div className="rounded-xl bg-[var(--bg-elevated)]/70 p-3 space-y-1.5 text-[12px]">
                  <p className="font-semibold text-[var(--text-primary)]">
                    أمثلة متوقعة:
                  </p>
                  {ex.sampleCalls.map((sc, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 font-code text-[var(--text-secondary)] ltr-inline w-full"
                    >
                      <span>{sc.input}</span>
                      <span className="text-[var(--color-mint)]">
                        → {sc.expected}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {ex.edgeCasesAr && ex.edgeCasesAr.length > 0 ? (
                <div className="text-[12px] text-[var(--color-warning)] flex flex-wrap items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>حالات حدية: {ex.edgeCasesAr.join(' • ')}</span>
                </div>
              ) : null}

              {ex.kind === 'trace' ? (
                <div className="space-y-3">
                  <CodeBlock code={ex.starterCode} showLineNumbers />
                  <div>
                    <label
                      htmlFor={`trace-${ex.id}`}
                      className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
                    >
                      توقّع المخرجات بالضبط:
                    </label>
                    <input
                      id={`trace-${ex.id}`}
                      type="text"
                      dir="ltr"
                      value={traceById[ex.id] ?? ''}
                      onChange={(e) =>
                        setTraceById((prev) => ({
                          ...prev,
                          [ex.id]: e.target.value,
                        }))
                      }
                      placeholder="مثال: 7 -7"
                      className="w-full rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 font-code text-[14px] text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label
                    htmlFor={`code-${ex.id}`}
                    className="block text-[12px] font-medium text-[var(--text-secondary)]"
                  >
                    اكتب الدالة المطلوبة هنا (بدون int main — تُختبر داخل منصة الاختبار):
                  </label>
                  <textarea
                    id={`code-${ex.id}`}
                    dir="ltr"
                    rows={6}
                    value={codeById[ex.id] ?? ex.starterCode}
                    onChange={(e) =>
                      setCodeById((prev) => ({
                        ...prev,
                        [ex.id]: e.target.value,
                      }))
                    }
                    className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[#070C1A] p-3.5 font-code text-[13px] leading-relaxed text-[#E7EEFF] focus:border-[var(--color-mint)] focus:outline-none"
                  />
                </div>
              )}

              {errMsg ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--color-error)]/40 bg-[#F07883]/10 px-3.5 py-2.5 text-[13px] text-[var(--color-error)]"
                >
                  {errMsg}
                </div>
              ) : null}

              {grading ? (
                <div
                  className={[
                    'rounded-[14px] border p-3.5 space-y-2 text-[13px]',
                    grading.passed
                      ? 'border-[var(--color-mint)]/45 bg-[var(--color-mint-soft)]/60'
                      : 'border-[var(--color-error)]/45 bg-[#F07883]/10',
                  ].join(' ')}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                      {grading.passed ? (
                        <CheckCircle2
                          className="h-4 w-4 text-[var(--color-mint)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="h-4 w-4 text-[var(--color-error)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {grading.passed
                          ? `اجتاز التمرين (${grading.passedTests}/${grading.totalTests})`
                          : `لم يجتز جميع الاختبارات (${grading.passedTests}/${grading.totalTests})`}
                      </span>
                    </span>
                    <span className="rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      {grading.providerLabel}
                    </span>
                  </div>

                  {grading.mockDisclaimerAr ? (
                    <p className="flex items-center gap-1.5 text-[12px] text-[var(--color-warning)]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{grading.mockDisclaimerAr}</span>
                    </p>
                  ) : null}

                  {grading.compileOutput ? (
                    <pre className="rounded-xl bg-[#070C1A] p-2.5 font-code text-[12px] text-[var(--color-error)] overflow-x-auto">
                      {grading.compileOutput}
                    </pre>
                  ) : null}

                  {grading.results.length > 0 ? (
                    <ul className="space-y-1">
                      {grading.results.map((r) => (
                        <li
                          key={r.testId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-card)]/70 px-3 py-1.5 text-[12px]"
                        >
                          <span className="text-[var(--text-primary)]">
                            {r.passed ? '✓' : '✗'} {r.descriptionAr}
                          </span>
                          <span className="font-code text-[var(--text-secondary)] ltr-inline">
                            {r.actualOutput}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {explanationById[ex.id] ? (
                    <p className="pt-1 text-[13px] text-[var(--text-primary)]/90">
                      💡 {explanationById[ex.id]}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant={isSolved ? 'outline' : 'mint'}
                  isLoading={submittingId === ex.id}
                  onClick={() => void handleGrade(ex)}
                  className="min-h-[40px] px-4 py-1.5 text-[13px]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>تحقق من الحل</span>
                  </span>
                </Button>

                {ex.totalTestCount ? (
                  <span className="text-[12px] text-[var(--text-muted)]">
                    {ex.visibleTestCount ?? 0} اختبارات ظاهرة +{' '}
                    {(ex.totalTestCount ?? 0) - (ex.visibleTestCount ?? 0)} اختبار مخفي
                  </span>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
