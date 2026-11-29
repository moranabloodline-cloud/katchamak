"use client";

import { useMemo } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DEFAULT_CONTEXT_TYPES, MAX_PROMPT_LABEL, MAX_PROMPT_SOURCES, PROMPT_CONTEXT_TYPES, PROMPT_SOURCE_FIELDS,
  isSceneSynopsisSource, promptBlockLabel, promptContextType, promptSourceKey, promptSourceName, promptSourceText,
  type PromptContextBlock, type PromptContextSettings, type PromptContextType, type PromptSource,
  type promptContextNotes,
} from '@/lib/kachamak/prompt-composition';
import { promptFieldClass as fieldClass } from './PromptChoices';
import { ProjectNotePicker, type NotePickerAction, type NotePickerSource } from './ProjectNotePicker';

export type ContextNotes = ReturnType<typeof promptContextNotes>;
export type ChangeSources = (sources: PromptSource[]) => PromptSource[];

type PickerProps = {
  block: PromptContextBlock;
  notes: ContextNotes;
  choices: NotePickerSource[];
  sources: PromptSource[];
  onChange: (change: ChangeSources) => void;
};

export function AddContext({ block, notes, choices, sources, onChange }: PickerProps) {
  const allowed = block.context?.allowed ?? DEFAULT_CONTEXT_TYPES;
  const sceneSynopsis = block.format === 'scene-synopsis';
  const noteChoices = useMemo(() => choices.map(source => ({
    ...source, groups: source.groups.map(group => ({
      ...group, entries: group.entries.filter(entry => {
        const note = notes.get(entry.node.id);
        if (!note) return false;
        if (sceneSynopsis) return isSceneSynopsisSource(note) && !!promptSourceText(note.node.synopsis);
        const type = promptContextType(note);
        return type && allowed.includes(type);
      }),
    })),
  })).filter(source => sceneSynopsis ? source.name === 'Binder' :
    source.name === 'Codex' ? allowed.includes('codex') : allowed.some(type => type !== 'codex')),
  [allowed, choices, notes, sceneSynopsis]);
  const actions = useMemo(() => {
    const values = new Map<string, { action: NotePickerAction; source: PromptSource }>();
    if (sceneSynopsis) return values;
    if (allowed.includes('manuscript') && choices.some(list => list.name === 'Binder' && list.groups.some(group => group.entries.length))) {
      const source = { scope: 'manuscript', field: 'content' } as const;
      const id = promptSourceKey(source);
      values.set(id, { action: { id, text: 'Full manuscript', icon: 'book' }, source });
    }
    if (allowed.includes('label')) {
      const labels = new Set([...notes.values()].filter(note => note.section === 'binder' || note.section === 'codex')
        .map(note => note.node.label).filter(label => label && label.length <= MAX_PROMPT_LABEL));
      for (const label of [...labels].sort((a, b) => a.localeCompare(b))) {
        const source = { scope: 'label', label, field: 'content' } as const;
        const id = promptSourceKey(source);
        values.set(id, { action: { id, text: 'Label · ' + label, icon: 'label' }, source });
      }
    }
    return values;
  }, [allowed, choices, notes, sceneSynopsis]);
  if (!noteChoices.length || sources.length >= MAX_PROMPT_SOURCES) return null;
  const name = promptBlockLabel(block);
  const first = sources[0];
  const preferred = first && 'noteId' in first && notes.get(first.noteId)?.section === 'codex' ? 'Codex' : 'Binder';
  const add = (source: PromptSource) => onChange(current => {
    if (current.length >= MAX_PROMPT_SOURCES || current.some(item => promptSourceKey(item) === promptSourceKey(source))) return current;
    return block.context?.multiple === false ? [source] : [...current, source];
  });
  return <ProjectNotePicker sources={noteChoices} buttonLabel={'Add context to ' + name} buttonText={block.context?.buttonLabel?.trim()}
    label={'Add context to ' + name} excluded={sources.map(source => 'noteId' in source ? source.noteId : promptSourceKey(source))} preferred={preferred} searchPath
    actions={[...actions.values()].map(entry => entry.action)} onAction={id => {
      const entry = actions.get(id);
      if (entry) add(entry.source);
    }} onPick={noteId => {
      const note = notes.get(noteId);
      if (!note) return;
      const branch = !sceneSynopsis && note.section === 'binder' && note.node.children.length > 0 &&
        (note.node.kind === 'act' || note.node.kind === 'chapter' || note.node.kind === 'folder');
      const fields = Object.keys(PROMPT_SOURCE_FIELDS) as PromptSource['field'][];
      const field = sceneSynopsis ? 'synopsis' : branch ? 'content' : fields.find(key => promptSourceText(note.node[key] ?? ''));
      if (!field) {
        toast.info('This note has no text to add.');
        return;
      }
      add({ noteId, field, scope: branch ? 'branch' : undefined });
    }} />;
}

export function ContextSources(props: PickerProps & { withPicker?: boolean; title?: string }) {
  const { notes, sources, onChange, withPicker = true, title = 'Project notes' } = props;
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1">
        <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
        {withPicker && <AddContext {...props} />}
      </div>
      {sources.map(source => {
        const key = promptSourceKey(source);
        const path = promptSourceName(source, notes) ?? 'Unavailable note';
        return (
          <div className="grid gap-1.5 rounded-md border border-border bg-background/60 p-2" key={key}>
            <span className="break-words text-xs" title={path}>{path}</span>
            <div className="flex items-center gap-1">
              {props.block.format === 'scene-synopsis' ? <span className="flex-1 text-xs text-muted-foreground">Synopsis</span> :
              <select className={fieldClass + ' flex-1 py-1 text-xs'} aria-label={'Content from ' + path}
                value={source.field} onChange={event => {
                  const field = event.target.value as PromptSource['field'];
                  onChange(current => current.map(item => promptSourceKey(item) === key ? { ...item, field } : item));
                }}>
                {Object.entries(PROMPT_SOURCE_FIELDS).map(([field, label]) => <option key={field} value={field}>{label}</option>)}
              </select>}
              <Button type="button" variant="ghost" size="icon" className="size-7" aria-label={'Remove ' + path}
                onClick={() => onChange(current => current.filter(item => promptSourceKey(item) !== key))}>
                <X aria-hidden="true" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ContextSettings({ block, onChange }: {
  block: PromptContextBlock;
  onChange: (patch: Partial<PromptContextSettings>) => void;
}) {
  const settings = block.context;
  const allowed = settings?.allowed ?? DEFAULT_CONTEXT_TYPES;
  return (
    <div className="grid gap-2.5">
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" className="accent-primary" checked={settings?.multiple !== false}
          onChange={event => onChange({ multiple: event.target.checked ? undefined : false })} />
        Allow multiple selections
      </label>
      <fieldset className="grid gap-1.5 rounded-md border border-border p-2">
        <legend className="px-1 text-xs font-medium text-muted-foreground">Allowed content</legend>
        {Object.entries(PROMPT_CONTEXT_TYPES).map(([type, label]) => {
          const kind = type as PromptContextType;
          return <label key={type} className="flex items-center gap-2 text-xs">
            <input type="checkbox" className="accent-primary" checked={allowed.includes(kind)}
              onChange={event => onChange({ allowed: event.target.checked ? [...allowed, kind] : allowed.filter(value => value !== kind) })} />
            {label}
          </label>;
        })}
      </fieldset>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" className="accent-primary" checked={settings?.includeNotes !== false}
          onChange={event => onChange({ includeNotes: event.target.checked ? undefined : false })} />
        Include selected notes in prompt
      </label>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" className="accent-primary" checked={settings?.deduplicate === true}
          onChange={event => onChange({ deduplicate: event.target.checked ? true : undefined })} />
        Skip notes already in this message
      </label>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" className="accent-primary" checked={settings?.customText !== false}
          onChange={event => onChange({ customText: event.target.checked ? undefined : false })} />
        Allow additional text
      </label>
      <label className="grid gap-1">
        <span className="text-xs font-medium text-muted-foreground">Display name</span>
        <input className={fieldClass} maxLength={MAX_PROMPT_LABEL} value={settings?.buttonLabel ?? ''}
          onChange={event => onChange({ buttonLabel: event.target.value })} />
      </label>
    </div>
  );
}
