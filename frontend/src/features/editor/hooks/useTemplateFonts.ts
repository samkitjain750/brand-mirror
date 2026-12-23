import { useEffect, useMemo } from 'react';
import type { EditorJson } from '@/types';
import { collectFontFamiliesFromEditorJson, preloadTemplateFonts } from '../utils/fonts';

/** Ensures Google Fonts used in a template are loaded before preview/export. */
export function useTemplateFonts(editorJson: EditorJson) {
  const fontKey = useMemo(
    () => collectFontFamiliesFromEditorJson(editorJson).sort().join('\0'),
    [editorJson.placeholders],
  );

  useEffect(() => {
    void preloadTemplateFonts(editorJson);
  }, [editorJson, fontKey]);
}
