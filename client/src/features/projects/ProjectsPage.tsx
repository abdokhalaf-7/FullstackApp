import { CheckCircle2, ChevronLeft, Code2, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { ErrorState, LoadingState } from '../../components/ui/StatusState';
import { apiRequest, ApiClientError } from '../../lib/apiClient';

interface ProjectListItem {
  id: string;
  itemNumber: number;
  title: string;
  slug: string;
  description: string;
  skills: string[];
  acceptanceCriteria: string[];
  progress: {
    status: 'not_started' | 'in_progress' | 'completed';
    completedCriteria: string[];
  };
}

const STATUS_AR: Record<ProjectListItem['progress']['status'], string> = {
  not_started: 'لم يبدأ',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
};

export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ projects: ProjectListItem[] }>(
        '/projects',
      );
      setProjects(data.projects);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'تعذر تحميل المشاريع الختامية',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<{ projects: ProjectListItem[] }>('/projects')
      .then((data) => {
        if (active) {
          setProjects(data.projects);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'تعذر تحميل المشاريع الختامية',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <LoadingState message="جاري تحميل المشاريع..." />;
  if (error) return <ErrorState message={error} onRetry={() => void loadProjects()} />;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-mint)]">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>التطبيق العملي النهائي</span>
        </p>
        <h1 className="text-[26px] font-bold text-[var(--text-primary)]">
          المشاريع الختامية (Capstones)
        </h1>
        <p className="text-[14px] text-[var(--text-secondary)]">
          ثلاثة مشاريع متكاملة لتطبيق مفاهيم C++ من الأساسيات حتى الـ STL وإدارة الذاكرة.
        </p>
      </header>

      <div className="space-y-4">
        {projects.map((project) => (
          <button
            key={project.id}
            type="button"
            onClick={() => navigate(`/projects/${project.slug}`)}
            className="w-full text-right cursor-pointer group"
          >
            <Card
              variant="surface"
              className="p-5 hover:border-[var(--color-mint)]/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-mint)]">
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>مشروع #{project.itemNumber}</span>
                    </span>
                    <span className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1">
                      {project.progress.status === 'completed' ? (
                        <CheckCircle2 className="h-3 w-3 text-[var(--color-mint)]" />
                      ) : null}
                      {STATUS_AR[project.progress.status]}
                    </span>
                  </div>

                  <h2 className="ltr-inline text-[19px] font-bold text-[var(--text-primary)] group-hover:text-[var(--color-mint)] transition-colors">
                    {project.title}
                  </h2>

                  <p className="text-[14px] text-[var(--text-secondary)]">
                    {project.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.skills.map((skill) => (
                      <span
                        key={skill}
                        className="ltr-inline rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <ChevronLeft className="h-5 w-5 text-[var(--text-secondary)] shrink-0 mt-1" />
              </div>
            </Card>
          </button>
        ))}
      </div>
    </div>
  );
}
