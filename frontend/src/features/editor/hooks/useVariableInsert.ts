import { useCallback } from 'react';
import { useEditorStore } from '../store/editorStore';
import { createPlaceholderForVariable } from '../utils/variables';
import { trackRecentVariable } from '../utils/variableRecent';

export function useVariableInsert() {
  const editorJson = useEditorStore((s) => s.editorJson);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updatePlaceholder = useEditorStore((s) => s.updatePlaceholder);
  const addPlaceholder = useEditorStore((s) => s.addPlaceholder);
  const commitHistory = useEditorStore((s) => s.commitHistory);

  const selected = editorJson.placeholders.find((p) => p.id === selectedIds[0]);
  const canAppendToSelectedText =
    selected?.type === 'TEXT' ||
    selected?.type === 'MFG_ADDRESS' ||
    selected?.type === 'RET_ADDRESS';

  const insertVariable = useCallback(
    (key: string, label: string) => {
      trackRecentVariable(key);
      if (selected && canAppendToSelectedText) {
        commitHistory();
        updatePlaceholder(selected.id, {
          text: (selected.text || '') + key,
          ...(!selected.name?.trim() ? { name: label } : {}),
        });
        return;
      }
      const placeholder = createPlaceholderForVariable(key, label, editorJson.placeholders.length);
      addPlaceholder(placeholder);
    },
    [
      addPlaceholder,
      canAppendToSelectedText,
      commitHistory,
      editorJson.placeholders.length,
      selected,
      updatePlaceholder,
    ],
  );

  return { insertVariable };
}
