import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useEditorStore } from '@/store/editorStore';
import { templatesApi } from '@/services';
import type { EditorJson } from '@/types';
import { TEMPLATE_ID_SEARCH_PARAM } from '@/features/editor/utils/editorRoutes';

/** Load a saved template from `?template=<id>` so refresh restores the editor. */
export function useTemplateFromUrl() {
  const [searchParams] = useSearchParams();
  const templateIdFromUrl = searchParams.get(TEMPLATE_ID_SEARCH_PARAM);
  const loadTemplate = useEditorStore((s) => s.loadTemplate);
  const resetEditor = useEditorStore((s) => s.resetEditor);
  const loadedIdRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: ['template', templateIdFromUrl],
    queryFn: async () => (await templatesApi.getById(templateIdFromUrl!)).data.data,
    enabled: Boolean(templateIdFromUrl),
    retry: 1,
  });

  useEffect(() => {
    if (!templateIdFromUrl) {
      if (loadedIdRef.current !== null) {
        resetEditor();
        loadedIdRef.current = null;
      }
      return;
    }

    const template = query.data;
    if (!template || loadedIdRef.current === template.id) return;

    loadedIdRef.current = template.id;
    loadTemplate(
      template.id,
      template.name,
      template.caption || '',
      template.backgroundImage || null,
      template.editorJson as EditorJson,
    );
  }, [templateIdFromUrl, query.data, loadTemplate, resetEditor]);

  return {
    templateIdFromUrl,
    isLoadingTemplate: Boolean(templateIdFromUrl) && query.isLoading,
    templateLoadError: query.isError ? query.error : null,
  };
}
