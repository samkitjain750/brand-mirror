import { useEditorStore } from '../store/editorStore';

export function buildEditorSnapshot(state: ReturnType<typeof useEditorStore.getState>): string {
  return JSON.stringify({
    templateName: state.templateName.trim(),
    templateCaption: state.templateCaption.trim(),
    backgroundImage: state.backgroundImage ?? null,
    editorJson: state.serializeForSave(),
  });
}

export function getCurrentEditorSnapshot(): string {
  return buildEditorSnapshot(useEditorStore.getState());
}

export function isSnapshotDirty(savedSnapshot: string): boolean {
  return getCurrentEditorSnapshot() !== savedSnapshot;
}
