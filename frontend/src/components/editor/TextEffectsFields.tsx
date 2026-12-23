import { ExtensionFillEditor } from '@/components/editor/ExtensionFillEditor';
import { Input } from '@/components/primitives/Input';
import { NumberInput } from '@/components/primitives/NumberInput';
import type { PlaceholderStyles } from '@/types';
import {
  DEFAULT_TEXT_SHADOW,
  textFillFromStyles,
} from '@/features/editor/utils/textEffects';

interface TextEffectsFieldsProps {
  styles: PlaceholderStyles;
  onPatch: (patch: Partial<PlaceholderStyles>) => void;
  onCommit?: () => void;
  compact?: boolean;
}

export function TextEffectsFields({
  styles,
  onPatch,
  onCommit,
  compact,
}: TextEffectsFieldsProps) {
  const patch = (next: Partial<PlaceholderStyles>) => {
    onCommit?.();
    onPatch(next);
  };

  const shadow = styles.textShadow;

  return (
    <div className="space-y-3">
      <div>
        {!compact && (
          <p className="mb-2 text-[11px] font-medium text-muted-foreground">Text fill</p>
        )}
        <ExtensionFillEditor
          fill={textFillFromStyles(styles)}
          allowedTypes={['color', 'gradient']}
          compact={compact}
          onChange={(textFill) =>
            patch({
              textFill,
              ...(textFill.type === 'color' && textFill.color ? { color: textFill.color } : {}),
            })
          }
        />
      </div>

      <div>
        {!compact && (
          <p className="mb-2 text-[11px] font-medium text-muted-foreground">Shadow</p>
        )}
        <label className="flex items-center gap-2 text-[11px]">
          <input
            type="checkbox"
            checked={Boolean(shadow?.enabled)}
            onChange={(e) =>
              patch({
                textShadow: e.target.checked
                  ? { ...DEFAULT_TEXT_SHADOW, ...shadow, enabled: true }
                  : {
                      enabled: false,
                      offsetX: shadow?.offsetX ?? DEFAULT_TEXT_SHADOW.offsetX,
                      offsetY: shadow?.offsetY ?? DEFAULT_TEXT_SHADOW.offsetY,
                      blur: shadow?.blur ?? DEFAULT_TEXT_SHADOW.blur,
                      color: shadow?.color ?? DEFAULT_TEXT_SHADOW.color,
                    },
              })
            }
          />
          Drop shadow
        </label>
        {shadow?.enabled && (
          <div className="mt-2 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="mb-1 block text-[10px] text-muted-foreground">Offset X</span>
                <NumberInput
                  className="h-8 w-full"
                  value={shadow.offsetX ?? DEFAULT_TEXT_SHADOW.offsetX!}
                  min={-100}
                  step={0.5}
                  shiftStep={1}
                  onChange={(offsetX) =>
                    patch({ textShadow: { ...shadow, enabled: true, offsetX } })
                  }
                />
              </div>
              <div>
                <span className="mb-1 block text-[10px] text-muted-foreground">Offset Y</span>
                <NumberInput
                  className="h-8 w-full"
                  value={shadow.offsetY ?? DEFAULT_TEXT_SHADOW.offsetY!}
                  min={-100}
                  step={0.5}
                  shiftStep={1}
                  onChange={(offsetY) =>
                    patch({ textShadow: { ...shadow, enabled: true, offsetY } })
                  }
                />
              </div>
            </div>
            <div>
              <span className="mb-1 block text-[10px] text-muted-foreground">Blur</span>
              <NumberInput
                className="h-8 w-full"
                value={shadow.blur ?? DEFAULT_TEXT_SHADOW.blur!}
                min={0}
                step={0.5}
                shiftStep={1}
                onChange={(blur) => patch({ textShadow: { ...shadow, enabled: true, blur } })}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={shadow.color?.startsWith('rgba') ? '#000000' : shadow.color ?? '#000000'}
                onChange={(e) =>
                  patch({ textShadow: { ...shadow, enabled: true, color: e.target.value } })
                }
                className="h-8 w-10 cursor-pointer rounded border border-border"
              />
              <Input
                value={shadow.color ?? DEFAULT_TEXT_SHADOW.color!}
                onChange={(e) =>
                  patch({ textShadow: { ...shadow, enabled: true, color: e.target.value } })
                }
                className="h-8 flex-1 font-mono text-xs"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
