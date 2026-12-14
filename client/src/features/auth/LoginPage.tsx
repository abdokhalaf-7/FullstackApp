import { LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { TelvaLogo } from '../../components/brand/TelvaLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/useAuth';
import { ApiClientError } from '../../lib/apiClient';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? '/map';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const user = await login(email.trim(), password);
      if (user.role === 'admin' && from === '/map') {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('تعذر تسجيل الدخول حالياً');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6 space-y-6">
      <header className="space-y-2">
        <TelvaLogo size="md" />
        <p className="text-[13px] font-medium text-[var(--color-mint)]">
          مرحباً بعودتك إلى TELVA
        </p>
        <h1 className="text-[26px] font-bold text-[var(--text-primary)]">
          تسجيل الدخول
        </h1>
      </header>

      <Card variant="surface" className="p-6">
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-[var(--color-error)]/50 bg-[#F07883]/10 px-4 py-3 text-[14px] text-[var(--color-error)]"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-[14px] font-medium text-[var(--text-primary)]"
            >
              البريد الإلكتروني
            </label>
            <input
              id="login-email"
              type="email"
              dir="ltr"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-[14px] font-medium text-[var(--text-primary)]"
            >
              كلمة المرور
            </label>
            <input
              id="login-password"
              type="password"
              dir="ltr"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <Button
            type="submit"
            variant="mint"
            fullWidth
            isLoading={isSubmitting}
          >
            <span className="inline-flex items-center gap-2">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>دخول</span>
            </span>
          </Button>
        </form>

        {import.meta.env.DEV ? (
          <div className="mt-5 border-t border-[var(--border-card)] pt-4 space-y-2">
            <p className="text-[12px] text-[var(--text-secondary)]">
              حسابات التطوير التجريبية (Dev Only):
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="min-h-[40px] py-2 text-[12px]"
                onClick={() => {
                  setEmail('student@cpp-learn.local');
                  setPassword('Student123!');
                }}
              >
                تعبئة طالب (28/56)
              </Button>
              <Button
                variant="outline"
                className="min-h-[40px] py-2 text-[12px]"
                onClick={() => {
                  setEmail('admin@cpp-learn.local');
                  setPassword('Admin123!');
                }}
              >
                تعبئة أدمن (CMS)
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <p className="text-center text-[14px] text-[var(--text-secondary)]">
        ليس لديك حساب؟{' '}
        <Link
          to="/register"
          className="font-semibold text-[var(--color-mint)] hover:underline"
        >
          إنشاء حساب طالب جديد
        </Link>
      </p>
    </div>
  );
}
