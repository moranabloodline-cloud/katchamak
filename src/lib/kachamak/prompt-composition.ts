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
export type PromptSource = { noteId: string; field: PromptSourceField };
export type PromptOption = { id: string; label: string; text: string; wordMultiplier?: 0 | 2 | 3 };
export type PromptChoices = {
  options: PromptOption[];
  defaults: string[];
  multiple: boolean;
  combineWithText: boolean;
};
type PromptBlockFields = { id: string; label: string; text: string; message?: PromptRole; showLabel?: false; componentId?: string | null };
type InputFields = { description?: string; required?: boolean; sourceText?: true };
export type PromptTextBlock = PromptBlockFields & InputFields & { kind: 'input'; choices?: PromptChoices };
type PromptContextBlock = PromptBlockFields & InputFields & { kind: 'context'; sources: PromptSource[] };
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
      || (block.choices !== undefined && (block.kind !== 'input' || !validPromptChoices(block.choices)))) return false;
    ids.add(block.id);
    if (block.kind !== 'context') return block.sources === undefined;
    const noteIds = new Set<string>();
    return Array.isArray(block.sources) && block.sources.length <= MAX_PROMPT_SOURCES && block.sources.every(source => {
      if (!isRecord(source) || typeof source.noteId !== 'string' || !source.noteId || noteIds.has(source.noteId)
        || typeof source.field !== 'string' || !Object.hasOwn(PROMPT_SOURCE_FIELDS, source.field)) return false;
      noteIds.add(source.noteId);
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
      if (node.kind !== 'folder' || node.content || node.synopsis || node.notes) notes.set(node.id, { node, path, section });
      visit(node.children, path, section);
    }
  };
  for (const section of contextSections) {
    visit(novel.sections[section] ?? [], TABS.find(tab => tab.key === section)!.label, section);
  }
  return notes;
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

export function composePrompt(
  blocks: readonly PromptBlock[],
  notes: ReadonlyMap<string, ContextNote>,
  inputs: ReadonlyMap<string, PromptInput>,
  { components, rootComponent }: {
    components?: ReadonlyMap<string, PromptLibraryEntry>;
    rootComponent?: string;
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
  const drafts = entries.map(({ id, block, role, inputKey }) => {
    const input = isPromptInput(block) ? inputs.get(inputKey) : undefined;
    const text = (input?.text ?? block.text).trim();
    const counted = isPromptInput(block) && block.sourceText;
    if (counted && text) sourceText.set('input/' + inputKey, text);
    const content: string[] = [];
    if (block.kind === 'context') {
      const groups = new Map<string, string[]>();
      if (text) {
        if (counted) groups.set('source_passage', [promptXmlBlock('text', escapePromptXml(text))]);
        else groups.set('additional_context', [escapePromptXml(text)]);
      }
      for (const source of input?.sources ?? block.sources) {
        const note = notes.get(source.noteId);
        if (!note) continue;
        const key = JSON.stringify([source.noteId, source.field]);
        if (!noteTexts.has(key)) noteTexts.set(key, promptSourceText(note.node[source.field] ?? ''));
        const body = noteTexts.get(key)!;
        if (!body) continue;
        const passage = counted && source.field === 'content' && note.section === 'binder';
        if (passage) sourceText.set(key, body);
        const codex = note.section === 'codex';
        const group = passage ? 'source_passage' : codex ? 'codex' : note.section === 'binder' ? 'binder' : 'project_notes';
        const kind = note.node.kind;
        const tag = codex ? 'entry' : kind === 'chapter' || kind === 'scene' ? kind : 'note';
        const attributes = { [codex ? 'name' : 'title']: note.node.title, path: note.path, field: contextFields[source.field] };
        const items = groups.get(group) ?? [];
        items.push(promptXmlBlock(tag, escapePromptXml(body), attributes));
        groups.set(group, items);
      }
      for (const [tag, items] of groups) content.push(promptXmlBlock(tag, items.join('\n\n')));
    } else content.push(text);
    const selected = block.kind === 'input' && block.choices
      ? selectedPromptChoices(block.choices, text, input?.choiceIds) : [];
    return { id, block, role, inputKey, content, selected };
  });
  const sourceWords = [...sourceText.values()].reduce((count, text) => count + text.split(/\s+/).length, 0);
  const missing: { id: string; label: string }[] = [];
  const parts = drafts.flatMap(({ id, block, role, inputKey, content, selected }) => {
    const choices = selected.map(option => {
      const words = sourceWords * promptWordMultiplier(option);
      const text = option.text.trim() || option.label.trim();
      return words ? [text, 'Target about ' + words.toLocaleString('en-US') + ' words.'].filter(Boolean).join(' ') : text;
    });
    const text = [...choices, ...content].filter(Boolean).join('\n\n');
    if (!text) {
      if (isPromptInput(block) && block.required && !missing.some(item => item.id === inputKey)) {
        missing.push({ id: inputKey, label: promptBlockLabel(block) });
      }
      return [];
    }
    const label = block.showLabel === false ? '' : promptBlockLabel(block);
    return [{ id, label, text, role, structured: block.kind === 'context' }];
  });
  return { parts, missing, inputDefinitions: [...definitions.values()], included: [...included.values()], issues: [...issues], sourceWords };
}
