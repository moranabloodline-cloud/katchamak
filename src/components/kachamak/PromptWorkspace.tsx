"use client";

import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, ArrowUpRight, Clipboard, LockKeyhole, PanelRight, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isDemoWorkspace } from '@/lib/kachamak/demo-workspace';
import { openProjectNote } from '@/lib/kachamak/note-navigation';
import {
  canIncludeComponent, composePrompt, isPromptComponentLink, isPromptInput,
  makePromptBlock, makePromptComponentLink, promptBlockLabel, promptBlockRole, promptContextNotes, promptLibrary,
  promptSourceText, selectedPromptChoices, togglePromptChoice,
  MAX_PROMPT_BLOCKS, MAX_PROMPT_DESCRIPTION, MAX_PROMPT_LABEL, MAX_PROMPT_SOURCES, MAX_PROMPT_TEXT,
  PROMPT_BLOCK_MENU, PROMPT_BLOCKS, PROMPT_MESSAGES, PROMPT_SOURCE_FIELDS,
  type PromptBlock, type PromptInput, type PromptLibraryEntry, type PromptRole, type PromptSource,
} from '@/lib/kachamak/prompt-composition';
import { useKachamak } from '@/lib/kachamak/store';
import type { NoteNode, Novel, SectionKey } from '@/lib/kachamak/types';
import { findNode } from '@/lib/kachamak/utils';
import { PromptChoiceButtons, PromptChoiceSettings, promptFieldClass as fieldClass } from './PromptChoices';
import { PromptAdvanced } from './PromptAdvanced';
import { PromptComponentPicker, PromptInstructions } from './PromptInstructions';
import { notePickerSource, ProjectNotePicker, type NotePickerSource } from './ProjectNotePicker';

type ContextNotes = ReturnType<typeof promptContextNotes>;
type ChangeSources = (sources: PromptSource[]) => PromptSource[];
const promptViews = { instructions: 'Instructions', advanced: 'Advanced', preview: 'Preview' } as const;
type PromptView = keyof typeof promptViews;
const inputBlockMenu: (keyof typeof PROMPT_BLOCK_MENU)[] = ['input', 'context', 'source-passage', 'preset-instructions', 'preset-length'];

function AddContext({ name, notes, choices, sources, onChange }: {
  name: string;
  notes: ContextNotes;
  choices: NotePickerSource[];
  sources: PromptSource[];
  onChange: (change: ChangeSources) => void;
}) {
  if (sources.length >= MAX_PROMPT_SOURCES) return null;
  return <ProjectNotePicker sources={choices} buttonLabel={'Add context to ' + name} label={'Add context to ' + name}
    excluded={sources.map(source => source.noteId)} preferred={notes.get(sources[0]?.noteId)?.section === 'codex' ? 'Codex' : 'Binder'}
    onPick={noteId => {
      const note = notes.get(noteId)?.node;
      if (!note) return;
      const fields = Object.keys(PROMPT_SOURCE_FIELDS) as PromptSource['field'][];
      const field = fields.find(key => promptSourceText(note[key] ?? ''));
      if (!field) {
        toast.info('This note has no text to add.');
        return;
      }
      onChange(current => current.length >= MAX_PROMPT_SOURCES || current.some(source => source.noteId === noteId)
        ? current : [...current, { noteId, field }]);
    }} />;
}

function ContextSources({ name, notes, choices, sources, onChange }: {
  name: string;
  notes: ContextNotes;
  choices: NotePickerSource[];
  sources: PromptSource[];
  onChange: (change: ChangeSources) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1">
        <h3 className="text-xs font-medium text-muted-foreground">Project notes</h3>
        <AddContext name={name} notes={notes} choices={choices} sources={sources} onChange={onChange} />
      </div>
      {sources.map(source => {
        const path = notes.get(source.noteId)?.path;
        return (
          <div className="grid gap-1.5 rounded-md border border-border bg-background/60 p-2" key={source.noteId}>
            <span className="break-words text-xs" title={path}>{path ?? 'Unavailable note'}</span>
            <div className="flex items-center gap-1">
              <select className={fieldClass + ' flex-1 py-1 text-xs'} aria-label={'Content from ' + (path ?? 'unavailable note')}
                value={source.field} onChange={event => {
                  const field = event.target.value as PromptSource['field'];
                  onChange(current => current.map(item => item.noteId === source.noteId ? { ...item, field } : item));
                }}>
                {Object.entries(PROMPT_SOURCE_FIELDS).map(([field, label]) => <option key={field} value={field}>{label}</option>)}
              </select>
              <Button type="button" variant="ghost" size="icon" className="size-7" aria-label={'Remove ' + (path ?? 'unavailable note')}
                onClick={() => onChange(current => current.filter(item => item.noteId !== source.noteId))}>
                <X aria-hidden="true" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PromptUseInput({ block, from, input, notes, noteChoices, incomplete, onChange, onChangeSources, inputRef }: {
  block: Extract<PromptBlock, { kind: 'input' | 'context' }>;
  from?: PromptLibraryEntry;
  input: PromptInput | undefined;
  notes: ContextNotes;
  noteChoices: NotePickerSource[];
  incomplete: boolean;
  onChange: (patch: PromptInput) => void;
  onChangeSources: (change: ChangeSources) => void;
  inputRef: (element: HTMLElement | null) => void;
}) {
  const label = promptBlockLabel(block);
  const text = input?.text ?? block.text;
  const choices = block.kind === 'input' && block.choices?.options.length ? block.choices : undefined;
  const selected = choices ? selectedPromptChoices(choices, text, input?.choiceIds).map(option => option.id) : [];
  const customLabel = block.kind === 'context' ? 'Additional text' : choices ? 'Custom text' : 'Value for this use';
  const required = block.required && <span className={incomplete ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>Required</span>;
  const description = block.description && <p className="break-words text-xs text-muted-foreground">{block.description}</p>;
  const origin = from && <p className="break-words text-xs text-muted-foreground">From {from.node.title}</p>;
  const customField = (
    <label className="grid min-w-0 gap-1">
      <span className="text-xs text-muted-foreground">{customLabel}</span>
      <textarea className={fieldClass + ' resize-y ' + (choices ? 'min-h-12' : 'min-h-16')}
        aria-label={label + ' ' + customLabel.toLowerCase()} value={text} maxLength={MAX_PROMPT_TEXT}
        onChange={event => onChange({
          text: event.target.value,
          ...(choices && !choices.combineWithText && event.target.value.trim() ? { choiceIds: [] } : {}),
        })} />
    </label>
  );
  if (block.kind === 'context') {
    const sources = input?.sources ?? block.sources;
    return (
      <details ref={inputRef} tabIndex={-1} className="min-w-0 rounded-md border border-border bg-background/70 outline-none focus-visible:ring-2 focus-visible:ring-ring @[580px]:col-span-full">
        <summary className="cursor-pointer break-words px-3 py-2.5 text-sm font-semibold">
          {label} {required && <span className="ml-2 font-normal">{required}</span>}
          {sources.length > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">
            {sources.length} {sources.length === 1 ? 'note' : 'notes'}
          </span>}
        </summary>
        <div className="grid gap-2.5 border-t border-border p-3">
          {origin}
          {description}
          <div className="grid min-w-0 gap-3 @[580px]:grid-cols-2">
            {customField}
            <ContextSources name={label} notes={notes} choices={noteChoices} sources={sources} onChange={onChangeSources} />
          </div>
        </div>
      </details>
    );
  }

  return (
    <div ref={inputRef} tabIndex={-1}
      className="grid min-w-0 content-start gap-2.5 rounded-md border border-border bg-background/70 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="min-w-0 break-words text-sm font-semibold">{label}</h3>
        {required}
      </div>
      {description}
      {origin}
      {choices && <PromptChoiceButtons label={label + ' choices'} choices={choices} selected={selected}
        onSelect={id => onChange({
          choiceIds: togglePromptChoice(choices, selected, id),
          ...(choices.combineWithText ? {} : { text: '' }),
        })}
        onClear={() => onChange({ text: '', choiceIds: [] })} />}
      {customField}
    </div>
  );
}

export function PromptWorkspace({ novel, node, section, blocks, toolsHost, onShowTools }: {
  novel: Novel;
  node: NoteNode;
  section: SectionKey;
  blocks: PromptBlock[];
  toolsHost: HTMLDivElement | null;
  onShowTools: () => void;
}) {
  const [mode, setMode] = useState<PromptView>(() => isDemoWorkspace() ? 'preview' : 'instructions');
  const [selectedBlock, setSelectedBlock] = useState('');
  const [includeRole, setIncludeRole] = useState<PromptRole>();
  const [inputs, setInputs] = useState<ReadonlyMap<string, PromptInput>>(() => new Map());
  const inputElements = useRef(new Map<string, HTMLElement>());
  const readOnly = isDemoWorkspace();
  const component = node.promptComponent === true;
  const instructions = mode === 'instructions';
  const advanced = mode === 'advanced';
  const editing = mode !== 'preview' && !readOnly;
  const editableBlocks = advanced ? blocks.filter(isPromptInput) : blocks;
  const active = editableBlocks.find(block => block.id === selectedBlock) ?? editableBlocks[0];
  const atLimit = blocks.length >= MAX_PROMPT_BLOCKS;
  const notes = useMemo(() => promptContextNotes(novel), [novel]);
  const noteChoices = useMemo(() => {
    const available = (id: string) => {
      const note = notes.get(id)?.node;
      return !!(note && (note.content || note.synopsis || note.notes));
    };
    return [
      notePickerSource('Binder', novel.sections.binder, available),
      notePickerSource('Codex', novel.sections.codex, available),
    ];
  }, [notes, novel.sections.binder, novel.sections.codex]);
  const library = useMemo(() => promptLibrary(novel), [novel]);
  const preview = useMemo(() => composePrompt(blocks, notes, inputs, {
    components: library.components, rootComponent: component ? node.id : undefined,
  }), [blocks, notes, inputs, library, component, node.id]);
  const usages = component ? library.entries.filter(entry => entry.node.id !== node.id &&
    entry.node.promptBlocks?.some(block => block.componentId === node.id)) : undefined;
  const roles: PromptRole[] = component ? ['user'] : ['system', 'user'];
  const messages = roles.map(role => {
    const parts = preview.parts.filter(part => part.role === role);
    const text = parts.map(part => part.label ? part.label + '\n' + part.text : part.text).join('\n\n');
    return { role, title: component ? 'Component text' : PROMPT_MESSAGES[role], parts, text };
  });
  const assembled = messages.filter(message => message.text)
    .map(message => component ? message.text : message.title + '\n' + message.text).join('\n\n');
  const blocked = preview.issues.length > 0;

  const changeBlocks = (change: (saved: PromptBlock[]) => PromptBlock[]) => {
    if (!editing || isDemoWorkspace()) return;
    const state = useKachamak.getState();
    if (state.activeNovelId !== novel.id || state.selectedNodeId !== node.id) return;
    const current = state.novels.find(book => book.id === novel.id);
    const saved = current && findNode(current.sections[section], node.id)?.promptBlocks;
    if (!saved) return;
    const changed = change(saved);
    if (changed !== saved) state.updateNode(section, node.id, { promptBlocks: changed });
  };
  const updateBlock = (id: string, update: (block: PromptBlock) => PromptBlock) =>
    changeBlocks(saved => saved.map(block => block.id === id ? update(block) : block));
  const addBlock = (kind: keyof typeof PROMPT_BLOCK_MENU) => {
    if (atLimit) return;
    const block = makePromptBlock(kind);
    if (component && block.showLabel === false) block.label = 'Component text';
    changeBlocks(saved => saved.length < MAX_PROMPT_BLOCKS ? [...saved, block] : saved);
    setSelectedBlock(block.id);
    if (isPromptInput(block)) setMode('advanced');
  };
  const configureInput = (id: string) => {
    setSelectedBlock(id);
    setMode('advanced');
    onShowTools();
  };
  const blockName = (block: PromptBlock) => block.componentId
    ? library.components.get(block.componentId)?.node.title ?? promptBlockLabel(block) : promptBlockLabel(block);
  const insertComponent = (entry: PromptLibraryEntry) => {
    if (!includeRole || atLimit || !canIncludeComponent(library.components, node.id, entry.node.id)) return;
    const linked = makePromptComponentLink(entry.node, includeRole);
    changeBlocks(saved => {
      if (saved.length >= MAX_PROMPT_BLOCKS) return saved;
      const index = saved.findIndex(block => block.id === selectedBlock && (component || promptBlockRole(block) === includeRole));
      const position = index < 0 ? saved.length : index + 1;
      return [...saved.slice(0, position), linked, ...saved.slice(position)];
    });
    setSelectedBlock(linked.id);
    setIncludeRole(undefined);
  };
  const moveBlock = (id: string, offset: number) => {
    changeBlocks(saved => {
      const index = saved.findIndex(block => block.id === id);
      const next = index + offset;
      if (index < 0 || next < 0 || next >= saved.length) return saved;
      const reordered = [...saved];
      const [block] = reordered.splice(index, 1);
      reordered.splice(next, 0, block);
      return reordered;
    });
  };
  const setInput = (id: string, patch: PromptInput) => {
    if (readOnly) return;
    setInputs(previous => new Map(previous).set(id, { ...previous.get(id), ...patch }));
  };
  const changePreviewSources = (id: string, block: PromptBlock, change: ChangeSources) => {
    if (readOnly || block.kind !== 'context') return;
    setInputs(previous => {
      const input = previous.get(id);
      const sources = input?.sources ?? block.sources;
      const next = change(sources);
      return next === sources ? previous : new Map(previous).set(id, { ...input, sources: next });
    });
  };
  const showInput = (key: string) => {
    const element = inputElements.current.get(key);
    if (element?.tagName === 'DETAILS') (element as HTMLDetailsElement).open = true;
    element?.scrollIntoView({ block: 'nearest' });
    element?.focus({ preventScroll: true });
  };
  const rawMessage = active?.showLabel === false;
  const reference = active && isPromptComponentLink(active);
  const activeComponent = active?.componentId ? library.components.get(active.componentId) : undefined;
  const copy = async (text: string, label = 'Prompt') => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label + ' copied');
    } catch {
      toast.error('Could not copy. You can select and copy the preview.');
    }
  };

  const previewContent = (
    <div aria-label="Prompt preview" className="@container grid min-w-0 content-start gap-4">
      {!readOnly && preview.inputDefinitions.length > 0 && (
        <section aria-label="Prompt inputs" className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Inputs for this use</h2>
            {inputs.size > 0 && <Button size="sm" type="button" variant="ghost" onClick={() => setInputs(new Map())}>Reset inputs</Button>}
          </div>
          <div className="grid min-w-0 gap-3 @[580px]:grid-cols-2">
            {preview.inputDefinitions.map(({ key, block, from }) => <PromptUseInput key={key} block={block}
              from={from} notes={notes} noteChoices={noteChoices} input={inputs.get(key)} incomplete={preview.missing.some(item => item.id === key)}
              onChange={patch => setInput(key, patch)} onChangeSources={change => changePreviewSources(key, block, change)} inputRef={element => {
                if (element) inputElements.current.set(key, element);
                else inputElements.current.delete(key);
              }}/>)}
          </div>
        </section>
      )}
      {preview.sourceWords > 0 && <p className="text-xs text-muted-foreground">Source passage · {preview.sourceWords.toLocaleString('en-US')} words</p>}
      {blocked && <ul role="alert" className="grid gap-1 rounded-md border border-destructive/40 p-2.5 text-xs text-destructive">
        {preview.issues.map(issue => <li key={issue}>{issue}</li>)}
      </ul>}
      {!readOnly && preview.missing.length > 0 && <p role="status" className="rounded-md border border-destructive/40 p-2.5 text-xs text-destructive">
        Fill the required inputs to copy the full prompt. {preview.missing.map(item => item.label).join(', ')}
      </p>}
      {messages.map(message => (
        <section key={message.role} aria-label={message.title + ' preview'} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-1.5">
            <h2 className="text-sm font-semibold">{message.title}</h2>
            {!readOnly && <Button type="button" size="sm" variant="ghost" aria-label={'Copy ' + message.title}
              disabled={!message.text || blocked} onClick={() => copy(message.text, message.title)}><Clipboard aria-hidden="true" />Copy</Button>}
          </div>
          {message.parts.length ? (
            <div className="grid gap-4 px-4 py-3">
              {message.parts.map(part => <div className="min-w-0" key={part.id}>
                {part.label && <h3 className="mb-1 whitespace-pre-wrap break-words text-sm font-semibold">{part.label}</h3>}
                {part.structured
                  ? <pre className="m-0 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">{part.text}</pre>
                  : <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{part.text}</p>}
              </div>)}
            </div>
          ) : <p className="px-4 py-4 text-sm text-muted-foreground">No content in this message.</p>}
        </section>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-label="Prompt workspace">
      <div data-workspace-chrome className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div role="group" aria-label="Prompt views" className="flex flex-wrap items-center gap-1">
          {(Object.keys(promptViews) as PromptView[]).map(item => (
            <Button key={item} type="button" size="sm" variant={mode === item ? 'secondary' : 'ghost'}
              data-demo-view-action aria-pressed={mode === item} onClick={() => setMode(item)}>
              {promptViews[item]}
            </Button>
          ))}
          {readOnly && <span className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Read-only</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="ghost" onClick={onShowTools}><PanelRight aria-hidden="true" />Tools</Button>
          {!readOnly && !instructions && (
            <Button type="button" size="sm" variant="outline" disabled={!assembled || blocked || preview.missing.length > 0} onClick={() => copy(assembled)}>
              <Clipboard aria-hidden="true" />Copy prompt
            </Button>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto kachamak-scroll" style={{ zoom: 'var(--workspace-canvas-zoom, 1)' }}>
        <article className={'@container mx-auto grid w-full gap-4 px-4 py-6 sm:px-8 ' + (advanced ? 'max-w-6xl' : 'max-w-4xl')}>
          <h1 className="break-words font-serif text-3xl font-semibold">{node.title}</h1>
          {instructions ? <PromptInstructions blocks={blocks} components={library.components} component={component} readOnly={readOnly} atLimit={atLimit}
            onInclude={setIncludeRole} onAddText={addBlock} onFocus={setSelectedBlock} onInput={configureInput}
            onText={(id, text) => updateBlock(id, block => ({ ...block, text }))}/> :
            advanced ? <div className="grid min-w-0 items-start gap-4 @[600px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <PromptAdvanced inputs={preview.inputDefinitions} included={preview.included} usages={usages}
                readOnly={readOnly} onConfigure={configureInput}/>
              <div className="grid min-w-0 gap-3">
                <h2 className="text-sm font-semibold">Preview</h2>
                {previewContent}
              </div>
            </div> : previewContent}
        </article>
      </div>
      {!readOnly && includeRole && <PromptComponentPicker
        title={component ? 'Component text' : PROMPT_MESSAGES[includeRole]}
        entries={[...library.components.values()].filter(entry => canIncludeComponent(library.components, node.id, entry.node.id))}
        onPick={insertComponent} onClose={() => setIncludeRole(undefined)}/>}
      {toolsHost && createPortal(
        <div aria-label="Prompt tools" className="grid gap-4 text-sm">
          {mode === 'preview' ? (
            <div className="grid gap-2">
              <h2 className="font-semibold">Preview inputs</h2>
              {!readOnly && preview.inputDefinitions.map(({ key, block, from }) => (
                <div key={key} className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="sm" className="h-auto min-w-0 justify-start whitespace-normal break-words text-left"
                    onClick={() => showInput(key)}>{promptBlockLabel(block)}{from ? ' · ' + from.node.title : ''}</Button>
                  {block.kind === 'context' && <AddContext name={promptBlockLabel(block)} notes={notes} choices={noteChoices}
                    sources={inputs.get(key)?.sources ?? block.sources}
                    onChange={change => { changePreviewSources(key, block, change); showInput(key); }} />}
                </div>
              ))}
              {!readOnly && !preview.inputDefinitions.length && <p className="text-xs text-muted-foreground">Add an input in Advanced.</p>}
              {readOnly && <p className="text-xs text-muted-foreground">This preview uses the saved values.</p>}
            </div>
          ) : <>
          <div className="grid gap-2">
            <h2 className="font-semibold">{advanced ? 'Input settings' : 'Prompt blocks'}</h2>
            {editableBlocks.map((block, index) => (
              <div className="flex items-center gap-1" key={block.id}>
                <button type="button" data-demo-view-action aria-label={blockName(block)} aria-pressed={active?.id === block.id} onClick={() => setSelectedBlock(block.id)}
                  className="min-w-0 flex-1 rounded-md border border-border px-2.5 py-1.5 text-left hover:bg-muted aria-pressed:border-primary/50 aria-pressed:bg-primary/10">
                  <span className="block truncate">{blockName(block)}</span>
                  {block.showLabel !== false && (isPromptComponentLink(block) || blockName(block) !== PROMPT_BLOCKS[block.kind]) && (
                    <span className="block truncate text-xs text-muted-foreground">{isPromptComponentLink(block) ? 'Component' : PROMPT_BLOCKS[block.kind]}</span>
                  )}
                </button>
                {editing && instructions && (
                  <>
                    <Button type="button" variant="ghost" size="icon" className="size-7" disabled={index === 0}
                      aria-label={'Move ' + blockName(block) + ' up'} onClick={() => moveBlock(block.id, -1)}><ArrowUp /></Button>
                    <Button type="button" variant="ghost" size="icon" className="size-7" disabled={index === blocks.length - 1}
                      aria-label={'Move ' + blockName(block) + ' down'} onClick={() => moveBlock(block.id, 1)}><ArrowDown /></Button>
                  </>
                )}
              </div>
            ))}
            {editing && <select className={fieldClass} aria-label={advanced ? 'Add prompt input' : 'Add prompt block'} value="" disabled={atLimit}
              onChange={event => {
                const action = event.target.value;
                if (action === 'component') setIncludeRole(active ? promptBlockRole(active) : 'user');
                else addBlock(action as keyof typeof PROMPT_BLOCK_MENU);
              }}>
              <option value="" disabled>{advanced ? 'Add input…' : 'Add block…'}</option>
              {!advanced && <option value="component">Insert component…</option>}
              {(advanced ? inputBlockMenu : Object.keys(PROMPT_BLOCK_MENU) as (keyof typeof PROMPT_BLOCK_MENU)[])
                .map(kind => <option key={kind} value={kind}>{PROMPT_BLOCK_MENU[kind]}</option>)}
            </select>}
          </div>
          {active && editing && (
            <div key={active.id} className="grid gap-3 border-t border-border pt-3">
              {!rawMessage && !reference && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">Block name</span>
                <input className={fieldClass} maxLength={MAX_PROMPT_LABEL} value={active.label}
                  onChange={event => { const label = event.target.value; updateBlock(active.id, block => ({ ...block, label })); }} />
              </label>}
              {!component && !rawMessage && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">Include in</span>
                <select className={fieldClass} value={promptBlockRole(active)} onChange={event => {
                  const message = event.target.value as PromptRole;
                  updateBlock(active.id, block => ({ ...block, message }));
                }}>
                  {Object.entries(PROMPT_MESSAGES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                </select>
              </label>}
              {reference && (activeComponent ? <Button type="button" variant="ghost" size="sm" className="justify-self-start"
                onClick={() => openProjectNote(activeComponent.node.id)}><ArrowUpRight aria-hidden="true"/>Open component</Button> :
                <p className="text-xs text-destructive">This component is unavailable.</p>)}
              {instructions && isPromptInput(active) && <Button type="button" size="sm" variant="outline"
                onClick={() => configureInput(active.id)}>Configure input</Button>}
              {advanced && isPromptInput(active) && <>
                <label className="grid gap-1">
                  <span className="text-xs font-medium text-muted-foreground">Description</span>
                  <input className={fieldClass} maxLength={MAX_PROMPT_DESCRIPTION} value={active.description ?? ''}
                    onChange={event => {
                      const description = event.target.value;
                      updateBlock(active.id, block => isPromptInput(block) ? { ...block, description } : block);
                    }} />
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" className="accent-primary" checked={active.required ?? false} onChange={event => {
                    const required = event.target.checked;
                    updateBlock(active.id, block => isPromptInput(block) ? { ...block, required } : block);
                  }} />Required input
                </label>
                <label className="flex items-start gap-2 text-xs">
                  <input type="checkbox" className="mt-0.5 accent-primary" checked={active.sourceText === true} onChange={event => {
                    const selected = event.target.checked;
                    updateBlock(active.id, block => isPromptInput(block) ? { ...block, sourceText: selected ? true : undefined } : block);
                  }} />
                  <span>Count as source text{active.kind === 'context' && <small className="block text-muted-foreground">Pasted text and full text from Binder.</small>}</span>
                </label>
              </>}
              {advanced && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">{active.kind === 'context' ? 'Additional text' : 'Default text'}</span>
                <textarea className={fieldClass + ' min-h-24 resize-y'} maxLength={MAX_PROMPT_TEXT}
                  value={active.text} onChange={event => {
                    const text = event.target.value;
                    updateBlock(active.id, block => block.kind === 'input' && block.choices && !block.choices.combineWithText && text.trim()
                      ? { ...block, text, choices: { ...block.choices, defaults: [] } }
                      : { ...block, text });
                  }} />
              </label>}
              {advanced && active.kind === 'input' && <PromptChoiceSettings block={active}
                onChange={patch => updateBlock(active.id, block => block.kind === 'input' ? { ...block, ...patch } : block)} />}
              {advanced && active.kind === 'context' && <ContextSources name={promptBlockLabel(active)} notes={notes}
                choices={noteChoices} sources={active.sources}
                onChange={change => updateBlock(active.id, block => block.kind === 'context' ? { ...block, sources: change(block.sources) } : block)} />}
              <Button type="button" size="sm" variant="ghost" className="justify-self-start text-destructive"
                onClick={() => changeBlocks(saved => saved.filter(block => block.id !== active.id))}>
                <Trash2 aria-hidden="true" />{reference ? 'Remove component link' : 'Remove block'}
              </Button>
            </div>
          )}
          </>}
        </div>, toolsHost,
      )}
    </div>
  );
}
