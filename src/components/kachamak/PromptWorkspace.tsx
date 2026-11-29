"use client";

import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, Clipboard, LockKeyhole, PanelRight, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isDemoWorkspace } from '@/lib/kachamak/demo-workspace';
import {
  composePrompt, isPromptInput, makePromptBlock, promptBlockLabel, promptBlockRole, promptContextNotes,
  selectedPromptChoices, togglePromptChoice,
  MAX_PROMPT_BLOCKS, MAX_PROMPT_DESCRIPTION, MAX_PROMPT_LABEL, MAX_PROMPT_SOURCES, MAX_PROMPT_TEXT,
  PROMPT_BLOCK_MENU, PROMPT_BLOCKS, PROMPT_MESSAGES, PROMPT_SOURCE_FIELDS,
  type PromptBlock, type PromptInput, type PromptRole, type PromptSource,
} from '@/lib/kachamak/prompt-composition';
import { useKachamak } from '@/lib/kachamak/store';
import type { NoteNode, Novel, SectionKey } from '@/lib/kachamak/types';
import { findNode } from '@/lib/kachamak/utils';
import { PromptChoiceButtons, PromptChoiceSettings, promptFieldClass as fieldClass } from './PromptChoices';

type ContextNotes = ReturnType<typeof promptContextNotes>;

function ContextSources({ notes, sources, onChange }: {
  notes: ContextNotes;
  sources: PromptSource[];
  onChange?: (sources: PromptSource[]) => void;
}) {
  const [query, setQuery] = useState('');
  const selected = new Set(sources.map(source => source.noteId));
  const matches = onChange && sources.length < MAX_PROMPT_SOURCES
    ? [...notes].filter(([id, { path }]) => !selected.has(id) && path.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

  return (
    <div className="grid gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">Project notes</h3>
      {sources.map((source, index) => {
        const path = notes.get(source.noteId)?.path;
        const fieldName = PROMPT_SOURCE_FIELDS[source.field];
        return (
          <div className="grid gap-1.5 rounded-md border border-border bg-background/60 p-2" key={source.noteId}>
            <span className="break-words text-xs" title={path}>{path ?? 'Unavailable note'}</span>
            {onChange ? (
              <div className="flex items-center gap-1">
                <select className={fieldClass + ' flex-1 py-1 text-xs'} aria-label={'Content from ' + (path ?? 'unavailable note')}
                  value={source.field} onChange={event => {
                    const field = event.target.value as PromptSource['field'];
                    onChange(sources.map((item, i) => i === index ? { ...item, field } : item));
                  }}>
                  {Object.entries(PROMPT_SOURCE_FIELDS).map(([field, label]) => <option key={field} value={field}>{label}</option>)}
                </select>
                <Button type="button" variant="ghost" size="icon" className="size-7"
                  aria-label={'Remove ' + (path ?? 'unavailable note')} onClick={() => onChange(sources.filter(item => item !== source))}>
                  <X aria-hidden="true" />
                </Button>
              </div>
            ) : <span className="text-xs text-muted-foreground">{fieldName}</span>}
          </div>
        );
      })}
      {onChange && sources.length < MAX_PROMPT_SOURCES && (
        <details className="rounded-md border border-border bg-background">
          <summary className="cursor-pointer px-2.5 py-2 text-sm">Add project notes</summary>
          <div className="grid gap-2 border-t border-border p-2">
            <input className={fieldClass} type="search" aria-label="Search project notes" placeholder="Search chapters and notes"
              value={query} onChange={event => setQuery(event.target.value)} />
            <div className="max-h-44 overflow-y-auto kachamak-scroll">
              {matches.slice(0, 40).map(([id, note]) => (
                <button type="button" key={id} className="w-full break-words rounded px-2 py-1.5 text-left text-xs hover:bg-muted"
                  onClick={() => onChange([...sources, { noteId: id, field: 'content' }])}>{note.path}</button>
              ))}
              {!matches.length && <p className="px-2 py-1.5 text-xs text-muted-foreground">No matching notes.</p>}
              {matches.length > 40 && <p className="px-2 py-1.5 text-xs text-muted-foreground">Search to narrow the list.</p>}
            </div>
          </div>
        </details>
      )}
    </div>
  );
}

function PromptUseInput({ block, input, notes, incomplete, onChange, inputRef }: {
  block: Extract<PromptBlock, { kind: 'input' | 'context' }>;
  input: PromptInput | undefined;
  notes: ContextNotes;
  incomplete: boolean;
  onChange: (patch: PromptInput) => void;
  inputRef: (element: HTMLElement | null) => void;
}) {
  const label = promptBlockLabel(block);
  const text = input?.text ?? block.text;
  const choices = block.kind === 'input' && block.choices?.options.length ? block.choices : undefined;
  const selected = choices ? selectedPromptChoices(choices, text, input?.choiceIds).map(option => option.id) : [];
  const customLabel = block.kind === 'context' ? 'Additional text' : choices ? 'Custom text' : 'Value for this use';
  const required = block.required && <span className={incomplete ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>Required</span>;
  const description = block.description && <p className="break-words text-xs text-muted-foreground">{block.description}</p>;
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
    return (
      <details ref={inputRef} tabIndex={-1} className="min-w-0 rounded-md border border-border bg-background/70 outline-none focus-visible:ring-2 focus-visible:ring-ring @[580px]:col-span-full">
        <summary className="cursor-pointer break-words px-3 py-2.5 text-sm font-semibold">
          {label} {required && <span className="ml-2 font-normal">{required}</span>}
        </summary>
        <div className="grid gap-2.5 border-t border-border p-3">
          {description}
          <div className="grid min-w-0 gap-3 @[580px]:grid-cols-2">
            {customField}
            <ContextSources notes={notes} sources={input?.sources ?? block.sources} onChange={sources => onChange({ sources })} />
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
  const [mode, setMode] = useState<'build' | 'use'>('build');
  const [selectedBlock, setSelectedBlock] = useState('');
  const [inputs, setInputs] = useState<ReadonlyMap<string, PromptInput>>(() => new Map());
  const inputElements = useRef(new Map<string, HTMLElement>());
  const readOnly = isDemoWorkspace();
  const building = mode === 'build';
  const editing = building && !readOnly;
  const reusable = blocks.filter(isPromptInput);
  const active = blocks.find(block => block.id === selectedBlock) ?? blocks[0];
  const notes = useMemo(() => promptContextNotes(novel), [novel]);
  const preview = useMemo(() => composePrompt(blocks, notes, building ? new Map() : inputs), [blocks, notes, inputs, building]);
  const messages = (['system', 'user'] as const).map(role => {
    const parts = preview.parts.filter(part => part.role === role);
    const text = parts.map(part => part.label ? part.label + '\n' + part.text : part.text).join('\n\n');
    return { role, title: PROMPT_MESSAGES[role], parts, text };
  });
  const assembled = messages.filter(message => message.text).map(message => message.title + '\n' + message.text).join('\n\n');

  const changeBlocks = (change: (saved: PromptBlock[]) => PromptBlock[]) => {
    if (!editing || isDemoWorkspace()) return;
    const state = useKachamak.getState();
    if (state.activeNovelId !== novel.id || state.selectedNodeId !== node.id) return;
    const current = state.novels.find(book => book.id === novel.id);
    const saved = current && findNode(current.sections[section], node.id)?.promptBlocks;
    if (saved) state.updateNode(section, node.id, { promptBlocks: change(saved) });
  };
  const updateBlock = (id: string, update: (block: PromptBlock) => PromptBlock) =>
    changeBlocks(saved => saved.map(block => block.id === id ? update(block) : block));
  const addBlock = (kind: keyof typeof PROMPT_BLOCK_MENU) => {
    if (blocks.length >= MAX_PROMPT_BLOCKS) return;
    const block = makePromptBlock(kind);
    changeBlocks(saved => [...saved, block]);
    setSelectedBlock(block.id);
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
  const rawMessage = active?.showLabel === false;
  const contentLabel = rawMessage ? PROMPT_MESSAGES[promptBlockRole(active)]
    : active?.kind === 'context' ? 'Additional text' : active?.kind === 'input' ? 'Default text' : 'Text';
  const copy = async (text: string, label = 'Prompt') => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label + ' copied');
    } catch {
      toast.error('Could not copy. You can select and copy the preview.');
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-label="Prompt workspace">
      <div data-workspace-chrome className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex items-center gap-1">
          {!readOnly && (['build', 'use'] as const).map(item => (
            <Button key={item} type="button" size="sm" variant={mode === item ? 'secondary' : 'ghost'}
              aria-pressed={mode === item} onClick={() => { setMode(item); if (item === 'build') onShowTools(); }}>
              {item === 'build' ? 'Build' : 'Use'}
            </Button>
          ))}
          {readOnly && <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Read-only preview</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="ghost" onClick={onShowTools}><PanelRight aria-hidden="true" />Tools</Button>
          {!readOnly && (
            <Button type="button" size="sm" variant="outline" disabled={!assembled || preview.missing.length > 0} onClick={() => copy(assembled)}>
              <Clipboard aria-hidden="true" />Copy prompt
            </Button>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto kachamak-scroll" style={{ zoom: 'var(--workspace-canvas-zoom, 1)' }}>
        <article aria-label="Prompt preview" className="@container mx-auto grid w-full max-w-4xl gap-4 px-4 py-6 sm:px-8">
          <h1 className="break-words font-serif text-3xl font-semibold">{node.title}</h1>
          {!readOnly && !building && reusable.length > 0 && (
            <section aria-label="Prompt inputs" className="grid min-w-0 gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Inputs for this use</h2>
                {inputs.size > 0 && <Button size="sm" type="button" variant="ghost" onClick={() => setInputs(new Map())}>Reset inputs</Button>}
              </div>
              <div className="grid min-w-0 gap-3 @[580px]:grid-cols-2">
                {reusable.map(block => <PromptUseInput key={block.id} block={block} notes={notes}
                  input={inputs.get(block.id)} incomplete={preview.missing.some(item => item.id === block.id)}
                  onChange={patch => setInput(block.id, patch)} inputRef={element => {
                    if (element) inputElements.current.set(block.id, element);
                    else inputElements.current.delete(block.id);
                  }} />)}
              </div>
            </section>
          )}
          {preview.missing.length > 0 && <p role="status" className="rounded-md border border-destructive/40 p-2.5 text-xs text-destructive">
            Fill the required inputs to copy the full prompt. {preview.missing.map(item => item.label).join(', ')}
          </p>}
          {messages.map(message => (
            <section key={message.role} aria-label={message.title + ' preview'} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-1.5">
                <h2 className="text-sm font-semibold">{message.title}</h2>
                {!readOnly && <Button type="button" size="sm" variant="ghost" aria-label={'Copy ' + message.title}
                  disabled={!message.text} onClick={() => copy(message.text, message.title)}><Clipboard aria-hidden="true" />Copy</Button>}
              </div>
              {message.parts.length ? (
                <div className="grid gap-4 px-4 py-3">
                  {message.parts.map(part => <div className="min-w-0" key={part.id}>
                    {part.label && <h3 className="mb-1 whitespace-pre-wrap break-words text-sm font-semibold">{part.label}</h3>}
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{part.text}</p>
                  </div>)}
                </div>
              ) : <p className="px-4 py-4 text-sm text-muted-foreground">
                {building && !readOnly ? 'Add content for this message in Tools.' : 'No content in this message.'}
              </p>}
            </section>
          ))}
        </article>
      </div>
      {toolsHost && createPortal(
        <div aria-label="Prompt tools" className="grid gap-4 text-sm">
          {!building ? (
            <div className="grid gap-2">
              <h2 className="font-semibold">Inputs for this use</h2>
              {reusable.map(block => <Button type="button" variant="ghost" size="sm"
                className="h-auto justify-start whitespace-normal break-words text-left" key={block.id} onClick={() => {
                  const element = inputElements.current.get(block.id);
                  if (element instanceof HTMLDetailsElement) element.open = true;
                  element?.scrollIntoView({ block: 'nearest' });
                  element?.focus({ preventScroll: true });
                }}>{promptBlockLabel(block)}</Button>)}
              {!reusable.length && <p className="text-xs text-muted-foreground">Add a Text input or Project context block in Build.</p>}
            </div>
          ) : <>
          <div className="grid gap-2">
            <h2 className="font-semibold">Prompt blocks</h2>
            {blocks.map((block, index) => (
              <div className="flex items-center gap-1" key={block.id}>
                <button type="button" aria-label={promptBlockLabel(block)} aria-pressed={active?.id === block.id} onClick={() => setSelectedBlock(block.id)}
                  className="min-w-0 flex-1 rounded-md border border-border px-2.5 py-1.5 text-left hover:bg-muted aria-pressed:border-primary/50 aria-pressed:bg-primary/10">
                  <span className="block truncate">{promptBlockLabel(block)}</span>
                  {block.showLabel !== false && promptBlockLabel(block) !== PROMPT_BLOCKS[block.kind] && (
                    <span className="block truncate text-xs text-muted-foreground">{PROMPT_BLOCKS[block.kind]}</span>
                  )}
                </button>
                {editing && (
                  <>
                    <Button type="button" variant="ghost" size="icon" className="size-7" disabled={index === 0}
                      aria-label={'Move ' + promptBlockLabel(block) + ' up'} onClick={() => moveBlock(block.id, -1)}><ArrowUp /></Button>
                    <Button type="button" variant="ghost" size="icon" className="size-7" disabled={index === blocks.length - 1}
                      aria-label={'Move ' + promptBlockLabel(block) + ' down'} onClick={() => moveBlock(block.id, 1)}><ArrowDown /></Button>
                  </>
                )}
              </div>
            ))}
            {editing && <select className={fieldClass} aria-label="Add prompt block" value="" disabled={blocks.length >= MAX_PROMPT_BLOCKS}
              onChange={event => addBlock(event.target.value as keyof typeof PROMPT_BLOCK_MENU)}>
              <option value="" disabled>Add block…</option>
              {Object.entries(PROMPT_BLOCK_MENU).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
            </select>}
          </div>
          {active && (!readOnly || active.kind === 'context') && (
            <div key={active.id} className="grid gap-3 border-t border-border pt-3">
              {editing && !rawMessage && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">Block name</span>
                <input className={fieldClass} maxLength={MAX_PROMPT_LABEL} value={active.label}
                  onChange={event => { const label = event.target.value; updateBlock(active.id, block => ({ ...block, label })); }} />
              </label>}
              {editing && !rawMessage && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">Include in</span>
                <select className={fieldClass} value={promptBlockRole(active)} onChange={event => {
                  const message = event.target.value as PromptRole;
                  updateBlock(active.id, block => ({ ...block, message }));
                }}>
                  {Object.entries(PROMPT_MESSAGES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                </select>
              </label>}
              {editing && isPromptInput(active) && <>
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
              </>}
              {!readOnly && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">{contentLabel}</span>
                <textarea className={fieldClass + ' min-h-24 resize-y'} maxLength={MAX_PROMPT_TEXT}
                  value={active.text} onChange={event => {
                    const text = event.target.value;
                    updateBlock(active.id, block => block.kind === 'input' && block.choices && !block.choices.combineWithText && text.trim()
                      ? { ...block, text, choices: { ...block.choices, defaults: [] } }
                      : { ...block, text });
                  }} />
              </label>}
              {editing && active.kind === 'input' && <PromptChoiceSettings block={active}
                onChange={patch => updateBlock(active.id, block => block.kind === 'input' ? { ...block, ...patch } : block)} />}
              {active.kind === 'context' && <ContextSources notes={notes} sources={active.sources}
                onChange={readOnly ? undefined : sources => updateBlock(active.id, block => block.kind === 'context' ? { ...block, sources } : block)} />}
              {editing && (
                <Button type="button" size="sm" variant="ghost" className="justify-self-start text-destructive"
                  onClick={() => changeBlocks(saved => saved.filter(block => block.id !== active.id))}>
                  <Trash2 aria-hidden="true" />Remove block
                </Button>
              )}
            </div>
          )}
          </>}
        </div>, toolsHost,
      )}
    </div>
  );
}
