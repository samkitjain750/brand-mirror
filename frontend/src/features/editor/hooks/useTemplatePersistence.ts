import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useEditorStore } from '@/store/editorStore';
import { templatesApi } from '@/services';
import { getErrorMessage } from '@/services/api';
import { toast } from '@/components/ui/use-toast';
import { templateEditorUrl } from '@/features/editor/utils/editorRoutes';

import { sanitizeEditorJsonForSave } from '@/features/editor/utils/sanitizeEditorJsonForSave';

function buildPayload() {
  const state = useEditorStore.getState();
  return {
    name: state.templateName.trim(),
    caption: state.templateCaption.trim() || undefined,
    backgroundImage: state.backgroundImage || undefined,
    editorJson: sanitizeEditorJsonForSave(state.serializeForSave(), state.backgroundImage),
  };
}

export function useTemplatePersistence() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const setTemplateMeta = useEditorStore((s) => s.setTemplateMeta);
  const setDraftStatus = useEditorStore((s) => s.setDraftStatus);

  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      const state = useEditorStore.getState();
      if (!state.templateName.trim()) {
        throw new Error('NAME_REQUIRED');
      }
      const payload = buildPayload();
      if (state.templateId) {
        return templatesApi.update(state.templateId, payload);
      }
      return templatesApi.create(payload);
    },
    onSuccess: (res) => {
      const saved = res.data.data;
      setTemplateMeta(saved.name, saved.caption || useEditorStore.getState().templateCaption, saved.id);
      setDraftStatus('saved', new Date().toISOString());
      navigate(templateEditorUrl(saved.id), { replace: true });
      void queryClient.invalidateQueries({ queryKey: ['templates'] });
      void queryClient.invalidateQueries({ queryKey: ['template', saved.id] });
      toast({ title: 'Template saved', description: 'Your draft is stored. You can publish when ready.' });
    },
    onError: (err) => {
      if (err instanceof Error && err.message === 'NAME_REQUIRED') {
        toast({ title: 'Name required', description: 'Enter a template name before saving.', variant: 'destructive' });
        return;
      }
      toast({ title: 'Failed to save', description: getErrorMessage(err), variant: 'destructive' });
      setDraftStatus('error');
    },
  });

  const publishMutation = useMutation({
    mutationFn: async ({
      visibility,
      groupIds,
      name,
      caption,
    }: {
      visibility: 'PUBLIC' | 'PRIVATE';
      groupIds?: string[];
      name: string;
      caption: string;
    }) => {
      const state = useEditorStore.getState();
      const payload = {
        name: name.trim(),
        caption: caption.trim(),
        backgroundImage: state.backgroundImage || undefined,
        editorJson: sanitizeEditorJsonForSave(state.serializeForSave(), state.backgroundImage),
      };
      let id = state.templateId;
      if (id) {
        await templatesApi.update(id, payload);
      } else {
        const created = await templatesApi.create(payload);
        id = created.data.data.id;
        setTemplateMeta(created.data.data.name, created.data.data.caption || caption.trim(), id);
        navigate(templateEditorUrl(id), { replace: true });
      }
      return templatesApi.publish(id, visibility, visibility === 'PUBLIC' ? groupIds : undefined);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
    onError: (err) => {
      toast({ title: 'Failed to publish', description: getErrorMessage(err), variant: 'destructive' });
    },
  });

  return { saveDraftMutation, publishMutation };
}
