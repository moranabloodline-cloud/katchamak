import { TABS, type NoteNode, type Novel, type SectionKey } from './types';
import { stripHtml, uid } from './utils';

export const PROMPT_BLOCKS = {
  instructions: 'Instructions',
  text: 'Text',
  input: 'Text input',
  context: 'Project context',
  output: 'Output format',
} as const;

export const PROMPT_MESSAGES = { system: 'System Message', user: 'User Message' } as const;

export const PROMPT_BLOCK_MENU = {
  ...PROMPT_MESSAGES,
  ...PROMPT_BLOCKS,
  'preset-instructions': 'Instruction choices',
  'preset-length': 'Length choices',
  'source-passage': 'Source passage',
  'additional-context': 'Additional Context',
  'additional-instructions': 'Additional Instructions',
} as const;

export const PROMPT_SOURCE_FIELDS = {
  content: 'Full text',
  synopsis: 'Synopsis',
  notes: 'Notes',
} as const;

export const MAX_PROMPT_BLOCKS = 40;
export const MAX_PROMPT_SOURCES = 32;
export const MAX_PROMPT_LABEL = 100;
export const MAX_PROMPT_TEXT = 60_000;
export const MAX_PROMPT_CHOICES = 20;
export const MAX_PROMPT_DESCRIPTION = 300;
export const MAX_PROMPT_CHOICE_TEXT = 4_000;

type PromptBlockKind = keyof typeof PROMPT_BLOCKS;
export type PromptRole = keyof typeof PROMPT_MESSAGES;
type PromptSourceField = keyof typeof PROMPT_SOURCE_FIELDS;
export const PROMPT_CONTEXT_TYPES = {
  manuscript: 'Full manuscript',
  act: 'Act',
  chapter: 'Chapter',
  scene: 'Scene',
  note: 'Binder note',
  codex: 'Codex entry',
  label: 'Label',
} as const;
export type PromptContextType = keyof typeof PROMPT_CONTEXT_TYPES;
export const DEFAULT_CONTEXT_TYPES: PromptContextType[] = ['act', 'chapter', 'scene', 'note', 'codex'];
export type PromptSource = (
  { noteId: string; scope?: 'branch' } | { scope: 'manuscript' } | { scope: 'label'; label: string }
) & { field: PromptSourceField };
export type PromptContextSettings = {
  allowed?: PromptContextType[];
  multiple?: false;
  buttonLabel?: string;
  includeNotes?: false;
  deduplicate?: true;
  customText?: false;
  introduction?: string;
};
export type PromptOption = { id: string; label: string; text: string; wordMultiplier?: 0 | 2 | 3 };
export type PromptChoices = {
  options: PromptOption[];
  defaults: string[];
  multiple: boolean;
  combineWithText: boolean;
};
type PromptBlockFields = { id: string; label: string; text: string; message?: PromptRole; showLabel?: false; componentId?: string | null };
type InputFields = { description?: string; required?: boolean; sourceText?: true; hideInput?: true };
export type PromptTextBlock = PromptBlockFields & InputFields & {
  kind: 'input'; choices?: PromptChoices; instructionIntroduction?: string;
};
export type PromptContextBlock = PromptBlockFields & InputFields & {
  kind: 'context'; sources: PromptSource[]; context?: PromptContextSettings;
};
export type PromptBlock = PromptBlockFields & (
  { kind: Exclude<PromptBlockKind, 'input' | 'context'> } | PromptTextBlock | PromptContextBlock
);
export type PromptInput = { text?: string; sources?: PromptSource[]; choiceIds?: string[] };

export function isPromptInput(block: PromptBlock): block is PromptTextBlock | PromptContextBlock {
  return block.kind === 'input' || block.kind === 'context';
}

export function isPromptComponentLink(block: PromptBlock): block is PromptBlock & { componentId: string | null } {
  return block.componentId !== undefined;
}

export function makePromptComponentLink(source: NoteNode, message: PromptRole): PromptBlock {
  return { id: uid(), kind: 'text', label: source.title.slice(0, MAX_PROMPT_LABEL), text: '', componentId: source.id, message };
}

export const promptComponentReference = (id: string) => '[[component:' + id + ']]';
export const readPromptComponentReference = (text: string) => text.trim().match(/^\[\[component:([A-Za-z0-9_-]{1,128})\]\]$/)?.[1];

export function promptSourceKey(source: PromptSource): string {
  if (source.scope === 'manuscript') return 'scope/manuscript';
  if (source.scope === 'label') return 'scope/label/' + source.label;
  return 'note/' + source.noteId;
}

export function promptContextSelection(block: PromptContextBlock, sources = block.sources): PromptSource[] {
  return block.context?.multiple === false ? sources.slice(0, 1) : sources;
}

export function makePromptOption(label = '', text = ''): PromptOption {
  return { id: uid(), label, text };
}

export function promptWordMultiplier(option: PromptOption): 0 | 2 | 3 {
  if (option.wordMultiplier !== undefined) return option.wordMultiplier;
  // Recognize the built-in choices saved before numerical targets were supported.
  if (option.label === 'Double' && option.text === 'Aim for roughly twice the original length.') return 2;
  if (option.label === 'Triple' && option.text === 'Aim for roughly three times the original length.') return 3;
  return 0;
}

export function makePromptBlock(kind: keyof typeof PROMPT_BLOCK_MENU): PromptBlock {
  if (kind === 'system' || kind === 'user') {
    return { id: uid(), kind: 'text', label: PROMPT_MESSAGES[kind], text: '', message: kind, showLabel: false };
  }
  if (kind === 'source-passage') {
    return { id: uid(), kind: 'context', label: 'Source passage', text: '', sources: [], sourceText: true };
  }
  if (kind === 'additional-context') {
    return {
      id: uid(), kind: 'context', label: 'Additional Context', text: '', sources: [],
      description: 'Add chapters, scenes or story references for this prompt.',
      context: {
        allowed: ['manuscript', ...DEFAULT_CONTEXT_TYPES], buttonLabel: 'Context', deduplicate: true, customText: false,
        introduction: 'Use the project references below as context for this response.',
      },
    };
  }
  if (kind === 'additional-instructions') {
    return {
      id: uid(), kind: 'input', label: 'Instructions', text: '', message: 'system',
      description: 'Optional directions for the role, approach, or response.',
      instructionIntroduction: 'Apply the following additional directions to this response.',
    };
  }
  if (kind === 'preset-instructions' || kind === 'preset-length') {
    const length = kind === 'preset-length';
    return {
      id: uid(), kind: 'input', label: length ? 'Length' : 'Instructions', text: '', message: 'system',
      description: length ? 'Set a target length relative to the original or enter your own.' : 'Choose the changes you want to make.',
      choices: {
        defaults: [], multiple: !length, combineWithText: !length,
        options: length ? [
          { ...makePromptOption('Double', 'Aim for roughly twice the original length.'), wordMultiplier: 2 },
          { ...makePromptOption('Triple', 'Aim for roughly three times the original length.'), wordMultiplier: 3 },
        ] : [
          makePromptOption('Setting', 'Ground the passage in specific details of its setting.'),
          makePromptOption('Sensory detail', 'Add sensory details that the viewpoint character would notice.'),
          makePromptOption('Character depth', 'Develop the character’s reactions and motivations.'),
        ],
      },
    };
  }
  const fields = { id: uid(), label: PROMPT_BLOCKS[kind], text: '' };
  return kind === 'context' ? { ...fields, kind, sources: [] } : { ...fields, kind };
}

export function promptBlockLabel(block: PromptBlock): string {
  return block.label.trim() || PROMPT_BLOCKS[block.kind];
}

export function promptBlockRole(block: PromptBlock): PromptRole {
  return block.message ?? (block.kind === 'instructions' ? 'system' : 'user');
}

export function selectedPromptChoices(choices: PromptChoices, text: string, ids = choices.defaults) {
  if (!choices.combineWithText && text.trim()) return [];
  const selected = choices.options.filter(option => ids.includes(option.id));
  return choices.multiple ? selected : selected.slice(0, 1);
}

export function togglePromptChoice(choices: PromptChoices, selected: string[], id: string) {
  if (selected.includes(id)) return selected.filter(value => value !== id);
  return choices.multiple ? [...selected, id] : [id];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const validId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const limitedText = (value: unknown, limit: number): value is string =>
  typeof value === 'string' && value.length <= limit;

function validPromptChoices(value: unknown): boolean {
  if (!isRecord(value) || typeof value.multiple !== 'boolean' || typeof value.combineWithText !== 'boolean'
    || !Array.isArray(value.options) || value.options.length > MAX_PROMPT_CHOICES || !Array.isArray(value.defaults)
    || value.defaults.length > (value.multiple ? value.options.length : 1)) return false;
  const ids = new Set<string>();
  for (const option of value.options) {
    if (!isRecord(option) || !validId(option.id) || ids.has(option.id)
      || !limitedText(option.label, MAX_PROMPT_LABEL) || !limitedText(option.text, MAX_PROMPT_CHOICE_TEXT)
      || (option.wordMultiplier !== undefined && option.wordMultiplier !== 0 && option.wordMultiplier !== 2 && option.wordMultiplier !== 3)) return false;
    ids.add(option.id);
  }
  return new Set(value.defaults).size === value.defaults.length &&
    value.defaults.every(id => typeof id === 'string' && ids.has(id));
}

function validContextSettings(value: unknown): boolean {
  return isRecord(value)
    && (value.allowed === undefined || Array.isArray(value.allowed)
      && new Set(value.allowed).size === value.allowed.length
      && value.allowed.every(kind => typeof kind === 'string' && Object.hasOwn(PROMPT_CONTEXT_TYPES, kind)))
    && (value.multiple === undefined || value.multiple === false)
    && (value.buttonLabel === undefined || limitedText(value.buttonLabel, MAX_PROMPT_LABEL))
    && (value.includeNotes === undefined || value.includeNotes === false)
    && (value.deduplicate === undefined || value.deduplicate === true)
    && (value.customText === undefined || value.customText === false)
    && (value.introduction === undefined || limitedText(value.introduction, MAX_PROMPT_DESCRIPTION));
}

export function validPromptBlocks(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length > MAX_PROMPT_BLOCKS) return false;
  const ids = new Set<string>();
  return value.every(block => {
    if (!isRecord(block) || !validId(block.id) || ids.has(block.id)
      || typeof block.kind !== 'string' || !Object.hasOwn(PROMPT_BLOCKS, block.kind)
      || !limitedText(block.label, MAX_PROMPT_LABEL) || !limitedText(block.text, MAX_PROMPT_TEXT)
      || (block.message !== undefined && block.message !== 'system' && block.message !== 'user')
      || (block.showLabel !== undefined && (block.showLabel !== false || block.kind !== 'text' || !block.message))
      || (block.componentId !== undefined && (block.kind !== 'text' || block.text !== '' || (block.componentId !== null && !validId(block.componentId))))
      || (block.sourceText !== undefined && (block.sourceText !== true || (block.kind !== 'input' && block.kind !== 'context')))
      || (block.description !== undefined && !limitedText(block.description, MAX_PROMPT_DESCRIPTION))
      || (block.required !== undefined && typeof block.required !== 'boolean')
      || (block.hideInput !== undefined && (block.hideInput !== true || (block.kind !== 'input' && block.kind !== 'context')))
      || (block.instructionIntroduction !== undefined &&
        (block.kind !== 'input' || !limitedText(block.instructionIntroduction, MAX_PROMPT_DESCRIPTION)))
      || (block.context !== undefined && (block.kind !== 'context' || !validContextSettings(block.context)))
      || (block.choices !== undefined && (block.kind !== 'input' || !validPromptChoices(block.choices)))) return false;
    ids.add(block.id);
    if (block.kind !== 'context') return block.sources === undefined;
    const noteIds = new Set<string>();
    return Array.isArray(block.sources) && block.sources.length <= MAX_PROMPT_SOURCES && block.sources.every(source => {
      if (!isRecord(source) || typeof source.field !== 'string' || !Object.hasOwn(PROMPT_SOURCE_FIELDS, source.field)) return false;
      if (source.scope === 'label') {
        if (!limitedText(source.label, MAX_PROMPT_LABEL) || !source.label.trim()) return false;
      } else if (source.scope !== 'manuscript' && ((source.scope !== undefined && source.scope !== 'branch') ||
        typeof source.noteId !== 'string' || !source.noteId)) return false;
      const key = promptSourceKey(source as PromptSource);
      if (noteIds.has(key)) return false;
      noteIds.add(key);
      return true;
    });
  });
}

const contextSections = ['binder', 'codex', 'planning', 'research', 'timeline'] as const;
type ContextNote = { node: NoteNode; path: string; section: SectionKey };
export type PromptLibraryEntry = { node: NoteNode; path: string };

export function promptLibrary(novel: Novel) {
  const entries: PromptLibraryEntry[] = [];
  const components = new Map<string, PromptLibraryEntry>();
  function visit(nodes: NoteNode[], parent: string) {
    for (const node of nodes) {
      if (node.hidden) continue;
      const path = parent ? parent + ' / ' + node.title : node.title;
      if (node.promptBlocks) {
        const entry = { node, path };
        entries.push(entry);
        if (node.promptComponent) components.set(node.id, entry);
      }
      visit(node.children, path);
    }
  }
  visit(novel.sections.prompts ?? [], '');
  return { entries, components };
}

export function canIncludeComponent(components: ReadonlyMap<string, PromptLibraryEntry>, ownerId: string, targetId: string) {
  const pending = [targetId];
  const visited = new Set<string>();
  while (pending.length) {
    const id = pending.pop()!;
    if (id === ownerId) return false;
    if (visited.has(id)) continue;
    visited.add(id);
    for (const block of components.get(id)?.node.promptBlocks ?? []) {
      if (block.componentId) pending.push(block.componentId);
    }
  }
  return components.has(targetId);
}

export function promptContextNotes(novel: Novel): Map<string, ContextNote> {
  const notes = new Map<string, ContextNote>();
  const visit = (nodes: NoteNode[], parent: string, section: SectionKey) => {
    for (const node of nodes) {
      if (node.hidden) continue;
      const path = parent + ' / ' + node.title;
      notes.set(node.id, { node, path, section });
      visit(node.children, path, section);
    }
  };
  for (const section of contextSections) {
    visit(novel.sections[section] ?? [], TABS.find(tab => tab.key === section)!.label, section);
  }
  return notes;
}

export function promptContextType(note: ContextNote): PromptContextType | undefined {
  if (note.section === 'codex') return 'codex';
  if (note.section !== 'binder') return undefined;
  const { kind } = note.node;
  return kind === 'act' || kind === 'chapter' || kind === 'scene' ? kind : 'note';
}

export function promptSourceName(source: PromptSource, notes: ReadonlyMap<string, ContextNote>): string | undefined {
  if (source.scope === 'manuscript') return 'Binder / Full manuscript';
  if (source.scope === 'label') return 'Label / ' + source.label;
  return notes.get(source.noteId)?.path;
}

function promptSourceNotes(source: PromptSource, notes: ReadonlyMap<string, ContextNote>): ContextNote[] {
  if (source.scope === 'manuscript') return [...notes.values()].filter(note => note.section === 'binder');
  if (source.scope === 'label') return [...notes.values()].filter(note =>
    (note.section === 'binder' || note.section === 'codex') && note.node.label === source.label);
  const root = notes.get(source.noteId);
  if (!root) return [];
  if (source.scope !== 'branch' || root.section !== 'binder') return [root];
  const branch: ContextNote[] = [];
  const visit = (node: NoteNode) => {
    const note = notes.get(node.id);
    if (!note) return;
    branch.push(note);
    node.children.forEach(visit);
  };
  visit(root.node);
  return branch;
}

// Imported rich text is parsed in an inert template and rendered as text only.
export function promptSourceText(html: string): string {
  if (!html || typeof document === 'undefined') return stripHtml(html).trim();
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll('script,style,iframe,object,svg').forEach(node => node.remove());
  template.content.querySelectorAll('br,p,div,li,h1,h2,h3,h4,h5,h6,blockquote,pre,tr,section').forEach(node => {
    node.after('\n');
  });
  template.content.querySelectorAll('td,th').forEach(node => node.after('\t'));
  return (template.content.textContent ?? '').replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

const contextFields = { content: 'full_text', synopsis: 'synopsis', notes: 'notes' } as const;
const xmlEntities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

function escapePromptXml(value: string, attribute = false): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(attribute ? /[&<>"]/g : /[&<>]/g, character => xmlEntities[character]);
}

function promptXmlBlock(tag: string, body: string, attributes: Record<string, string> = {}): string {
  const fields = Object.entries(attributes).map(([key, value]) => ' ' + key + '="' + escapePromptXml(value, true) + '"').join('');
  return '<' + tag + fields + '>\n' + body + '\n</' + tag + '>';
}

type PromptInputBlock = PromptTextBlock | PromptContextBlock;
export type ResolvedPromptInput = { key: string; block: PromptInputBlock; from?: PromptLibraryEntry };

const MAX_EXPANDED_BLOCKS = 400;
const MAX_COMPONENT_DEPTH = 12;

function promptLanguageLabel(projectLanguage?: string): string {
  const language = projectLanguage?.trim() || 'General English';
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(language)) return language;
  try {
    return new Intl.DisplayNames('en', { type: 'language', fallback: 'none' }).of(language) ?? language;
  } catch {
    return language;
  }
}

export function composePrompt(
  blocks: readonly PromptBlock[],
  notes: ReadonlyMap<string, ContextNote>,
  inputs: ReadonlyMap<string, PromptInput>,
  { components, rootComponent, projectLanguage, projectSeries }: {
    components?: ReadonlyMap<string, PromptLibraryEntry>;
    rootComponent?: string;
    projectLanguage?: string;
    projectSeries?: string;
  } = {},
) {
  const included = new Map<string, PromptLibraryEntry>();
  const definitions = new Map<string, ResolvedPromptInput>();
  const entries: { id: string; block: PromptBlock; role: PromptRole; inputKey: string }[] = [];
  const issues = new Set<string>();
  const visiting = new Set<string>(rootComponent ? [rootComponent] : []);
  let visitedBlocks = 0;
  function collect(items: readonly PromptBlock[], prefix: string, from?: PromptLibraryEntry, role?: PromptRole) {
    for (const block of items) {
      if (++visitedBlocks > MAX_EXPANDED_BLOCKS) {
        issues.add('This prompt exceeds the expanded block limit.');
        return;
      }
      const id = prefix + block.id;
      const destination = role ?? promptBlockRole(block);
      if (isPromptComponentLink(block)) {
        const component = block.componentId ? components?.get(block.componentId) : undefined;
        if (!component) {
          issues.add('Unavailable component · ' + promptBlockLabel(block));
        } else if (visiting.has(component.node.id)) {
          issues.add('Circular component link · ' + component.node.title);
        } else if (visiting.size >= MAX_COMPONENT_DEPTH) {
          issues.add('Component nesting limit · ' + component.node.title);
        } else {
          included.set(component.node.id, component);
          visiting.add(component.node.id);
          collect(component.node.promptBlocks ?? [], id + '/', component, destination);
          visiting.delete(component.node.id);
        }
        continue;
      }
      const inputKey = from ? JSON.stringify([from.node.id, block.id]) : block.id;
      if (isPromptInput(block) && !definitions.has(inputKey)) definitions.set(inputKey, { key: inputKey, block, from });
      entries.push({ id, block, role: destination, inputKey });
    }
  }
  collect(blocks, '', undefined, rootComponent ? 'user' : undefined);

  const sourceText = new Map<string, string>();
  const noteTexts = new Map<string, string>();
  const supplied = { system: new Set<string>(), user: new Set<string>() };
  const selectedCodex = { system: new Set<string>(), user: new Set<string>() };
  const resolveReference = (note: ContextNote, field: PromptSourceField) => {
    const key = JSON.stringify([note.node.id, field]);
    if (!noteTexts.has(key)) noteTexts.set(key, promptSourceText(note.node[field] ?? ''));
    return { key, note, field, body: noteTexts.get(key)! };
  };
  let codexReferences: ReturnType<typeof resolveReference>[] | undefined;
  const withInputs = entries.map(entry => {
    const { inputKey, role } = entry;
    const input = isPromptInput(entry.block) && !entry.block.hideInput ? inputs.get(inputKey) : undefined;
    const glossary = entry.block.kind === 'text' && entry.block.showLabel === false && entry.block.text.trim() === '{codex.context}';
    let block = entry.block;
    let references: ReturnType<typeof resolveReference>[] = [];
    if (glossary) {
      block = { ...block, kind: 'context', text: '', sources: [], context: {
        deduplicate: true,
        introduction: 'Use the following Codex glossary to keep characters, places, objects, and lore consistent.',
      } };
      codexReferences ??= [...notes.values()].filter(note => note.section === 'codex').map(note => {
        const content = resolveReference(note, 'content');
        return content.body ? content : resolveReference(note, 'synopsis');
      }).filter(reference => reference.body);
      references = codexReferences;
    }
    if (!glossary && block.kind === 'context') {
      references = promptContextSelection(block, input?.sources).flatMap(source =>
        promptSourceNotes(source, notes).map(note => resolveReference(note, source.field))).filter(reference => reference.body);
      if (block.context?.includeNotes !== false) {
        for (const { note } of references) {
          if (note.section === 'codex') selectedCodex[role].add(note.node.id);
          if (!block.context?.deduplicate) supplied[role].add(note.node.id);
        }
      }
    }
    return { ...entry, block, input, references, glossary };
  });
  const drafts = withInputs.map(({ id, block, role, inputKey, input, references, glossary }) => {
    const text = block.kind === 'context' && block.context?.customText === false ? '' : (input?.text ?? block.text).trim();
    const rawText = block.kind === 'text' && block.showLabel === false;
    const contextTemplate = rawText ? text.match(/^\{(personas|series\.context)\}(?:[ \t]*\r?\n([\s\S]*))?$/) : null;
    const contextType = contextTemplate?.[1];
    const contextBody = contextTemplate?.[2]?.trim();
    const counted = isPromptInput(block) && block.sourceText;
    if (counted && text) sourceText.set('input/' + inputKey, text);
    const content: string[] = [];
    if (block.kind === 'context') {
      const groups = new Map<string, string[]>();
      if (text) {
        if (counted) groups.set('source_passage', [promptXmlBlock('text', escapePromptXml(text))]);
        else groups.set('additional_context', [escapePromptXml(text)]);
      }
      const added = new Set<string>();
      for (const { key, note, field, body } of block.context?.includeNotes === false ? [] : references) {
        if (glossary && selectedCodex[role].has(note.node.id)) continue;
        if (added.has(key) || (block.context?.deduplicate && supplied[role].has(note.node.id))) continue;
        added.add(key);
        if (block.context?.deduplicate) supplied[role].add(note.node.id);
        const passage = counted && field === 'content' && note.section === 'binder';
        if (passage) sourceText.set(key, body);
        const codex = note.section === 'codex';
        const group = passage ? 'source_passage' : codex ? 'codex' : note.section === 'binder' ? 'binder' : 'project_notes';
        const kind = note.node.kind;
        const tag = codex ? 'entry' : kind === 'chapter' || kind === 'scene' ? kind : 'note';
        const attributes = { [codex ? 'name' : 'title']: note.node.title, path: note.path, field: contextFields[field] };
        const items = groups.get(group) ?? [];
        items.push(promptXmlBlock(tag, escapePromptXml(body), attributes));
        groups.set(group, items);
      }
      for (const [tag, items] of groups) content.push(promptXmlBlock(tag, items.join('\n\n')));
      const introduction = block.context?.introduction?.trim();
      if (content.length && introduction) content.unshift(introduction);
    } else if (contextType === 'personas') {
      if (contextBody) content.push(
        'Use these author preferences when preparing your response.',
        promptXmlBlock('personas', escapePromptXml(contextBody)),
      );
    } else if (contextType === 'series.context') {
      const series = projectSeries?.trim();
      if (series) {
        content.push('This novel is part of the “' + series + '” series.');
        if (contextBody) content.push(promptXmlBlock('seriesDescription', escapePromptXml(contextBody)));
      }
    } else {
      content.push(rawText
        ? text.replaceAll('{novel.language}', () => promptLanguageLabel(projectLanguage))
        : text);
    }
    const selected = block.kind === 'input' && block.choices
      ? selectedPromptChoices(block.choices, text, input?.choiceIds) : [];
    return {
      id, block, role, inputKey, content, selected, satisfied: !!(text || references.length),
      structured: block.kind === 'context' || !!contextTemplate,
    };
  });
  const sourceWords = [...sourceText.values()].reduce((count, text) => count + text.split(/\s+/).length, 0);
  const missing: { id: string; label: string }[] = [];
  const parts = drafts.flatMap(({ id, block, role, inputKey, content, selected, satisfied, structured }) => {
    const choices = selected.map(option => {
      const words = sourceWords * promptWordMultiplier(option);
      const text = option.text.trim() || option.label.trim();
      return words ? [text, 'Target about ' + words.toLocaleString('en-US') + ' words.'].filter(Boolean).join(' ') : text;
    });
    const text = [...choices, ...content].filter(Boolean).join('\n\n');
    if (!text) {
      if (!satisfied && isPromptInput(block) && block.required && !missing.some(item => item.id === inputKey)) {
        missing.push({ id: inputKey, label: promptBlockLabel(block) });
      }
      return [];
    }
    if (block.kind === 'input' && block.instructionIntroduction !== undefined) {
      const message = [block.instructionIntroduction.trim(), promptXmlBlock('instructions', escapePromptXml(text))]
        .filter(Boolean).join('\n\n');
      return [{ id, label: '', text: message, role, structured: true }];
    }
    const label = block.showLabel === false ? '' : promptBlockLabel(block);
    return [{ id, label, text, role, structured }];
  });
  return { parts, missing, inputDefinitions: [...definitions.values()], included: [...included.values()], issues: [...issues], sourceWords };
}
