import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useVariableInsert } from '../hooks/useVariableInsert';
import {
  VARIABLES_BY_CATEGORY,
  type VariableCategory,
  type VariableDefinition,
  getVariableDefinition,
} from '../utils/variables';
import { getRecentVariableKeys } from '../utils/variableRecent';
import { VariableCategoryHeader, VariableRow } from './VariableRow';

const CATEGORY_LABELS: Record<VariableCategory, string> = {
  manufacturer: 'Manufacturer',
  retailer: 'Retailer',
  system: 'System',
};

const DEFAULT_OPEN: Record<VariableCategory, boolean> = {
  manufacturer: true,
  retailer: true,
  system: true,
};

interface VariablesListProps {
  className?: string;
  compact?: boolean;
  onInserted?: () => void;
}

export function VariablesList({ className, compact = false, onInserted }: VariablesListProps) {
  const { insertVariable } = useVariableInsert();
  const [query, setQuery] = useState('');
  const [openSections, setOpenSections] = useState(DEFAULT_OPEN);
  const [recentKeys, setRecentKeys] = useState(getRecentVariableKeys);

  const q = query.trim().toLowerCase();

  const filteredByCategory = useMemo(() => {
    const filter = (items: VariableDefinition[]) =>
      !q
        ? items
        : items.filter(
            (v) =>
              v.label.toLowerCase().includes(q) ||
              v.shortLabel.toLowerCase().includes(q) ||
              v.key.toLowerCase().includes(q),
          );

    return {
      manufacturer: filter(VARIABLES_BY_CATEGORY.manufacturer),
      retailer: filter(VARIABLES_BY_CATEGORY.retailer),
      system: filter(VARIABLES_BY_CATEGORY.system),
    };
  }, [q]);

  const recentVariables = useMemo(
    () =>
      recentKeys
        .map((key) => getVariableDefinition(key))
        .filter((v): v is VariableDefinition => Boolean(v))
        .filter(
          (v) =>
            !q ||
            v.label.toLowerCase().includes(q) ||
            v.shortLabel.toLowerCase().includes(q) ||
            v.key.toLowerCase().includes(q),
        ),
    [recentKeys, q],
  );

  const handleInsert = (key: string, label: string) => {
    insertVariable(key, label);
    setRecentKeys(getRecentVariableKeys());
    onInserted?.();
  };

  const toggleSection = (category: VariableCategory) => {
    setOpenSections((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  const showRecent = recentVariables.length > 0 && !compact;

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div className="relative shrink-0 px-2 pb-2 pt-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search variables…"
          className="h-8 w-full rounded-md border-0 bg-accent/40 pl-8 pr-2 text-xs outline-none ring-1 ring-transparent transition-shadow placeholder:text-muted-foreground/70 focus:bg-accent/60 focus:ring-primary/30"
        />
      </div>

      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1 pb-2 scrollbar-thin">
        {showRecent && (
          <div className="mb-1">
            <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
              Recent
            </p>
            {recentVariables.map((variable) => (
              <VariableRow
                key={`recent-${variable.key}`}
                variable={variable}
                onInsert={handleInsert}
                showCategory
              />
            ))}
          </div>
        )}

        {(Object.keys(CATEGORY_LABELS) as VariableCategory[]).map((category) => {
          const items = filteredByCategory[category];
          if (!items.length) return null;
          const isOpen = openSections[category] || Boolean(q);

          return (
            <div key={category} className="mb-0.5">
              {!q && (
                <VariableCategoryHeader
                  title={CATEGORY_LABELS[category]}
                  open={isOpen}
                  onToggle={() => toggleSection(category)}
                  count={items.length}
                />
              )}
              {(isOpen || q) &&
                items.map((variable) => (
                  <VariableRow key={variable.key} variable={variable} onInsert={handleInsert} />
                ))}
            </div>
          );
        })}

        {!recentVariables.length &&
          !filteredByCategory.manufacturer.length &&
          !filteredByCategory.retailer.length &&
          !filteredByCategory.system.length && (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">No variables match your search.</p>
          )}
      </div>
    </div>
  );
}
