"use client";
import {useWorkspaceScrollTarget} from './WorkspaceScrollTop';

import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, ArrowUpRight, Clipboard, Copy, Link2, LockKeyhole, PanelRight, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { isDemoWorkspace } from '@/lib/kachamak/demo-workspace';
import { openProjectNote } from '@/lib/kachamak/note-navigation';
import {
  canIncludeComponent, composePrompt, groupPromptMessages, isPromptComponentLink, isPromptInput, isPromptScene,
  makePromptBlock, makePromptComponentLink, promptBlockLabel, promptBlockRole, promptContextNotes, promptLibrary,
  promptComponentReference, promptContextSelection, promptInputForUse, promptPreviewContext, readPromptComponentReference, readPromptWordCount, selectedPromptChoices, togglePromptChoice,
  MAX_PROMPT_BLOCKS, MAX_PROMPT_DESCRIPTION, MAX_PROMPT_LABEL, MAX_PROMPT_TEXT,
  PROMPT_BLOCK_MENU, PROMPT_BLOCKS, PROMPT_MESSAGES,
  type PromptBlock, type PromptInput, type PromptLibraryEntry, type PromptRole, type PromptSceneBeat, type PromptSceneSummary, type PromptTextReplacement,
} from '@/lib/kachamak/prompt-composition';
import { useKachamak } from '@/lib/kachamak/store';
import type { NoteNode, Novel, SectionKey } from '@/lib/kachamak/types';
import { findNode, uid } from '@/lib/kachamak/utils';
import { PromptChoiceControl, PromptChoiceSettings, promptFieldClass as fieldClass } from './PromptChoices';
import { PromptAdvanced, PromptReferenceList } from './PromptAdvanced';
import { PromptComponentPicker, PromptInstructions } from './PromptInstructions';
import { PromptSceneBeatFields } from './PromptSceneBeatFields';
import { PromptTextReplacementFields } from './PromptTextReplacementFields';
import { ProjectNotePicker, notePickerSource, type NotePickerSource } from './ProjectNotePicker';
import { AddContext, ContextSettings, ContextSources, type ChangeSources, type ContextNotes } from './PromptContext';

const promptViews = { instructions: 'Instructions', advanced: 'Advanced', usages: 'Usages', preview: 'Preview' } as const;
type PromptView = keyof typeof promptViews;
const inputBlockMenu: (keyof typeof PROMPT_BLOCK_MENU)[] = [
  'input', 'context', 'additional-context', 'additional-instructions', 'source-passage', 'preset-instructions', 'preset-length', 'word-count',
];

function PromptUseInput({ block, from, input, notes, noteChoices, incomplete, onChange, onChangeSources, inputRef }: {
  block: Extract<PromptBlock, { kind: 'input' | 'context' }>;
  from?: PromptLibraryEntry;
  input: PromptInput | undefined;
  notes: ContextNotes;
  noteChoices: NotePickerSource[];
  incomplete: boolean;
  onChange: (patch: PromptInput) => void;
  onChangeSources: (change: ChangeSources) => void;
  inputRef?: (element: HTMLElement | null) => void;
}) {
  const label = promptBlockLabel(block);
  const text = input?.text ?? block.text;
  const choices = block.kind === 'input' && block.choices?.options.length ? block.choices : undefined;
  const selected = choices ? selectedPromptChoices(choices, text, input?.choiceIds).map(option => option.id) : [];
  const customLabel = block.kind === 'context' ? 'Additional text' : choices ? 'Custom text' : 'Value for this use';
  const required = block.required && <span className={incomplete ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>Required</span>;
  const description = block.description && <p className="break-words text-xs text-muted-foreground">{block.description}</p>;
  const origin = from && <p className="break-words text-xs text-muted-foreground">From {from.node.title}</p>;
  const placeholder = block.kind === 'input' && (
    block.format === 'target-word-count' ? 'e.g. 400 words' :
    block.format === 'shorten-length' ? 'e.g. 100 words' :
    block.format === 'expand-instructions' ? 'e.g. Describe the setting.' :
    block.format === 'workshop-genre' ? 'Enter your genre.' :
    choices?.presentation === 'select' ? 'Enter your own instructions.' :
    block.instructionIntroduction !== undefined ? 'e.g. Respond as a developmental editor.' : undefined
  );
  const beatAmount = block.kind === 'input' && block.format === 'scene-beat-amount';
  const customField = block.kind === 'input' && (block.wordCount || beatAmount) ? (
    <label className="grid min-w-0 gap-1 text-xs">
      {beatAmount ? 'Custom beat count' : 'Custom word count'}
      <input type="number" inputMode="numeric" min={1} step={1} className={fieldClass}
        placeholder={beatAmount ? 'e.g. 10' : block.wordCount === 'summary-limit' ? 'e.g. 200' : 'e.g. 300'} value={text}
        aria-invalid={incomplete || (!!text && readPromptWordCount(text) === undefined)}
        onChange={event => onChange({ text: event.target.value, choiceIds: [] })} />
    </label>
  ) : (
    <label className="grid min-w-0 gap-1">
      <span className="text-xs text-muted-foreground">{customLabel}</span>
      <textarea className={fieldClass + ' resize-y ' + (choices ? 'min-h-12' : 'min-h-16')}
        aria-label={label + ' ' + customLabel.toLowerCase()} value={text} maxLength={MAX_PROMPT_TEXT}
        placeholder={placeholder || undefined}
        onChange={event => onChange({
          text: event.target.value,
          ...(choices && !choices.combineWithText && event.target.value.trim() ? { choiceIds: [] } : {}),
        })} />
    </label>
  );
  if (block.kind === 'context') {
    const sources = promptContextSelection(block, input?.sources);
    const allowText = block.context?.customText !== false;
    const captioned = !!block.context?.buttonLabel?.trim();
    const picker = { block, notes, choices: noteChoices, sources, onChange: onChangeSources };
    return (
      <details ref={inputRef} tabIndex={-1} className="min-w-0 rounded-md border border-border bg-background/70 outline-none focus-visible:ring-2 focus-visible:ring-ring @[580px]:col-span-full">
        <summary className="cursor-pointer break-words px-3 py-2.5 text-sm font-semibold">
          {label} {required && <span className="ml-2 font-normal">{required}</span>}
          {sources.length > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">
            {sources.length} {sources.length === 1 ? 'note' : 'notes'}
          </span>}
          {captioned && <span className="ml-2 inline-flex align-middle"><AddContext {...picker} /></span>}
        </summary>
        <div className="grid gap-2.5 border-t border-border p-3">
          {origin}
          {description}
          <div className={'grid min-w-0 gap-3' + (allowText ? ' @[580px]:grid-cols-2' : '')}>
            {allowText && customField}
            <ContextSources {...picker} withPicker={!captioned} />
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
      {choices && <PromptChoiceControl label={label + ' choices'} choices={choices} selected={selected}
        onSelect={id => onChange({
          choiceIds: togglePromptChoice(choices, selected, id),
          ...(choices.combineWithText ? {} : { text: '' }),
        })}
        onClear={() => onChange({ text: '', choiceIds: [] })} />}
      {block.format !== 'workshop-feedback' && customField}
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
  const workspaceScroll=useWorkspaceScrollTarget();
  const [selectedBlock, setSelectedBlock] = useState('');
  const [includeTarget, setIncludeTarget] = useState<{ role: PromptRole; afterId?: string }>();
  const [inputs, setInputs] = useState<ReadonlyMap<string, PromptInput>>(() => new Map());
  const [sceneBeat, setSceneBeat] = useState<PromptSceneBeat>({});
  const [sceneSummary, setSceneSummary] = useState<PromptSceneSummary>({});
  const [textReplacement, setTextReplacement] = useState<PromptTextReplacement>({});
  const [workshopMessage, setWorkshopMessage] = useState('');
  const inputElements = useRef(new Map<string, HTMLElement>());
  const readOnly = isDemoWorkspace();
  const component = node.promptComponent === true;
  const instructions = mode === 'instructions';
  const advanced = mode === 'advanced';
  const editing = (instructions || advanced) && !readOnly;
  const editableBlocks = advanced ? blocks.filter(isPromptInput) : blocks;
  const active = editableBlocks.find(block => block.id === selectedBlock) ?? editableBlocks[0];
  const atLimit = blocks.length >= MAX_PROMPT_BLOCKS;
  const notes = useMemo(() => promptContextNotes(novel), [novel]);
  const noteChoices = useMemo(() => {
    const available = (id: string) => {
      const note = notes.get(id)?.node;
      return !!(note && (note.content || note.synopsis || note.notes ||
        (notes.get(id)?.section === 'binder' && note.children.length && (note.kind === 'act' || note.kind === 'chapter' || note.kind === 'folder'))));
    };
    return [
      notePickerSource('Binder', novel.sections.binder, available),
      notePickerSource('Codex', novel.sections.codex, available),
    ];
  }, [notes, novel.sections.binder, novel.sections.codex]);
  const library = useMemo(() => promptLibrary(novel), [novel]);
  const preview = useMemo(() => composePrompt(blocks, notes, inputs, {
    components: library.components, rootComponent: component ? node.id : undefined,
    projectLanguage: novel.language, projectSeries: novel.series, projectTitle: novel.title,
    sceneBeat, sceneSummary, textReplacement, workshopMessage,
  }), [blocks, notes, inputs, library, component, node.id, novel.language, novel.series, novel.title,
    sceneBeat, sceneSummary, textReplacement, workshopMessage]);
  const explicitPreviewInputs = !!(preview.scene || preview.replacement || preview.workshop);
  const needsBinderPicker = !!(preview.scene || preview.replacement || preview.summary);
  const binderScenes = useMemo(() => needsBinderPicker
    ? notePickerSource('Binder', novel.sections.binder, id => isPromptScene(notes.get(id))) : undefined,
  [needsBinderPicker, novel.sections.binder, notes]);
  const previewInputs = preview.inputDefinitions.filter(({ block }) => !block.hideInput);
  const usages = component ? library.entries.filter(entry => entry.node.id !== node.id &&
    entry.node.promptBlocks?.some(block => block.componentId === node.id)) : [];
  const messages = groupPromptMessages(preview.parts, part => part.role, component).map(({ role, items: parts }) => {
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
  const addBlock = (kind: keyof typeof PROMPT_BLOCK_MENU, afterId?: string) => {
    if (atLimit) return;
    const block = makePromptBlock(kind);
    if (component && block.showLabel === false) block.label = 'Component text';
    changeBlocks(saved => {
      if (saved.length >= MAX_PROMPT_BLOCKS) return saved;
      const index = saved.findIndex(item => item.id === afterId);
      return index < 0 ? [...saved, block] : [...saved.slice(0, index + 1), block, ...saved.slice(index + 1)];
    });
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
    if (!includeTarget || atLimit || !canIncludeComponent(library.components, node.id, entry.node.id)) return;
    const { role, afterId } = includeTarget;
    const linked = makePromptComponentLink(entry.node, role);
    changeBlocks(saved => {
      if (saved.length >= MAX_PROMPT_BLOCKS) return saved;
      const index = saved.findIndex(block => block.id === afterId && (component || promptBlockRole(block) === role));
      const position = index < 0 ? saved.length : index + 1;
      return [...saved.slice(0, position), linked, ...saved.slice(position)];
    });
    setSelectedBlock(linked.id);
    setIncludeTarget(undefined);
  };
  const pasteComponent = (blockId: string, text: string, start: number, end: number) => {
    const componentId = readPromptComponentReference(text);
    if (!componentId) return false;
    const source = library.components.get(componentId);
    if (!source || !canIncludeComponent(library.components, node.id, componentId)) {
      toast.error('This component cannot be included here.');
      return true;
    }
    changeBlocks(saved => {
      const index = saved.findIndex(block => block.id === blockId);
      const block = saved[index];
      if (!block || isPromptInput(block) || isPromptComponentLink(block)) return saved;
      const role = component ? 'user' : promptBlockRole(block);
      const before = block.text.slice(0, start);
      const after = block.text.slice(end);
      const linked = makePromptComponentLink(source.node, role);
      const replacement: PromptBlock[] = [];
      if (before.trim()) replacement.push({ ...block, text: before });
      replacement.push(linked);
      if (after.trim()) replacement.push(before.trim()
        ? { id: uid(), kind: 'text', label: block.label, message: role, text: after, showLabel: false }
        : { ...block, text: after });
      if (saved.length - 1 + replacement.length > MAX_PROMPT_BLOCKS) {
        toast.error('There is no room for another block in this prompt.');
        return saved;
      }
      setSelectedBlock(linked.id);
      return [...saved.slice(0, index), ...replacement, ...saved.slice(index + 1)];
    });
    return true;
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
      const sources = promptInputForUse(block, input, explicitPreviewInputs)?.sources ?? block.sources;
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
  const changeSceneSummary = (patch: PromptSceneSummary) => setSceneSummary(current => ({ ...current, ...patch }));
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
  const cloneComponent = () => {
    const state = useKachamak.getState();
    if (isDemoWorkspace() || state.activeNovelId !== novel.id || state.selectedNodeId !== node.id) return;
    const id = state.duplicateNode(section, node.id, node.title + ' (copy)');
    if (id) openProjectNote(id);
  };

  const previewContent = (
    <div aria-label="Prompt preview" className="@container grid min-w-0 content-start gap-4">
      {!readOnly && previewInputs.length > 0 && (
        <section aria-label="Prompt inputs" className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Inputs for this use</h2>
            {(inputs.size > 0 || Object.keys(sceneBeat).length > 0 || Object.keys(sceneSummary).length > 0 ||
              Object.keys(textReplacement).length > 0 || workshopMessage !== '') &&
              <Button size="sm" type="button" variant="ghost" onClick={() => {
                setInputs(new Map());
                setSceneBeat({});
                setSceneSummary({});
                setTextReplacement({});
                setWorkshopMessage('');
              }}>Reset inputs</Button>}
          </div>
          <div className="grid min-w-0 gap-3 @[580px]:grid-cols-2">
            {previewInputs.map(({ key, block, from }) => <PromptUseInput key={key} block={block}
              from={from} notes={notes} noteChoices={noteChoices} input={promptInputForUse(block, inputs.get(key), explicitPreviewInputs)}
              incomplete={preview.missing.some(item => item.id === key)}
              onChange={patch => setInput(key, patch)} onChangeSources={change => changePreviewSources(key, block, change)} inputRef={element => {
                if (element) inputElements.current.set(key, element);
                else inputElements.current.delete(key);
              }}/>)}
          </div>
        </section>
      )}
      {!readOnly && preview.scene && binderScenes && <PromptSceneBeatFields value={sceneBeat} binder={binderScenes}
        scenePath={preview.scene.scenePath} previousTitle={preview.scene.previousTitle} hasPersonas={preview.scene.hasPersonas}
        onChange={patch => setSceneBeat(current => ({ ...current, ...patch }))} inputRef={element => {
          if (element) inputElements.current.set('scene-beat', element);
          else inputElements.current.delete('scene-beat');
        }} />}
      {!readOnly && preview.summary && binderScenes && <>
        <section aria-label="Scene to summarize" tabIndex={-1} ref={element => {
          if (element) inputElements.current.set('scene-summary', element);
          else inputElements.current.delete('scene-summary');
        }} className="grid min-w-0 gap-3 rounded-md border border-border bg-background/70 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">Scene to summarize</h3>
            <ProjectNotePicker sources={[binderScenes]} excluded={sceneSummary.sceneId ? [sceneSummary.sceneId] : []}
              buttonLabel="Choose scene from Binder" buttonText="Binder scene" label="Choose scene from Binder" searchPath
              onPick={sceneId => changeSceneSummary({ sceneId, pointOfView: undefined })} />
            {preview.summary.scenePath && <Button type="button" variant="ghost" size="sm"
              onClick={() => changeSceneSummary({ sceneId: undefined, pointOfView: undefined })}>Clear scene</Button>}
          </div>
          {preview.summary.scenePath && <>
            <p className="break-words text-xs text-muted-foreground">{preview.summary.scenePath}</p>
            <label className="grid min-w-0 gap-1 text-xs">
              Scene point of view (optional)
              <input className={fieldClass} maxLength={150} value={sceneSummary.pointOfView ?? ''}
                onChange={event => changeSceneSummary({ pointOfView: event.target.value })} />
            </label>
          </>}
          {preview.summary.hasPersonas && <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" className="accent-primary" checked={sceneSummary.includePersonas ?? false}
              onChange={event => changeSceneSummary({ includePersonas: event.target.checked })} />
            Include saved Personas
          </label>}
        </section>
        <PromptUseInput block={promptPreviewContext} input={sceneSummary} notes={notes} noteChoices={noteChoices} incomplete={false}
          onChange={changeSceneSummary} onChangeSources={change => setSceneSummary(current => ({
            ...current, sources: change(current.sources ?? []),
          }))} />
      </>}
      {!readOnly && preview.replacement?.hasContextInput && <PromptUseInput
        block={promptPreviewContext} input={textReplacement.context} notes={notes} noteChoices={noteChoices} incomplete={false}
        onChange={patch => setTextReplacement(current => ({
          ...current, context: { ...current.context, ...patch },
        }))}
        onChangeSources={change => setTextReplacement(current => ({
          ...current, context: { ...current.context, sources: change(current.context?.sources ?? []) },
        }))} />}
      {!readOnly && preview.replacement && binderScenes && <PromptTextReplacementFields
        label={preview.replacement.label} value={textReplacement} binder={binderScenes} binderPath={preview.replacement.binderPath}
        binderText={preview.replacement.binderText} hasPersonas={preview.replacement.hasPersonas}
        onChange={patch => setTextReplacement(current => ({ ...current, ...patch }))} inputRef={element => {
          if (element) inputElements.current.set('text-replacement', element);
          else inputElements.current.delete('text-replacement');
        }} />}
      {!readOnly && preview.workshop && <label className="grid min-w-0 gap-2 rounded-md border border-border bg-background/70 p-3">
        <span className="text-sm font-semibold">Message</span>
        <textarea className={fieldClass + ' min-h-24 resize-y'} placeholder="What would you like feedback on?"
          maxLength={MAX_PROMPT_TEXT} value={workshopMessage} onChange={event => setWorkshopMessage(event.target.value)}
          ref={element => {
            if (element) inputElements.current.set('workshop-message', element);
            else inputElements.current.delete('workshop-message');
          }} />
      </label>}
      {preview.sourceWords > 0 && <p className="text-xs text-muted-foreground">Source passage · {preview.sourceWords.toLocaleString('en-US')} words</p>}
      {blocked && <ul role="alert" className="grid gap-1 rounded-md border border-destructive/40 p-2.5 text-xs text-destructive">
        {preview.issues.map(issue => <li key={issue}>{issue}</li>)}
      </ul>}
      {!readOnly && preview.missing.length > 0 && <p role="status" className="rounded-md border border-destructive/40 p-2.5 text-xs text-destructive">
        Fill the required inputs to copy the full prompt. {preview.missing.map(item => item.label).join(', ')}
      </p>}
      {messages.map((message, index) => (
        <section key={message.role + '-' + index} aria-label={message.title + ' preview'} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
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
          {(Object.keys(promptViews) as PromptView[]).filter(item => item !== 'usages' || component).map(item => (
            <Button key={item} type="button" size="sm" variant={mode === item ? 'secondary' : 'ghost'}
              data-demo-view-action aria-label={promptViews[item]} aria-pressed={mode === item} onClick={() => setMode(item)}>
              {promptViews[item]}
              {item === 'usages' && <span className="rounded bg-muted px-1 text-xs">{usages.length}</span>}
            </Button>
          ))}
          {readOnly && <span className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Read-only</span>}
        </div>
        <div className="flex items-center gap-1.5">
          {mode !== 'usages' && <Button type="button" size="sm" variant="ghost" onClick={onShowTools}><PanelRight aria-hidden="true" />Tools</Button>}
          {!readOnly && component && <Button type="button" size="sm" variant="outline" onClick={cloneComponent}>
            <Copy aria-hidden="true" />Clone component
          </Button>}
          {!readOnly && (advanced || mode === 'preview') && (
            <Button type="button" size="sm" variant="outline" disabled={!assembled || blocked || preview.missing.length > 0} onClick={() => copy(assembled)}>
              <Clipboard aria-hidden="true" />Copy prompt
            </Button>
          )}
        </div>
      </div>
      <div ref={workspaceScroll} className="min-h-0 flex-1 overflow-y-auto kachamak-scroll" style={{ zoom: 'var(--workspace-canvas-zoom, 1)' }}>
        <article className={'@container mx-auto grid w-full gap-4 px-4 py-6 sm:px-8 ' + (advanced ? 'max-w-6xl' : 'max-w-4xl')}>
          <h1 className="break-words font-serif text-3xl font-semibold">{node.title}</h1>
          {instructions ? <>
            <PromptInstructions blocks={blocks} components={library.components} component={component} readOnly={readOnly} atLimit={atLimit} selectedBlock={selectedBlock}
              onInclude={(role, afterId) => setIncludeTarget({ role, afterId })}
              onAddText={addBlock} onFocus={setSelectedBlock} onInput={configureInput}
              onCopy={text => copy(text, 'Instructions')} onPaste={pasteComponent}
              onIntroduction={(id, introduction) => updateBlock(id, block => {
                if (block.kind === 'context') return { ...block, context: { ...block.context, introduction } };
                if (block.kind === 'input') return { ...block, instructionIntroduction: introduction };
                return block;
              })}
              onText={(id, text) => updateBlock(id, block => ({ ...block, text }))}/>
            {component && !readOnly && <Button type="button" size="sm" variant="outline" className="justify-self-start"
              onClick={() => copy(promptComponentReference(node.id), 'Component reference')}><Link2 aria-hidden="true"/>Copy include reference</Button>}
          </> :
            advanced ? <div className="grid min-w-0 items-start gap-4 @[600px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <PromptAdvanced inputs={preview.inputDefinitions} included={preview.included}
                readOnly={readOnly} onConfigure={configureInput}/>
              <div className="grid min-w-0 gap-3">
                <h2 className="text-sm font-semibold">Preview</h2>
                {previewContent}
              </div>
            </div> : mode === 'usages' ? <PromptReferenceList title="Usages" entries={usages}
              empty="This component has no usages yet." /> : previewContent}
        </article>
      </div>
      {!readOnly && includeTarget && <PromptComponentPicker
        title={component ? 'Component text' : PROMPT_MESSAGES[includeTarget.role]}
        entries={[...library.components.values()].filter(entry => canIncludeComponent(library.components, node.id, entry.node.id))}
        onPick={insertComponent} onClose={() => setIncludeTarget(undefined)}/>}
      {toolsHost && mode !== 'usages' && createPortal(
        <div aria-label="Prompt tools" className="grid gap-4 text-sm">
          {mode === 'preview' ? (
            <div className="grid gap-2">
              <h2 className="font-semibold">Preview inputs</h2>
              {!readOnly && previewInputs.map(({ key, block, from }) => (
                <div key={key} className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="sm" className="h-auto min-w-0 justify-start whitespace-normal break-words text-left"
                    onClick={() => showInput(key)}>{promptBlockLabel(block)}{from ? ' · ' + from.node.title : ''}</Button>
                  {block.kind === 'context' && <AddContext block={block} notes={notes} choices={noteChoices}
                    sources={promptContextSelection(block, promptInputForUse(block, inputs.get(key), explicitPreviewInputs)?.sources)}
                    onChange={change => { changePreviewSources(key, block, change); showInput(key); }} />}
                </div>
              ))}
              {!readOnly && preview.scene && <Button type="button" variant="ghost" size="sm"
                className="justify-start" onClick={() => showInput('scene-beat')}>Scene beat</Button>}
              {!readOnly && preview.summary && <Button type="button" variant="ghost" size="sm"
                className="justify-start" onClick={() => showInput('scene-summary')}>Scene to summarize</Button>}
              {!readOnly && preview.replacement && <Button type="button" variant="ghost" size="sm"
                className="justify-start" onClick={() => showInput('text-replacement')}>{preview.replacement.label}</Button>}
              {!readOnly && preview.workshop && <Button type="button" variant="ghost" size="sm"
                className="justify-start" onClick={() => showInput('workshop-message')}>Message</Button>}
              {!readOnly && !previewInputs.length && !needsBinderPicker && !preview.workshop && <p className="text-xs text-muted-foreground">No inputs available for this preview.</p>}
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
                if (action === 'component') setIncludeTarget({ role: active ? promptBlockRole(active) : 'user', afterId: active?.id });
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
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" className="accent-primary" checked={!active.hideInput} onChange={event => {
                    const show = event.target.checked;
                    updateBlock(active.id, block => isPromptInput(block) ? { ...block, hideInput: show ? undefined : true } : block);
                  }} />Show in Preview
                </label>
                <label className="flex items-start gap-2 text-xs">
                  <input type="checkbox" className="mt-0.5 accent-primary" checked={active.sourceText === true} onChange={event => {
                    const selected = event.target.checked;
                    updateBlock(active.id, block => isPromptInput(block) ? { ...block, sourceText: selected ? true : undefined } : block);
                  }} />
                  <span>Count as source text{active.kind === 'context' && <small className="block text-muted-foreground">Pasted text and full text from Binder.</small>}</span>
                </label>
              </>}
              {advanced && active.kind === 'context' && <ContextSettings block={active}
                onChange={patch => updateBlock(active.id, block => block.kind === 'context' ? { ...block, context: { ...block.context, ...patch } } : block)} />}
              {advanced && (active.kind !== 'context' || active.context?.customText !== false) &&
                (active.kind !== 'input' || active.format !== 'workshop-feedback') && <label className="grid gap-1">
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
              {advanced && active.kind === 'context' && <ContextSources block={active} notes={notes} title="Default context"
                choices={noteChoices} sources={promptContextSelection(active)}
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
