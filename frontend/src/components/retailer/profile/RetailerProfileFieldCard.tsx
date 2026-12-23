import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { profileGlassCard } from './profileStyles';

export function RetailerProfileFieldCard({
  label,
  hint,
  meta,
  children,
  className,
}: {
  label: string;
  hint?: string;
  meta?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(profileGlassCard, 'p-4', className)}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          {hint && <p className="mt-0.5 text-[11px] text-muted-foreground/90">{hint}</p>}
        </div>
        {meta && (
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">{meta}</span>
        )}
      </div>
      {children}
    </div>
  );
}
