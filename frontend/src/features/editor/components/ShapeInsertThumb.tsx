import type { ShapeKind } from '@/types';
import { cn } from '@/lib/utils';

export function ShapeInsertThumb({ kind, className }: { kind: ShapeKind; className?: string }) {
  return (
    <span
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded bg-muted/60',
        className,
      )}
      aria-hidden
    >
      {kind === 'rectangle' && (
        <span className="block h-3.5 w-5 rounded-sm border-2 border-primary/90 bg-primary/25" />
      )}
      {kind === 'ellipse' && (
        <span className="block h-4 w-4 rounded-full border-2 border-primary/90 bg-primary/25" />
      )}
      {kind === 'line' && <span className="block h-0.5 w-5 rounded-full bg-primary" />}
    </span>
  );
}
