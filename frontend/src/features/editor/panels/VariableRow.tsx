import { Calendar, GripVertical, Image as ImageIcon, MapPin, Phone, Type } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VariableDefinition, VariableKind } from '../utils/variables';

const KIND_ICONS: Record<VariableKind, typeof Type> = {
  text: Type,
  logo: ImageIcon,
  address: MapPin,
  phone: Phone,
  date: Calendar,
};

interface VariableRowProps {
  variable: VariableDefinition;
  onInsert: (key: string, label: string) => void;
  showCategory?: boolean;
  className?: string;
}

export function VariableRow({ variable, onInsert, showCategory = false, className }: VariableRowProps) {
  const Icon = KIND_ICONS[variable.kind];

  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/x-editor-variable-key', variable.key);
        e.dataTransfer.setData('application/x-editor-variable-label', variable.label);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      onClick={() => onInsert(variable.key, variable.label)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onInsert(variable.key, variable.label);
        }
      }}
      className={cn(
        'group flex h-8 cursor-grab items-center gap-1.5 rounded-md px-1 text-left transition-colors hover:bg-accent/70 active:cursor-grabbing',
        className,
      )}
      title={`${variable.label} · ${variable.key}`}
    >
      <GripVertical className="h-3 w-3 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground/70" />
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={2} />
      <span className="min-w-0 flex-1 truncate text-xs text-foreground/90">
        {showCategory ? variable.label : variable.shortLabel}
      </span>
    </div>
  );
}

export function VariableCategoryHeader({
  title,
  open,
  onToggle,
  count,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex h-7 w-full items-center gap-1.5 rounded-md px-1 text-left transition-colors hover:bg-accent/50"
    >
      <span className="text-[10px] text-muted-foreground">{open ? '▼' : '▶'}</span>
      <span className="flex-1 text-[11px] font-medium text-foreground/80">{title}</span>
      <span className="text-[10px] tabular-nums text-muted-foreground">{count}</span>
    </button>
  );
}
