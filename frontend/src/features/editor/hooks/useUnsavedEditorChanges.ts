import { useEffect, useRef } from 'react';
import { useEditorStore } from '../store/editorStore';
import { buildEditorSnapshot, getCurrentEditorSnapshot, isSnapshotDirty } from '../utils/editorSnapshot';

/** Tracks the last saved editor snapshot for unsaved-changes detection. */
export function useUnsavedEditorChanges() {
  const templateId = useEditorStore((s) => s.templateId);
  const savedSnapshotRef = useRef(getCurrentEditorSnapshot());

  useEffect(() => {
    savedSnapshotRef.current = getCurrentEditorSnapshot();
  }, [templateId]);

  const isDirty = () => isSnapshotDirty(savedSnapshotRef.current);

  const markSaved = () => {
    savedSnapshotRef.current = getCurrentEditorSnapshot();
  };

  const resetBaseline = () => {
    savedSnapshotRef.current = buildEditorSnapshot(useEditorStore.getState());
  };

  return { isDirty, markSaved, resetBaseline };
}
