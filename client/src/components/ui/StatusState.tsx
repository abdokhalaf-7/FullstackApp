import { AlertTriangle, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';

export function LoadingState({ message = 'جاري التحميل...' }: { message?: string }) {
  return (
    <Card className="p-6 text-center" role="status" aria-live="polite">
      <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-[var(--color-mint)] border-t-transparent" />
      <p className="text-[14px] text-[var(--text-secondary)]">{message}</p>
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <Card className="p-6 text-center space-y-3">
      <Inbox
        className="mx-auto h-8 w-8 text-[var(--text-secondary)]"
        aria-hidden="true"
      />
      <div className="space-y-1">
        <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
          {title}
        </h3>
        {description ? (
          <p className="text-[14px] text-[var(--text-secondary)]">{description}</p>
        ) : null}
      </div>
      {action ? <div className="pt-1 flex justify-center">{action}</div> : null}
    </Card>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="p-6 text-center border-[var(--color-error)]/40" role="alert">
      <AlertTriangle
        className="mx-auto mb-3 h-8 w-8 text-[var(--color-error)]"
        aria-hidden="true"
      />
      <p className="text-[15px] font-medium text-[var(--text-primary)] mb-3">
        {message}
      </p>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          إعادة المحاولة
        </Button>
      ) : null}
    </Card>
  );
}
