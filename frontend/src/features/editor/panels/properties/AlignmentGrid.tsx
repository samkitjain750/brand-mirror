import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type AlignMode = 'left' | 'right' | 'top' | 'bottom' | 'center' | 'middle';

const CELLS: { mode: AlignMode; title: string; icon: typeof AlignHorizontalJustifyStart }[] = [
  { mode: 'left', title: 'Align left', icon: AlignHorizontalJustifyStart },
  { mode: 'center', title: 'Align center', icon: AlignHorizontalJustifyCenter },
  { mode: 'right', title: 'Align right', icon: AlignHorizontalJustifyEnd },
  { mode: 'top', title: 'Align top', icon: AlignVerticalJustifyStart },
  { mode: 'middle', title: 'Align middle', icon: AlignVerticalJustifyCenter },
  { mode: 'bottom', title: 'Align bottom', icon: AlignVerticalJustifyEnd },
];

export function CanvasAlignmentGrid({ onAlign }: { onAlign: (mode: AlignMode) => void }) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {CELLS.map(({ mode, title, icon: Icon }) => (
        <button
          key={mode}
          type="button"
          title={title}
          onClick={() => onAlign(mode)}
          className={cn(
            'flex h-8 items-center justify-center rounded-md border border-border/60 bg-background',
            'text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground',
          )}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      ))}
    </div>
  );
}

export function TextAlignRow({
  value,
  onChange,
}: {
  value: 'left' | 'center' | 'right';
  onChange: (align: 'left' | 'center' | 'right') => void;
}) {
  const items = [
    { align: 'left' as const, title: 'Left', icon: AlignHorizontalJustifyStart },
    { align: 'center' as const, title: 'Center', icon: AlignHorizontalJustifyCenter },
    { align: 'right' as const, title: 'Right', icon: AlignHorizontalJustifyEnd },
  ];

  return (
    <div className="grid grid-cols-3 gap-1">
      {items.map(({ align, title, icon: Icon }) => (
        <button
          key={align}
          type="button"
          title={title}
          onClick={() => onChange(align)}
          className={cn(
            'flex h-7 items-center justify-center rounded-md border transition-colors',
            value === align
              ? 'border-primary/60 bg-primary/10 text-primary'
              : 'border-border/60 bg-background text-muted-foreground hover:bg-accent/50',
          )}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      ))}
    </div>
  );
}
