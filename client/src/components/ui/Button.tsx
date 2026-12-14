import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'mint' | 'blue' | 'outline' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  isLoading?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  mint: 'bg-[var(--color-mint)] text-[#111317] font-bold hover:brightness-95 active:scale-[0.99] shadow-[0_6px_20px_rgba(205,246,64,0.16)]',
  blue: 'bg-[var(--color-blue)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-semibold hover:bg-[var(--color-blue-hover)] active:scale-[0.99]',
  outline:
    'bg-transparent text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] font-medium',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] font-medium',
};

export function Button({
  variant = 'blue',
  fullWidth = false,
  isLoading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-[18px] px-5 py-3 min-h-[48px] text-[15px] transition-all duration-150 cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {isLoading ? (
        <span
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
