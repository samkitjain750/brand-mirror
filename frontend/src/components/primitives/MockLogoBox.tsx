import { cn } from '@/lib/utils';

export type MockLogoBoxProps = {
  /** Short label inside the box (e.g. initials, "MFG", logo name) */
  label?: string;
  className?: string;
  title?: string;
};

/**
 * Dashed placeholder for a brand or store logo. Parent sets size via className.
 */
export function MockLogoBox({ label = 'Logo', className, title }: MockLogoBoxProps) {
  return (
    <div
      role="img"
      aria-label={title ?? `Logo placeholder: ${label}`}
      title={title ?? `Logo placeholder (${label})`}
      className={cn(
        'flex min-h-0 min-w-0 shrink-0 items-center justify-center overflow-hidden',
        'rounded-md border-2 border-dashed border-muted-foreground/45 bg-muted/50',
        'text-[10px] font-semibold uppercase tracking-wide text-muted-foreground',
        className,
      )}
    >
      <span className="max-w-full truncate px-1 text-center leading-none">{label}</span>
    </div>
  );
}
