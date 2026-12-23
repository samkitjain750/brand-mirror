import type { EditorPlaceholder } from '@/types';
import { NumberInput } from '@/components/primitives/NumberInput';
import { useEditorStore } from '@/store/editorStore';
import {
  getLogoSidePx,
  isLogoPlaceholder,
  logoSidePxToPercent,
} from '@/utils/logoDimensions';
import { CanvasAlignmentGrid } from './AlignmentGrid';
import { CollapsibleSection, PropertyRow, PropertySection } from './shared';
import { useAlignToCanvas } from './useAlignToCanvas';

interface PositionTabProps {
  selected: EditorPlaceholder;
}

export function PositionTab({ selected }: PositionTabProps) {
  const editorJson = useEditorStore((s) => s.editorJson);
  const updatePlaceholder = useEditorStore((s) => s.updatePlaceholder);
  const alignToCanvas = useAlignToCanvas();
  const styles = selected.styles || {};
  const isLogo = isLogoPlaceholder(selected.type);

  return (
    <div className="space-y-3">
      <PropertySection title="Transform">
        <PropertyRow label="X">
          <NumberInput
            variant="inline"
            value={Math.round(selected.x * 10) / 10}
            min={0}
            step={0.5}
            shiftStep={2}
            onChange={(x) => updatePlaceholder(selected.id, { x })}
          />
        </PropertyRow>
        <PropertyRow label="Y">
          <NumberInput
            variant="inline"
            value={Math.round(selected.y * 10) / 10}
            min={0}
            step={0.5}
            shiftStep={2}
            onChange={(y) => updatePlaceholder(selected.id, { y })}
          />
        </PropertyRow>
        {isLogo ? (
          <PropertyRow label="Size">
            <NumberInput
              variant="inline"
              value={getLogoSidePx(selected, editorJson.canvasWidth, editorJson.canvasHeight)}
              min={1}
              integer
              onChange={(sidePx) => {
                const pct = logoSidePxToPercent(
                  sidePx,
                  editorJson.canvasWidth,
                  editorJson.canvasHeight,
                );
                updatePlaceholder(selected.id, {
                  ...pct,
                  styles: { ...styles, size: 'square' },
                });
              }}
            />
          </PropertyRow>
        ) : (
          <>
            <PropertyRow label="Width">
              <NumberInput
                variant="inline"
                value={Math.round(selected.width * 10) / 10}
                min={1}
                step={0.5}
                shiftStep={2}
                onChange={(width) => updatePlaceholder(selected.id, { width })}
              />
            </PropertyRow>
            <PropertyRow label="Height">
              <NumberInput
                variant="inline"
                value={Math.round(selected.height * 10) / 10}
                min={1}
                step={0.5}
                shiftStep={2}
                onChange={(height) => updatePlaceholder(selected.id, { height })}
              />
            </PropertyRow>
          </>
        )}
        <PropertyRow label="Rotation">
          <NumberInput
            variant="inline"
            value={selected.rotation ?? 0}
            min={0}
            integer
            onChange={(rotation) => updatePlaceholder(selected.id, { rotation })}
          />
        </PropertyRow>
        <PropertyRow label="Opacity">
          <NumberInput
            variant="inline"
            value={styles.opacity ?? 100}
            min={0}
            max={100}
            integer
            onChange={(opacity) =>
              updatePlaceholder(selected.id, {
                styles: { ...styles, opacity },
              })
            }
          />
        </PropertyRow>
      </PropertySection>

      <CollapsibleSection title="Align to canvas" defaultOpen>
        <CanvasAlignmentGrid onAlign={alignToCanvas} />
      </CollapsibleSection>
    </div>
  );
}
