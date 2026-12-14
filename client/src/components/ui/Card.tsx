import type { HTMLAttributes, ReactNode } from 'react';

export type CardVariant = 'surface' | 'elevated' | 'gradient';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  surface:
    'bg-[var(--bg-card)] border border-[var(--border-card)]',
  elevated:
    'bg-[var(--bg-elevated)] border border-[var(--border-subtle)]',
  gradient:
    'next-lesson-gradient border border-white/10',
};

export function Card({
  variant = 'surface',
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        'rounded-[22px]',
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
