import { cn } from '@/lib/utils';

export function PropertyPanelHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="border-b border-border/60 px-3 py-2.5">
      <p className="truncate text-sm font-semibold leading-tight">{title}</p>
      <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
    </div>
  );
}

export function PropertyTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex border-b border-border/60 px-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={cn(
            'flex-1 border-b-2 px-2 py-2 text-[11px] font-medium transition-colors',
            active === tab.id
              ? 'border-primary text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function PropertySection({
  title,
  children,
  className,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      {title && (
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      )}
      {children}
    </div>
  );
}

export function PropertyRow({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span className="w-[72px] shrink-0 text-[11px] text-muted-foreground">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function IconToggle({
  active,
  onClick,
  title,
  children,
  className,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        'flex h-7 items-center justify-center rounded-md border transition-colors',
        active
          ? 'border-primary/60 bg-primary/10 text-primary'
          : 'border-border/60 bg-background text-muted-foreground hover:bg-accent/50 hover:text-foreground',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PropertySelect({
  value,
  onChange,
  children,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'h-7 w-full rounded-md border border-border/60 bg-background px-2 text-[11px] outline-none focus:border-primary/50',
        className,
      )}
    >
      {children}
    </select>
  );
}

export function CollapsibleSection({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-md border border-border/50" open={defaultOpen}>
      <summary className="cursor-pointer list-none px-2.5 py-2 text-[11px] font-medium text-muted-foreground marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between">
          {title}
          <span className="text-[10px] opacity-60 group-open:rotate-180">▼</span>
        </span>
      </summary>
      <div className="space-y-2 border-t border-border/40 px-2.5 py-2">{children}</div>
    </details>
  );
}
