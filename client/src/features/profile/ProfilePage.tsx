import { Award, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { ErrorState, LoadingState } from '../../components/ui/StatusState';
import { useAuth } from '../../context/useAuth';
import { apiRequest, ApiClientError } from '../../lib/apiClient';

interface ProgressOverview {
  completedLessons: number;
  totalLessons: number;
  percentage: number;
  lastLessonSlug: string | null;
  unitStats: Array<{
    unitId: string;
    title: string;
    order: number;
    completed: number;
    total: number;
  }>;
  recentAttempts: Array<{
    id: string;
    lessonTitle: string;
    lessonSlug: string;
    score: number;
    passed: boolean;
    submittedAt: string;
  }>;
  projects: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    completedCriteriaCount: number;
    totalCriteriaCount: number;
  }>;
}

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();

  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(user?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadProgress = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<ProgressOverview>('/me/progress');
      setOverview(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر تحميل التقدم',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<ProgressOverview>('/me/progress')
      .then((data) => {
        if (active) {
          setOverview(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError ? err.message : 'تعذر تحميل التقدم',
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

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    setError(null);
    try {
      await apiRequest('/auth/me', {
        method: 'PATCH',
        body: {
          name: name.trim(),
          ...(newPassword
            ? { currentPassword, newPassword }
            : {}),
        },
      });
      setCurrentPassword('');
      setNewPassword('');
      await refreshUser();
      setFeedback('تم تحديث بيانات الحساب بنجاح.');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر تحديث البيانات',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleLogoutAll = async () => {
    try {
      await apiRequest('/auth/logout-all', { method: 'POST' });
    } catch {
      // Fall through to client logout cleanup
    }
    await logout();
    navigate('/login', { replace: true });
  };

  if (isLoading && !overview) {
    return <LoadingState message="جاري تحميل بيانات الملف الشخصي..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <UserIcon className="h-6 w-6 text-[var(--color-mint)]" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-[var(--text-primary)]">
              {user?.name}
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] ltr-inline">
              {user?.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user?.role === 'admin' ? (
            <Link to="/admin">
              <Button variant="blue" className="min-h-[40px] py-2 text-[13px]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  <span>لوحة الإدارة</span>
                </span>
              </Button>
            </Link>
          ) : null}

          <Button
            variant="outline"
            onClick={() => void handleLogout()}
            className="min-h-[40px] py-2 text-[13px]"
          >
            <span className="inline-flex items-center gap-1.5">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>خروج</span>
            </span>
          </Button>
          <Button
            variant="ghost"
            onClick={() => void handleLogoutAll()}
            className="min-h-[40px] py-2 text-[12px] text-[var(--text-secondary)]"
          >
            إنهاء كل الجلسات
          </Button>
        </div>
      </header>

      {error ? <ErrorState message={error} onRetry={() => void loadProgress()} /> : null}

      {overview ? (
        <>
          {/* Completion Summary */}
          <Card variant="surface" className="p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[13px] text-[var(--text-secondary)]">
                إجمالي الإنجاز في المسار
              </p>
              <p className="text-[22px] font-bold text-[var(--text-primary)]">
                {overview.percentage}% مكتمل
              </p>
              {overview.lastLessonSlug ? (
                <Link
                  to={`/lessons/${overview.lastLessonSlug}`}
                  className="inline-block text-[13px] font-semibold text-[var(--color-mint)] hover:underline"
                >
                  استكمال آخر درس ({overview.lastLessonSlug})
                </Link>
              ) : null}
            </div>
            <ProgressRing
              completed={overview.completedLessons}
              total={overview.totalLessons}
              size={84}
            />
          </Card>

          {/* Unit Stats */}
          <Card variant="surface" className="p-5 space-y-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              التقدم حسب الوحدات
            </h2>
            <div className="space-y-3">
              {overview.unitStats.map((u) => (
                <div key={u.unitId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="ltr-inline font-medium text-[var(--text-primary)]">
                      {u.order}. {u.title}
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      {u.completed}/{u.total}
                    </span>
                  </div>
                  <ProgressBar completed={u.completed} total={u.total} />
                </div>
              ))}
            </div>
          </Card>

          {/* Recent Quiz Attempts */}
          <Card variant="surface" className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[var(--color-mint)]" />
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                أحدث محاولات الاختبارات
              </h2>
            </div>

            {overview.recentAttempts.length === 0 ? (
              <p className="text-[14px] text-[var(--text-secondary)]">
                لم تقم بحل أي اختبار بعد.
              </p>
            ) : (
              <div className="space-y-2">
                {overview.recentAttempts.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-4 py-2.5 text-[14px]"
                  >
                    <Link
                      to={`/quizzes/${att.lessonSlug}`}
                      className="ltr-inline font-medium text-[var(--text-primary)] hover:text-[var(--color-mint)]"
                    >
                      {att.lessonTitle}
                    </Link>
                    <span
                      className={
                        att.passed
                          ? 'font-bold text-[var(--color-mint)] tabular-nums'
                          : 'font-bold text-[var(--color-error)] tabular-nums'
                      }
                    >
                      {att.score}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      ) : null}

      {/* Account Settings */}
      <Card variant="surface" className="p-5">
        <h2 className="text-[16px] font-bold text-[var(--text-primary)] mb-4">
          تحديث بيانات الحساب
        </h2>
        <form
          onSubmit={(e) => void handleUpdateProfile(e)}
          className="space-y-3"
        >
          <div className="space-y-1">
            <label
              htmlFor="prof-name"
              className="block text-[13px] text-[var(--text-secondary)]"
            >
              الاسم
            </label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[14px] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="prof-cur-pw"
                className="block text-[13px] text-[var(--text-secondary)]"
              >
                كلمة المرور الحالية (عند التغيير)
              </label>
              <input
                id="prof-cur-pw"
                type="password"
                dir="ltr"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[14px] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="prof-new-pw"
                className="block text-[13px] text-[var(--text-secondary)]"
              >
                كلمة المرور الجديدة
              </label>
              <input
                id="prof-new-pw"
                type="password"
                dir="ltr"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[14px] text-[var(--text-primary)]"
              />
            </div>
          </div>

          {feedback ? (
            <p className="text-[13px] text-[var(--color-mint)]">{feedback}</p>
          ) : null}

          <Button type="submit" variant="mint" isLoading={isSaving}>
            حفظ التعديلات
          </Button>
        </form>
      </Card>
    </div>
  );
}
