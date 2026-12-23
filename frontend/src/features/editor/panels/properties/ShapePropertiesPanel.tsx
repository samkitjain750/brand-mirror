import { useState } from 'react';
import type { EditorPlaceholder } from '@/types';
import { useEditorStore } from '@/store/editorStore';
import { PositionTab } from './PositionTab';
import {
  PropertyPanelHeader,
  PropertyRow,
  PropertySection,
  PropertyTabs,
} from './shared';
import { getPropertyHeader } from './propertyLabels';
import type { ExtensionFill, ShapeKind } from '@/types';
import { ExtensionFillEditor } from '@/components/editor/ExtensionFillEditor';
import { shapeFillFromStyles } from '@/features/editor/utils/shapes';

const TABS = [
  { id: 'content', label: 'Style' },
  { id: 'position', label: 'Position' },
];

const SHAPE_OPTIONS: { kind: ShapeKind; label: string }[] = [
  { kind: 'rectangle', label: 'Rectangle' },
  { kind: 'ellipse', label: 'Circle' },
  { kind: 'line', label: 'Line' },
];

interface ShapePropertiesPanelProps {
  selected: EditorPlaceholder;
}

export function ShapePropertiesPanel({ selected }: ShapePropertiesPanelProps) {
  const [tab, setTab] = useState('content');
  const updatePlaceholder = useEditorStore((s) => s.updatePlaceholder);
  const commitHistory = useEditorStore((s) => s.commitHistory);
  const styles = selected.styles || {};
  const header = getPropertyHeader(selected);
  const kind = styles.shapeKind ?? 'rectangle';

  const patchStyles = (patch: Partial<typeof styles>) => {
    commitHistory();
    updatePlaceholder(selected.id, { styles: { ...styles, ...patch } });
  };

  const handleShapeFillChange = (fill: ExtensionFill) => {
    patchStyles({
      shapeFill: fill,
      ...(fill.type === 'color' && fill.color
        ? {
            fillColor: fill.color,
            ...(kind === 'line' ? { strokeColor: fill.color } : {}),
          }
        : {}),
    });
  };

  return (
    <>
      <PropertyPanelHeader title={header.title} subtitle={header.subtitle} />
      <PropertyTabs tabs={TABS} active={tab} onChange={setTab} />
      <div className="space-y-3 p-3">
        {tab === 'content' && (
          <>
            <PropertySection title="Shape">
              <div className="grid grid-cols-3 gap-1">
                {SHAPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.kind}
                    type="button"
                    onClick={() => patchStyles({ shapeKind: opt.kind })}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      kind === opt.kind
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:bg-accent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </PropertySection>

            {kind !== 'line' && (
              <PropertySection title="Fill">
                <ExtensionFillEditor
                  fill={shapeFillFromStyles(styles)}
                  onChange={handleShapeFillChange}
                  allowedTypes={['color', 'gradient']}
                  compact
                />
              </PropertySection>
            )}

            {kind === 'line' && (
              <PropertySection title="Line">
                <ExtensionFillEditor
                  fill={shapeFillFromStyles(styles)}
                  onChange={handleShapeFillChange}
                  allowedTypes={['color', 'gradient']}
                  compact
                />
              </PropertySection>
            )}

            {kind !== 'line' && (
              <PropertyRow label="Stroke">
                <input
                  type="color"
                  value={styles.strokeColor ?? styles.fillColor ?? '#0f172a'}
                  onChange={(e) => patchStyles({ strokeColor: e.target.value })}
                  className="h-8 w-full cursor-pointer rounded border border-border bg-transparent"
                />
              </PropertyRow>
            )}

            <PropertyRow label={kind === 'line' ? 'Thickness' : 'Stroke width'}>
              <input
                type="number"
                min={0}
                max={48}
                value={styles.strokeWidth ?? (kind === 'line' ? 4 : 0)}
                onChange={(e) => patchStyles({ strokeWidth: Number(e.target.value) || 0 })}
                className="h-8 w-full rounded-md border border-border bg-background px-2 text-sm"
              />
            </PropertyRow>

            {kind === 'rectangle' && (
              <PropertyRow label="Corner radius">
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={styles.cornerRadius ?? 8}
                  onChange={(e) => patchStyles({ cornerRadius: Number(e.target.value) || 0 })}
                  className="h-8 w-full rounded-md border border-border bg-background px-2 text-sm"
                />
              </PropertyRow>
            )}

            <PropertyRow label="Opacity">
              <input
                type="range"
                min={0}
                max={100}
                value={styles.opacity ?? 100}
                onChange={(e) => patchStyles({ opacity: Number(e.target.value) })}
                className="w-full"
              />
            </PropertyRow>
          </>
        )}
        {tab === 'position' && <PositionTab selected={selected} />}
      </div>
    </>
  );
}
