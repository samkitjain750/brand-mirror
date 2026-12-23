import { useState } from 'react';
import { Bold, Italic, Underline } from 'lucide-react';
import type { EditorPlaceholder } from '@/types';
import { NumberInput } from '@/components/primitives/NumberInput';
import { useEditorStore } from '@/store/editorStore';
import { TextAlignRow } from './AlignmentGrid';
import { PositionTab } from './PositionTab';
import { TextContentTab } from './TextContentTab';
import {
  CollapsibleSection,
  IconToggle,
  PropertyPanelHeader,
  PropertyRow,
  PropertySection,
  PropertySelect,
  PropertyTabs,
} from './shared';
import { getPropertyHeader } from './propertyLabels';
import { PremiumFontPicker } from '@/features/editor/components/PremiumFontPicker';
import { DEFAULT_FONT_FAMILY } from '@/features/editor/utils/fonts';
import { TextEffectsFields } from '@/components/editor/TextEffectsFields';

const TABS = [
  { id: 'content', label: 'Content' },
  { id: 'style', label: 'Style' },
  { id: 'position', label: 'Position' },
];

interface TextPropertiesPanelProps {
  selected: EditorPlaceholder;
}

export function TextPropertiesPanel({ selected }: TextPropertiesPanelProps) {
  const [tab, setTab] = useState('content');
  const updatePlaceholder = useEditorStore((s) => s.updatePlaceholder);
  const commitHistory = useEditorStore((s) => s.commitHistory);
  const styles = selected.styles || {};
  const header = getPropertyHeader(selected);

  const toggleStyle = (key: 'fontWeight' | 'fontStyle' | 'textDecoration', on: string, off: string) => {
    commitHistory();
    updatePlaceholder(selected.id, {
      styles: { ...styles, [key]: styles[key] === on ? off : on },
    });
  };

  return (
    <>
      <PropertyPanelHeader title={header.title} subtitle={header.subtitle} />
      <PropertyTabs tabs={TABS} active={tab} onChange={setTab} />
      <div className="space-y-3 p-3">
        {tab === 'content' && (
          <TextContentTab
            placeholderId={selected.id}
            name={selected.name || ''}
            text={selected.text || ''}
            onCommit={commitHistory}
            onUpdateName={(name) => updatePlaceholder(selected.id, { name })}
            onUpdateText={(text) => updatePlaceholder(selected.id, { text })}
          />
        )}

        {tab === 'style' && (
          <div className="space-y-3">
            <PropertySection title="Typography">
              <PropertyRow label="Font">
                <PremiumFontPicker
                  value={styles.fontFamily || DEFAULT_FONT_FAMILY}
                  onChange={(fontFamily) =>
                    updatePlaceholder(selected.id, { styles: { ...styles, fontFamily } })
                  }
                />
              </PropertyRow>
              <PropertyRow label="Size">
                <NumberInput
                  variant="inline"
                  value={typeof styles.fontSize === 'number' ? styles.fontSize : Number(styles.fontSize) || 12}
                  min={1}
                  integer
                  onChange={(fontSize) => {
                    commitHistory();
                    updatePlaceholder(selected.id, {
                      styles: { ...styles, fontSize, autoScale: false },
                    });
                  }}
                />
              </PropertyRow>
            </PropertySection>

            <PropertySection title="Fill & effects">
              <TextEffectsFields
                styles={styles}
                onCommit={commitHistory}
                onPatch={(patch) =>
                  updatePlaceholder(selected.id, { styles: { ...styles, ...patch } })
                }
              />
            </PropertySection>

            <PropertySection title="Formatting">
              <div className="grid grid-cols-3 gap-1">
                <IconToggle
                  active={styles.fontWeight === 'bold'}
                  onClick={() => toggleStyle('fontWeight', 'bold', 'normal')}
                  title="Bold"
                >
                  <Bold className="h-3.5 w-3.5" />
                </IconToggle>
                <IconToggle
                  active={styles.fontStyle === 'italic'}
                  onClick={() => toggleStyle('fontStyle', 'italic', 'normal')}
                  title="Italic"
                >
                  <Italic className="h-3.5 w-3.5" />
                </IconToggle>
                <IconToggle
                  active={styles.textDecoration === 'underline'}
                  onClick={() => toggleStyle('textDecoration', 'underline', 'none')}
                  title="Underline"
                >
                  <Underline className="h-3.5 w-3.5" />
                </IconToggle>
              </div>
            </PropertySection>

            <PropertySection title="Alignment">
              <TextAlignRow
                value={(styles.align as 'left' | 'center' | 'right') || 'center'}
                onChange={(align) => {
                  commitHistory();
                  updatePlaceholder(selected.id, { styles: { ...styles, align } });
                }}
              />
            </PropertySection>

            <PropertySection title="Spacing">
              <PropertyRow label="Line H">
                <NumberInput
                  variant="inline"
                  value={typeof styles.lineHeight === 'number' ? styles.lineHeight : 1.2}
                  min={0.1}
                  step={0.1}
                  shiftStep={0.5}
                  onChange={(lineHeight) => {
                    commitHistory();
                    updatePlaceholder(selected.id, { styles: { ...styles, lineHeight } });
                  }}
                />
              </PropertyRow>
              <PropertyRow label="Tracking">
                <NumberInput
                  variant="inline"
                  value={typeof styles.letterSpacing === 'number' ? styles.letterSpacing : 0}
                  min={0}
                  step={0.5}
                  shiftStep={1}
                  onChange={(letterSpacing) => {
                    commitHistory();
                    updatePlaceholder(selected.id, { styles: { ...styles, letterSpacing } });
                  }}
                />
              </PropertyRow>
            </PropertySection>

            <CollapsibleSection title="Advanced">
              <label className="flex items-center gap-2 text-[11px]">
                <input
                  type="checkbox"
                  checked={Boolean(styles.autoScale)}
                  onChange={(e) =>
                    updatePlaceholder(selected.id, {
                      styles: { ...styles, autoScale: e.target.checked },
                    })
                  }
                />
                Auto-scale to fit
              </label>
              {styles.autoScale && (
                <>
                  <PropertyRow label="Min">
                    <NumberInput
                      variant="inline"
                      value={styles.minFontSize ?? 8}
                      min={1}
                      integer
                      onChange={(minFontSize) =>
                        updatePlaceholder(selected.id, { styles: { ...styles, minFontSize } })
                      }
                    />
                  </PropertyRow>
                  <PropertyRow label="Max">
                    <NumberInput
                      variant="inline"
                      value={styles.maxFontSize ?? 72}
                      min={1}
                      integer
                      onChange={(maxFontSize) =>
                        updatePlaceholder(selected.id, { styles: { ...styles, maxFontSize } })
                      }
                    />
                  </PropertyRow>
                </>
              )}
              <PropertyRow label="Transform">
                <PropertySelect
                  value={styles.textTransform || 'none'}
                  onChange={(textTransform) => {
                    commitHistory();
                    updatePlaceholder(selected.id, {
                      styles: {
                        ...styles,
                        textTransform: textTransform as 'none' | 'uppercase' | 'lowercase' | 'capitalize',
                      },
                    });
                  }}
                >
                  <option value="none">None</option>
                  <option value="uppercase">Uppercase</option>
                  <option value="lowercase">Lowercase</option>
                  <option value="capitalize">Capitalize</option>
                </PropertySelect>
              </PropertyRow>
            </CollapsibleSection>
          </div>
        )}

        {tab === 'position' && <PositionTab selected={selected} />}
      </div>
    </>
  );
}
