export const TEMPLATE_EDITOR_PATH = '/manufacturer/editor';
export const TEMPLATE_ID_SEARCH_PARAM = 'template';

export function templateEditorUrl(templateId?: string | null): string {
  if (!templateId) return TEMPLATE_EDITOR_PATH;
  return `${TEMPLATE_EDITOR_PATH}?${TEMPLATE_ID_SEARCH_PARAM}=${encodeURIComponent(templateId)}`;
}
