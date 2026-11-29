import { TABS, type NoteNode, type Novel } from './types';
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
export type PromptOption = { id: string; label: string; text: string };
export type PromptChoices = {
  options: PromptOption[];
  defaults: string[];
  multiple: boolean;
  combineWithText: boolean;
};
type PromptBlockFields = { id: string; label: string; text: string; message?: PromptRole; showLabel?: false };
type InputFields = { description?: string; required?: boolean };
export type PromptTextBlock = PromptBlockFields & InputFields & { kind: 'input'; choices?: PromptChoices };
type PromptContextBlock = PromptBlockFields & InputFields & { kind: 'context'; sources: PromptSource[] };
export type PromptBlock = PromptBlockFields & (
  { kind: Exclude<PromptBlockKind, 'input' | 'context'> } | PromptTextBlock | PromptContextBlock
);
export type PromptInput = { text?: string; sources?: PromptSource[]; choiceIds?: string[] };

export function isPromptInput(block: PromptBlock): block is PromptTextBlock | PromptContextBlock {
  return block.kind === 'input' || block.kind === 'context';
}

export function makePromptOption(label = '', text = ''): PromptOption {
  return { id: uid(), label, text };
}

export function makePromptBlock(kind: keyof typeof PROMPT_BLOCK_MENU): PromptBlock {
  if (kind === 'system' || kind === 'user') {
    return { id: uid(), kind: 'text', label: PROMPT_MESSAGES[kind], text: '', message: kind, showLabel: false };
  }
  if (kind === 'preset-instructions' || kind === 'preset-length') {
    const length = kind === 'preset-length';
    return {
      id: uid(), kind: 'input', label: length ? 'Length' : 'Instructions', text: '', message: 'system',
      description: length ? 'Set a target length relative to the original or enter your own.' : 'Choose the changes you want to make.',
      choices: {
        defaults: [], multiple: !length, combineWithText: !length,
        options: length ? [
          makePromptOption('Double', 'Aim for roughly twice the original length.'),
          makePromptOption('Triple', 'Aim for roughly three times the original length.'),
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
      || !limitedText(option.label, MAX_PROMPT_LABEL) || !limitedText(option.text, MAX_PROMPT_CHOICE_TEXT)) return false;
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
type ContextNote = { node: NoteNode; path: string };

export function promptContextNotes(novel: Novel): Map<string, ContextNote> {
  const notes = new Map<string, ContextNote>();
  const visit = (nodes: NoteNode[], parent: string) => {
    for (const node of nodes) {
      if (node.hidden) continue;
      const path = parent + ' / ' + node.title;
      if (node.kind !== 'folder' || node.content || node.synopsis || node.notes) notes.set(node.id, { node, path });
      visit(node.children, path);
    }
  };
  for (const section of contextSections) {
    visit(novel.sections[section] ?? [], TABS.find(tab => tab.key === section)!.label);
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

export function composePrompt(
  blocks: readonly PromptBlock[],
  notes: ReadonlyMap<string, ContextNote>,
  inputs: ReadonlyMap<string, PromptInput>,
) {
  const missing: { id: string; label: string }[] = [];
  const parts = blocks.flatMap(block => {
    const input = isPromptInput(block) ? inputs.get(block.id) : undefined;
    const customText = (input?.text ?? block.text).trim();
    const content = block.kind === 'input' && block.choices
      ? selectedPromptChoices(block.choices, customText, input?.choiceIds).map(option => option.text.trim() || option.label.trim())
      : [];
    content.push(customText);
    if (block.kind === 'context') {
      for (const source of input?.sources ?? block.sources) {
        const note = notes.get(source.noteId);
        if (!note) continue;
        const text = promptSourceText(note.node[source.field] ?? '');
        if (text) content.push(note.path + '\n' + text);
      }
    }
    const text = content.filter(Boolean).join('\n\n');
    if (!text) {
      if (isPromptInput(block) && block.required) missing.push({ id: block.id, label: promptBlockLabel(block) });
      return [];
    }
    const label = block.showLabel === false ? '' : promptBlockLabel(block);
    return [{ id: block.id, label, text, role: promptBlockRole(block) }];
  });
  return { parts, missing };
}
