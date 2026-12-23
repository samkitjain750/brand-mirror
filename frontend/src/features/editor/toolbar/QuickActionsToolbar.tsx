import { Copy, ClipboardPaste, Trash2, Paintbrush } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { Button } from '@/components/primitives/Button';
import { cn } from '@/lib/utils';

export function QuickActionsToolbar() {
  const {
    selectedIds,
    isPreviewMode,
    duplicateSelection,
    copySelection,
    pasteSelection,
    removeSelected,
    copyStyle,
    pasteStyle,
    clipboard,
    copiedStyle,
  } = useEditorStore();

  if (isPreviewMode || !selectedIds.length) return null;

  const actions = [
    { icon: Copy, label: 'Duplicate', onClick: duplicateSelection, shortcut: '⌘D' },
    { icon: Copy, label: 'Copy', onClick: copySelection, shortcut: '⌘C' },
    {
      icon: ClipboardPaste,
      label: 'Paste',
      onClick: pasteSelection,
      disabled: !clipboard?.length,
      shortcut: '⌘V',
    },
    { icon: Trash2, label: 'Delete', onClick: removeSelected, shortcut: '⌫' },
    {
      icon: Paintbrush,
      label: 'Paste style',
      onClick: pasteStyle,
      disabled: !copiedStyle,
      shortcut: '⌥⌘V',
    },
  ];

  return (
    <div
      className={cn(
        'absolute bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-2xl',
        'select-none border border-border bg-surface/95 px-2 py-1.5 shadow-xl backdrop-blur-md',
      )}
    >
      {actions.map(({ icon: Icon, label, onClick, disabled, shortcut }) => (
        <Button
          key={label}
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2 text-xs"
          disabled={disabled}
          onClick={onClick}
          title={`${label} (${shortcut})`}
        >
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{label}</span>
        </Button>
      ))}
      <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={copyStyle} title="Copy style (⌥⌘C)">
        <Paintbrush className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Copy style</span>
      </Button>
    </div>
  );
}
