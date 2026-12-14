import { CheckSquare, Save, Square, Terminal } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ErrorState, LoadingState } from '../../components/ui/StatusState';
import { apiRequest, ApiClientError } from '../../lib/apiClient';

interface ProjectDetail {
  id: string;
  itemNumber: number;
  title: string;
  slug: string;
  description: string;
  goalAr: string;
  skills: string[];
  requirements: string[];
  suggestedSteps: string[];
  acceptanceCriteria: string[];
  starterCode: string;
  progress: {
    status: 'not_started' | 'in_progress' | 'completed';
    completedCriteria: string[];
    notes: string;
    repoUrl: string;
  };
}

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [status, setStatus] = useState<'not_started' | 'in_progress' | 'completed'>(
    'not_started',
  );
  const [completedCriteria, setCompletedCriteria] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const loadProject = useCallback(async () => {
    if (!slug) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ project: ProjectDetail }>(
        `/projects/${slug}`,
      );
      setProject(data.project);
      setStatus(data.project.progress.status);
      setCompletedCriteria(data.project.progress.completedCriteria);
      setNotes(data.project.progress.notes);
      setRepoUrl(data.project.progress.repoUrl);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        navigate('/login', { state: { from: `/projects/${slug}` }, replace: true });
        return;
      }
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر تحميل المشروع',
      );
    } finally {
      setIsLoading(false);
    }
  }, [slug, navigate]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    apiRequest<{ project: ProjectDetail }>(`/projects/${slug}`)
      .then((data) => {
        if (!active) return;
        setProject(data.project);
        setStatus(data.project.progress.status);
        setCompletedCriteria(data.project.progress.completedCriteria);
        setNotes(data.project.progress.notes);
        setRepoUrl(data.project.progress.repoUrl);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          navigate('/login', {
            state: { from: `/projects/${slug}` },
            replace: true,
          });
          return;
        }
        setError(
          err instanceof ApiClientError ? err.message : 'تعذر تحميل المشروع',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, navigate]);

  const toggleCriterion = (criterion: string) => {
    setCompletedCriteria((prev) =>
      prev.includes(criterion)
        ? prev.filter((c) => c !== criterion)
        : [...prev, criterion],
    );
  };

  const handleSave = async () => {
    if (!slug) return;
    setIsSaving(true);
    setSaveFeedback(null);
    setError(null);
    try {
      await apiRequest(`/projects/${slug}/progress`, {
        method: 'PATCH',
        body: { status, completedCriteria, notes, repoUrl },
      });
      setSaveFeedback('تم حفظ تقدم المشروع وملاحظاتك بنجاح.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'تعذر حفظ التقدم');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingState message="جاري تحميل تفاصيل المشروع..." />;
  if (error && !project) {
    return <ErrorState message={error} onRetry={() => void loadProject()} />;
  }
  if (!project) return null;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[13px] font-semibold text-[var(--color-mint)]">
          مشروع ختامي #{project.itemNumber}
        </p>
        <h1 className="ltr-inline text-[28px] font-bold text-[var(--text-primary)]">
          {project.title}
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)]">
          {project.goalAr}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card variant="surface" className="p-5 space-y-3">
          <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
            المتطلبات الأساسية
          </h2>
          <ul className="space-y-2 text-[14px] text-[var(--text-secondary)] list-disc pr-5">
            {project.requirements.map((req) => (
              <li key={req}>{req}</li>
            ))}
          </ul>
        </Card>

        <Card variant="surface" className="p-5 space-y-3">
          <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
            خطوات مقترحة للتنفيذ
          </h2>
          <ol className="space-y-2 text-[14px] text-[var(--text-secondary)] list-decimal pr-5">
            {project.suggestedSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Acceptance Criteria Checklist */}
      <Card variant="surface" className="p-5 space-y-3">
        <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
          معايير القبول (Acceptance Criteria)
        </h2>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
            <span>التقدم في معايير القبول</span>
            <span className="tabular-nums text-[var(--color-mint)] font-semibold">
              {completedCriteria.length}/{project.acceptanceCriteria.length}
            </span>
          </div>
          <ProgressBar
            completed={completedCriteria.length}
            total={project.acceptanceCriteria.length}
            label={`إنجاز معايير القبول ${completedCriteria.length} من ${project.acceptanceCriteria.length}`}
          />
          {project.acceptanceCriteria.map((criterion) => {
            const checked = completedCriteria.includes(criterion);
            return (
              <button
                key={criterion}
                type="button"
                onClick={() => toggleCriterion(criterion)}
                className="flex w-full items-center gap-3 rounded-xl bg-[var(--bg-elevated)] px-4 py-3 text-right cursor-pointer hover:bg-[var(--bg-elevated)]/80"
              >
                {checked ? (
                  <CheckSquare className="h-5 w-5 text-[var(--color-mint)] shrink-0" />
                ) : (
                  <Square className="h-5 w-5 text-[var(--text-secondary)] shrink-0" />
                )}
                <span
                  className={
                    checked
                      ? 'text-[14px] text-[var(--color-mint)]'
                      : 'text-[14px] text-[var(--text-primary)]'
                  }
                >
                  {criterion}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Progress & Notes Form */}
      <Card variant="surface" className="p-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="proj-status"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              حالة المشروع
            </label>
            <select
              id="proj-status"
              value={status}
              onChange={(e) =>
                setStatus(
                  e.target.value as 'not_started' | 'in_progress' | 'completed',
                )
              }
              className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[14px] text-[var(--text-primary)]"
            >
              <option value="not_started">لم يبدأ</option>
              <option value="in_progress">قيد التنفيذ</option>
              <option value="completed">مكتمل</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="proj-repo"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              رابط GitHub (اختياري)
            </label>
            <input
              id="proj-repo"
              type="url"
              dir="ltr"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/username/project"
              className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[14px] text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="proj-notes"
            className="block text-[13px] font-medium text-[var(--text-primary)]"
          >
            ملاحظاتك
          </label>
          <textarea
            id="proj-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="سجل ملاحظاتك أو الأفكار التي طبقتها في المشروع..."
            className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-[14px] text-[var(--text-primary)]"
          />
        </div>

        {error ? (
          <p className="text-[13px] text-[var(--color-error)]">{error}</p>
        ) : null}
        {saveFeedback ? (
          <p className="text-[13px] text-[var(--color-mint)]">{saveFeedback}</p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button
            variant="mint"
            isLoading={isSaving}
            onClick={() => void handleSave()}
          >
            <span className="inline-flex items-center gap-2">
              <Save className="h-4 w-4" />
              <span>حفظ التقدم</span>
            </span>
          </Button>

          <Button
            variant="outline"
            onClick={() =>
              navigate('/playground', {
                state: {
                  starterCode: project.starterCode,
                  lessonTitle: project.title,
                },
              })
            }
          >
            <span className="inline-flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[var(--color-mint)]" />
              <span>بدء الكود في المختبر</span>
            </span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
