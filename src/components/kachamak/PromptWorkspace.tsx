"use client";

import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, Clipboard, LockKeyhole, PanelRight, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isDemoWorkspace } from '@/lib/kachamak/demo-workspace';
import {
  composePrompt, makePromptBlock, promptBlockLabel, promptContextNotes,
  MAX_PROMPT_BLOCKS, MAX_PROMPT_LABEL, MAX_PROMPT_SOURCES, MAX_PROMPT_TEXT,
  PROMPT_BLOCKS, PROMPT_SOURCE_FIELDS,
  type PromptBlock, type PromptInput, type PromptSource,
} from '@/lib/kachamak/prompt-composition';
import { useKachamak } from '@/lib/kachamak/store';
import type { NoteNode, Novel, SectionKey } from '@/lib/kachamak/types';
import { findNode } from '@/lib/kachamak/utils';

type ContextNotes = ReturnType<typeof promptContextNotes>;
const fieldClass = 'w-full min-w-0 rounded-md border border-border bg-background px-2.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';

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
  const readOnly = isDemoWorkspace();
  const building = mode === 'build';
  const editing = building && !readOnly;
  const availableBlocks = building ? blocks : blocks.filter(block => block.kind === 'input' || block.kind === 'context');
  const active = availableBlocks.find(block => block.id === selectedBlock) ?? availableBlocks[0];
  const notes = useMemo(() => promptContextNotes(novel), [novel]);
  const preview = useMemo(() => composePrompt(blocks, notes, building ? new Map() : inputs), [blocks, notes, inputs, building]);
  const assembled = preview.map(({ label, text }) => label + '\n' + text).join('\n\n');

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
  const addBlock = (kind: keyof typeof PROMPT_BLOCKS) => {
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
  const currentInput = !building && active ? inputs.get(active.id) : undefined;
  const contentLabel = active?.kind === 'context' ? 'Additional text' : active?.kind === 'input' ? (building ? 'Default value' : 'Value for this use') : 'Text';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(assembled);
      toast.success('Prompt copied');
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
              aria-pressed={mode === item} onClick={() => { setMode(item); onShowTools(); }}>
              {item === 'build' ? 'Build' : 'Use'}
            </Button>
          ))}
          {readOnly && <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Read-only preview</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="ghost" onClick={onShowTools}><PanelRight aria-hidden="true" />Tools</Button>
          {!readOnly && (
            <Button type="button" size="sm" variant="outline" disabled={!assembled} onClick={copy}>
              <Clipboard aria-hidden="true" />Copy prompt
            </Button>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto kachamak-scroll" style={{ zoom: 'var(--workspace-canvas-zoom, 1)' }}>
        <article aria-label="Prompt preview" className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
          <h1 className="mb-4 break-words font-serif text-3xl font-semibold">{node.title}</h1>
          {preview.length ? (
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {preview.map(part => (
                <section key={part.id} className="min-w-0 px-4 py-4 sm:px-6">
                  <h2 className="mb-2 whitespace-pre-wrap break-words text-sm font-semibold">{part.label}</h2>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{part.text}</p>
                </section>
              ))}
            </div>
          ) : <p className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">
            {readOnly ? 'This prompt has no content.' : 'Add text or project notes in Tools to see the assembled prompt here.'}
          </p>}
        </article>
      </div>
      {toolsHost && createPortal(
        <div aria-label="Prompt tools" className="grid gap-4 text-sm">
          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{building ? 'Prompt blocks' : 'Inputs for this use'}</h2>
              {!building && inputs.size > 0 && (
                <Button size="sm" type="button" variant="ghost" onClick={() => setInputs(new Map())}>Reset inputs</Button>
              )}
            </div>
            {!building && <p className="text-xs text-muted-foreground">Changes here apply to the preview and copied text for this use.</p>}
            {availableBlocks.map((block, index) => (
              <div className="flex items-center gap-1" key={block.id}>
                <button type="button" aria-pressed={active?.id === block.id} onClick={() => setSelectedBlock(block.id)}
                  className="min-w-0 flex-1 rounded-md border border-border px-2.5 py-1.5 text-left hover:bg-muted aria-pressed:border-primary/50 aria-pressed:bg-primary/10">
                  <span className="block truncate">{promptBlockLabel(block)}</span>
                  {promptBlockLabel(block) !== PROMPT_BLOCKS[block.kind] && (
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
              onChange={event => addBlock(event.target.value as keyof typeof PROMPT_BLOCKS)}>
              <option value="" disabled>Add block…</option>
              {Object.entries(PROMPT_BLOCKS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
            </select>}
            {!building && !active && <p className="text-xs text-muted-foreground">Add a Text input or Project context block in Build to vary the prompt each time.</p>}
          </div>
          {active && (!readOnly || active.kind === 'context') && (
            <div key={active.id} className="grid gap-3 border-t border-border pt-3">
              {editing && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">Block name</span>
                <input className={fieldClass} maxLength={MAX_PROMPT_LABEL} value={active.label}
                  onChange={event => { const label = event.target.value; updateBlock(active.id, block => ({ ...block, label })); }} />
              </label>}
              {!readOnly && <label className="grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">{contentLabel}</span>
                <textarea className={fieldClass + ' min-h-24 resize-y'} maxLength={MAX_PROMPT_TEXT}
                  value={currentInput?.text ?? active.text} onChange={event => {
                    const text = event.target.value;
                    if (building) updateBlock(active.id, block => ({ ...block, text }));
                    else setInput(active.id, { text });
                  }} />
              </label>}
              {active.kind === 'context' && <ContextSources notes={notes} sources={currentInput?.sources ?? active.sources}
                onChange={readOnly ? undefined : sources => {
                  if (building) updateBlock(active.id, block => block.kind === 'context' ? { ...block, sources } : block);
                  else setInput(active.id, { sources });
                }} />}
              {editing && (
                <Button type="button" size="sm" variant="ghost" className="justify-self-start text-destructive"
                  onClick={() => changeBlocks(saved => saved.filter(block => block.id !== active.id))}>
                  <Trash2 aria-hidden="true" />Remove block
                </Button>
              )}
            </div>
          )}
        </div>, toolsHost,
      )}
    </div>
  );
}
