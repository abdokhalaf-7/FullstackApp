interface TelvaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TelvaLogoProps['size']>, string> = {
  sm: 'h-8 sm:h-9 w-auto',
  md: 'h-10 sm:h-11 w-auto',
  lg: 'h-12 sm:h-14 w-auto',
};

/**
 * Official TELVA brand asset rendered untouched with original aspect ratio.
 */
export function TelvaLogo({ size = 'md', className = '' }: TelvaLogoProps) {
  return (
    <img
      src="/telva-logo.webp"
      alt="TELVA"
      width={1024}
      height={336}
      decoding="async"
      className={[
        SIZE_CLASSES[size],
        'select-none object-contain rounded-lg',
        className,
      ].join(' ')}
    />
  );
}
