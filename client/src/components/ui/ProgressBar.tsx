interface ProgressBarProps {
  completed: number;
  total: number;
  label?: string;
}

export function ProgressBar({ completed, total, label }: ProgressBarProps) {
  const safeTotal = total > 0 ? total : 1;
  const percentage = Math.min(
    100,
    Math.max(0, Math.round((completed / safeTotal) * 100)),
  );

  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-[#1C2645]"
      role="progressbar"
      aria-valuenow={completed}
      aria-valuemin={0}
      aria-valuemax={safeTotal}
      aria-label={label ?? `${completed} من ${safeTotal}`}
    >
      <div
        className="h-full rounded-full bg-[var(--color-mint)] transition-all duration-300"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
