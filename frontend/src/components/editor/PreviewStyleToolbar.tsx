import { Bold, Italic, MousePointer2, Underline } from 'lucide-react';
import type { EditorPlaceholder } from '@/types';
import { Button } from '@/components/primitives/Button';
import { NumberInput } from '@/components/primitives/NumberInput';
import { isLogoPlaceholder } from '@/utils/logoDimensions';
import { useBrandAssets } from '@/hooks/useBrandAssets';
import { cn } from '@/lib/utils';
import { LogoImageWithFallback } from '@/components/editor/LogoImage';
import { DEFAULT_FONT_FAMILY } from '@/features/editor/utils/fonts';
import { PremiumFontPicker } from '@/features/editor/components/PremiumFontPicker';
import { TextEffectsFields } from '@/components/editor/TextEffectsFields';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

export function PreviewStyleToolbar({
  placeholder,
  onApplyStyle,
  onToggleStyle,
}: {
  placeholder: EditorPlaceholder | null;
  onApplyStyle: (patch: Record<string, unknown>) => void;
  onToggleStyle: (key: 'fontWeight' | 'fontStyle' | 'textDecoration', on: string, off: string) => void;
}) {
  if (!placeholder) {
    return (
      <aside className="flex w-[280px] shrink-0 flex-col border-l border-border/60 bg-surface/80">
        <div className="border-b border-border/60 px-4 py-3">
          <h3 className="text-sm font-semibold">Properties</h3>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-8 text-center">
          <MousePointer2 className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">Click an element on the canvas to edit its properties</p>
        </div>
      </aside>
    );
  }

  const styles = placeholder.styles || {};
  const label = placeholder.name || placeholder.text || placeholder.type.replace(/_/g, ' ');
  const isLogo = isLogoPlaceholder(placeholder.type);
  const brandAssets = useBrandAssets();
  const manufacturerLogos = brandAssets.manufacturerLogos ?? [];

  return (
    <aside
      key={placeholder.id}
      className="flex w-[280px] shrink-0 flex-col border-l border-border/60 bg-surface/80"
    >
      <div className="border-b border-border/60 px-4 py-3">
        <h3 className="text-sm font-semibold">Properties</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{label}</span>
        </p>
        <p className="mt-0.5 text-[10px] text-muted-foreground">Drag or use arrow keys to move</p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {!isLogo && (
          <>
            <Field label="Font">
              <PremiumFontPicker
                value={styles.fontFamily || DEFAULT_FONT_FAMILY}
                onChange={(fontFamily) => onApplyStyle({ fontFamily })}
              />
            </Field>

            <Field label="Size">
              <NumberInput
                className="h-9 w-full"
                value={Number(styles.fontSize ?? 14)}
                min={1}
                integer
                onChange={(fontSize) => onApplyStyle({ fontSize, autoScale: false })}
              />
            </Field>

            <Field label="Fill & effects">
              <TextEffectsFields
                styles={styles}
                compact
                onPatch={(patch) => onApplyStyle(patch as Record<string, unknown>)}
              />
            </Field>

            <Field label="Align">
              <select
                className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                value={(styles.align as string) || 'center'}
                onChange={(e) => onApplyStyle({ align: e.target.value })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </Field>

            <Field label="Case">
              <select
                className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                value={(styles.textTransform as string) || 'none'}
                onChange={(e) => onApplyStyle({ textTransform: e.target.value })}
              >
                <option value="none">Normal</option>
                <option value="uppercase">UPPER</option>
                <option value="lowercase">lower</option>
                <option value="capitalize">Capitalize</option>
              </select>
            </Field>

            <Field label="Letter spacing">
              <NumberInput
                className="h-9 w-full"
                value={Number(styles.letterSpacing ?? 0)}
                min={0}
                step={0.5}
                shiftStep={1}
                onChange={(letterSpacing) => onApplyStyle({ letterSpacing })}
              />
            </Field>

            <Field label="Line height">
              <NumberInput
                className="h-9 w-full"
                value={typeof styles.lineHeight === 'number' ? styles.lineHeight : 1.2}
                min={0.1}
                step={0.1}
                shiftStep={0.5}
                onChange={(lineHeight) => onApplyStyle({ lineHeight })}
              />
            </Field>

            <Field label="Auto-scale to fit">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="rounded border-border"
                  checked={Boolean(styles.autoScale)}
                  onChange={(e) => onApplyStyle({ autoScale: e.target.checked })}
                />
                <span>Shrink text to fit the text box</span>
              </label>
            </Field>

            {styles.autoScale && (
              <>
                <Field label="Min size">
                  <NumberInput
                    className="h-9 w-full"
                    value={styles.minFontSize ?? 8}
                    min={1}
                    integer
                    onChange={(minFontSize) => onApplyStyle({ minFontSize })}
                  />
                </Field>
                <Field label="Max size">
                  <NumberInput
                    className="h-9 w-full"
                    value={styles.maxFontSize ?? 72}
                    min={1}
                    integer
                    onChange={(maxFontSize) => onApplyStyle({ maxFontSize })}
                  />
                </Field>
              </>
            )}

            <Field label="Style">
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant={styles.fontWeight === 'bold' ? 'primary' : 'outline'}
                  size="sm"
                  className="flex-1"
                  onClick={() => onToggleStyle('fontWeight', 'bold', 'normal')}
                >
                  <Bold className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant={styles.fontStyle === 'italic' ? 'primary' : 'outline'}
                  size="sm"
                  className="flex-1"
                  onClick={() => onToggleStyle('fontStyle', 'italic', 'normal')}
                >
                  <Italic className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant={styles.textDecoration === 'underline' ? 'primary' : 'outline'}
                  size="sm"
                  className="flex-1"
                  onClick={() => onToggleStyle('textDecoration', 'underline', 'none')}
                >
                  <Underline className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Field>
          </>
        )}

        {placeholder.type === 'MFG_LOGO' && (
          <Field label="Brand logo">
            {manufacturerLogos.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Upload logos in Settings → Brand Assets.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onApplyStyle({ brandLogoId: undefined })}
                  className={cn(
                    'flex h-14 flex-col items-center justify-center rounded-lg border px-1 text-[10px] transition-colors',
                    !styles.brandLogoId
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/70 text-muted-foreground hover:border-primary/40',
                  )}
                >
                  Primary
                </button>
                {manufacturerLogos.map((logo) => (
                  <button
                    key={logo.id}
                    type="button"
                    onClick={() => onApplyStyle({ brandLogoId: logo.id })}
                    className={cn(
                      'relative flex h-14 min-w-0 items-center justify-center overflow-hidden rounded-lg border bg-[repeating-conic-gradient(hsl(var(--muted)/0.25)_0%_25%,transparent_0%_50%)] bg-[length:10px_10px] px-1 py-1 transition-colors',
                      styles.brandLogoId === logo.id
                        ? 'border-primary ring-2 ring-primary/30'
                        : 'border-border/70 hover:border-primary/40',
                    )}
                    title={logo.name}
                  >
                    <LogoImageWithFallback
                      src={logo.url}
                      alt={logo.name}
                      layout="intrinsic"
                      className="max-h-12 max-w-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </Field>
        )}

        <Field label="Opacity (%)">
          <NumberInput
            className="h-9 w-full"
            value={styles.opacity ?? 100}
            min={0}
            integer
            onChange={(opacity) => onApplyStyle({ opacity })}
          />
        </Field>
      </div>
    </aside>
  );
}
