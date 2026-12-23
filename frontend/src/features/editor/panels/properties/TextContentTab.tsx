import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/primitives/Input';
import {
  TEXT_CONTENT_TEMPLATES,
  VARIABLE_DEFINITIONS,
  getVariableDefinition,
  getVariableKeyForLabel,
  insertTextAtSelection,
} from '@/features/editor/utils/variables';
import { PropertyRow, PropertySection, PropertySelect } from './shared';

interface TextContentTabProps {
  placeholderId: string;
  name: string;
  text: string;
  onCommit: () => void;
  onUpdateName: (name: string) => void;
  onUpdateText: (text: string) => void;
}

export function TextContentTab({
  placeholderId,
  name,
  text,
  onCommit,
  onUpdateName,
  onUpdateText,
}: TextContentTabProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState(text);
  const [nameDraft, setNameDraft] = useState(name);
  const [templateKey, setTemplateKey] = useState('');
  const [variableKey, setVariableKey] = useState('');

  useEffect(() => {
    setDraft(text);
    setNameDraft(name);
  }, [placeholderId, text, name]);

  const applyText = (next: string, cursor?: number) => {
    setDraft(next);
    if (next !== text) {
      onCommit();
      onUpdateText(next);
    }
    if (cursor != null) {
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(cursor, cursor);
      });
    }
  };

  const insertSnippet = (snippet: string, variableLabel?: string) => {
    const el = textareaRef.current;
    if (!el) {
      applyText(draft + snippet);
    } else {
      const { next, cursor } = insertTextAtSelection(
        draft,
        snippet,
        el.selectionStart,
        el.selectionEnd,
      );
      applyText(next, cursor);
    }

    if (variableLabel && !nameDraft.trim()) {
      setNameDraft(variableLabel);
      onCommit();
      onUpdateName(variableLabel);
    }
  };

  const textVariables = VARIABLE_DEFINITIONS.filter((v) => v.kind !== 'logo');

  return (
    <div className="space-y-3">
      <PropertySection title="Variable source">
        <Input
          value={nameDraft}
          placeholder="e.g. Retailer Name"
          className="h-7 text-[11px]"
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => {
            const nameChanged = nameDraft !== name;
            if (nameChanged) {
              onCommit();
              onUpdateName(nameDraft);
            }
            if (!draft.trim() && nameDraft.trim()) {
              const key = getVariableKeyForLabel(nameDraft);
              if (key) applyText(key);
            }
          }}
        />
      </PropertySection>

      <PropertySection title="Content">
        <textarea
          ref={textareaRef}
          value={draft}
          rows={3}
          className="w-full select-text rounded-md border border-border/60 bg-background px-2 py-1.5 font-mono text-[11px] outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
          placeholder='e.g. "{{retailer_name}}"'
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => applyText(draft)}
        />
      </PropertySection>

      <PropertyRow label="Templates">
        <PropertySelect
          value={templateKey}
          onChange={(key) => {
            setTemplateKey('');
            const template = TEXT_CONTENT_TEMPLATES.find((t) => t.id === key);
            if (template) insertSnippet(template.content);
          }}
        >
          <option value="">Choose…</option>
          {TEXT_CONTENT_TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </PropertySelect>
      </PropertyRow>

      <PropertyRow label="Insert">
        <PropertySelect
          value={variableKey}
          onChange={(key) => {
            setVariableKey('');
            if (!key) return;
            const def = getVariableDefinition(key);
            insertSnippet(key, def?.label);
          }}
        >
          <option value="">Variable…</option>
          {textVariables.map((v) => (
            <option key={v.key} value={v.key}>
              {v.label}
            </option>
          ))}
        </PropertySelect>
      </PropertyRow>
    </div>
  );
}
