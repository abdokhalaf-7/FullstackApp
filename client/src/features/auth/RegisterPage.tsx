import { UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TelvaLogo } from '../../components/brand/TelvaLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/useAuth';
import { ApiClientError } from '../../lib/apiClient';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (password.length < 8) {
      setErrorMessage('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/map', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('تعذر إنشاء الحساب حالياً');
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
          ابدأ رحلتك في TELVA
        </p>
        <h1 className="text-[26px] font-bold text-[var(--text-primary)]">
          إنشاء حساب جديد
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
              htmlFor="reg-name"
              className="block text-[14px] font-medium text-[var(--text-primary)]"
            >
              الاسم الكامل
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: أحمد محمد"
              className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-email"
              className="block text-[14px] font-medium text-[var(--text-primary)]"
            >
              البريد الإلكتروني
            </label>
            <input
              id="reg-email"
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
              htmlFor="reg-password"
              className="block text-[14px] font-medium text-[var(--text-primary)]"
            >
              كلمة المرور (8 أحرف على الأقل)
            </label>
            <input
              id="reg-password"
              type="password"
              dir="ltr"
              required
              minLength={8}
              autoComplete="new-password"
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
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>إنشاء الحساب</span>
            </span>
          </Button>
        </form>
      </Card>

      <p className="text-center text-[14px] text-[var(--text-secondary)]">
        لديك حساب بالفعل؟{' '}
        <Link
          to="/login"
          className="font-semibold text-[var(--color-mint)] hover:underline"
        >
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}
