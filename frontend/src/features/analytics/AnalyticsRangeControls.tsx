import { ChevronDown, FileSpreadsheet, FileText } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Button } from '@/components/primitives/Button';
import type { AnalyticsRange } from './useAnalyticsRange';

export type AnalyticsExportFormat = 'pdf' | 'excel';

interface AnalyticsRangeControlsProps {
  range: AnalyticsRange;
  customStart: string;
  customEnd: string;
  onRangeChange: (range: AnalyticsRange) => void;
  onCustomStartChange: (value: string) => void;
  onCustomEndChange: (value: string) => void;
  onExport?: (format: AnalyticsExportFormat) => void;
  exportDisabled?: boolean;
  exporting?: boolean;
}

export function AnalyticsRangeControls({
  range,
  customStart,
  customEnd,
  onRangeChange,
  onCustomStartChange,
  onCustomEndChange,
  onExport,
  exportDisabled = false,
  exporting = false,
}: AnalyticsRangeControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        className="h-9 rounded-lg border border-border/70 bg-background/40 pl-3 pr-10 text-sm text-muted-foreground"
        value={range}
        onChange={(e) => onRangeChange(e.target.value as AnalyticsRange)}
      >
        <option value="7">Last 7 Days</option>
        <option value="30">Last 30 Days</option>
        <option value="90">Last 90 Days</option>
        <option value="custom">Custom</option>
      </select>
      {range === 'custom' && (
        <>
          <input
            type="date"
            className="h-9 rounded-lg border border-border/70 bg-background/40 px-3 text-sm text-muted-foreground"
            value={customStart}
            onChange={(e) => onCustomStartChange(e.target.value)}
          />
          <input
            type="date"
            className="h-9 rounded-lg border border-border/70 bg-background/40 px-3 text-sm text-muted-foreground"
            value={customEnd}
            onChange={(e) => onCustomEndChange(e.target.value)}
          />
        </>
      )}
      {onExport && (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button variant="outline" size="sm" disabled={exportDisabled || exporting} className="gap-1.5">
              {exporting ? 'Exporting…' : 'Export'}
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 min-w-[160px] rounded-xl border border-border bg-popover p-1 shadow-xl"
            >
              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none hover:bg-accent"
                onSelect={() => onExport('excel')}
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                Excel (.xlsx)
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none hover:bg-accent"
                onSelect={() => onExport('pdf')}
              >
                <FileText className="h-4 w-4 text-blue-500" />
                PDF (.pdf)
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
    </div>
  );
}
