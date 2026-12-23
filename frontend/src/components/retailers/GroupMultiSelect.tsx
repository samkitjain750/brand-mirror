import { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { RetailerGroup } from '@/types';
import { cn } from '@/lib/utils';

interface GroupMultiSelectProps {
  groups: RetailerGroup[];
  value: string[];
  onChange: (groupIds: string[]) => void;
  emptyMessage?: string;
  placeholder?: string;
  defaultOpen?: boolean;
}

export function GroupMultiSelect({
  groups,
  value,
  onChange,
  emptyMessage = 'No groups available.',
  placeholder = 'Search groups…',
  defaultOpen = false,
}: GroupMultiSelectProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState('');

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((group) => group.name.toLowerCase().includes(q));
  }, [groups, query]);

  const selectedGroups = useMemo(
    () => groups.filter((group) => value.includes(group.id)),
    [groups, value],
  );

  const toggleGroup = (groupId: string, checked: boolean) => {
    onChange(checked ? [...value, groupId] : value.filter((id) => id !== groupId));
  };

  if (!groups.length) {
    return <p className="text-xs text-muted-foreground">{emptyMessage}</p>;
  }

  const summary =
    selectedGroups.length === 0
      ? 'Select groups…'
      : `${selectedGroups.length} group${selectedGroups.length === 1 ? '' : 's'} selected`;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-left text-sm transition-colors hover:border-primary/30 hover:bg-background/80"
        aria-expanded={open}
      >
        <span className={cn('min-w-0 truncate', selectedGroups.length === 0 && 'text-muted-foreground')}>
          {summary}
        </span>
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </button>

      {!open && selectedGroups.length > 0 && (
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 truncate text-xs text-muted-foreground">
            {selectedGroups.map((g) => g.name).join(', ')}
          </p>
          <button
            type="button"
            className="shrink-0 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            onClick={() => onChange([])}
          >
            Clear
          </button>
        </div>
      )}

      {open && (
        <div className="flex max-h-[min(14rem,36vh)] flex-col overflow-hidden rounded-lg border border-border bg-background">
          <div className="flex shrink-0 items-center gap-2 border-b border-border/60 px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 pr-0.5 scrollbar-thin">
            {filteredGroups.map((group) => {
              const checked = value.includes(group.id);
              return (
                <label
                  key={group.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 transition-colors hover:bg-accent/40',
                    checked && 'bg-primary/5',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => toggleGroup(group.id, e.target.checked)}
                    className="h-4 w-4 shrink-0 rounded border-border accent-primary"
                  />
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: group.color || '#8B5CF6' }}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">{group.name}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {group.members?.length ?? 0} retailers
                  </span>
                </label>
              );
            })}
            {!filteredGroups.length && (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">No groups match your search.</p>
            )}
          </div>
          {selectedGroups.length > 0 && (
            <div className="flex shrink-0 justify-end border-t border-border/60 px-3 py-2">
              <button
                type="button"
                className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                onClick={() => onChange([])}
              >
                Clear selection
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
