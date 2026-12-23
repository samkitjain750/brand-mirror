import { useEditorStore } from '@/store/editorStore';
import { CanvasPropertiesPanel } from '@/features/editor/panels/properties/CanvasPropertiesPanel';
import { ImageLogoPropertiesPanel } from '@/features/editor/panels/properties/ImageLogoPropertiesPanel';
import { TextPropertiesPanel } from '@/features/editor/panels/properties/TextPropertiesPanel';
import { ShapePropertiesPanel } from '@/features/editor/panels/properties/ShapePropertiesPanel';
import {
  isImageLikePlaceholder,
  isShapePlaceholder,
  isTextPlaceholder,
} from '@/features/editor/panels/properties/propertyLabels';

export function PropertiesPanel() {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editorJson = useEditorStore((s) => s.editorJson);
  const selected = editorJson.placeholders.find((p) => p.id === selectedIds[0]);

  return (
    <aside className="editor-ui flex w-[272px] shrink-0 flex-col border-l border-border bg-surface">
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {!selected ? (
          <CanvasPropertiesPanel />
        ) : isTextPlaceholder(selected.type) ? (
          <TextPropertiesPanel key={selected.id} selected={selected} />
        ) : isImageLikePlaceholder(selected.type) ? (
          <ImageLogoPropertiesPanel key={selected.id} selected={selected} />
        ) : isShapePlaceholder(selected.type) ? (
          <ShapePropertiesPanel key={selected.id} selected={selected} />
        ) : (
          <TextPropertiesPanel key={selected.id} selected={selected} />
        )}
      </div>
    </aside>
  );
}
