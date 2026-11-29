import { TABS, type NoteNode, type Novel } from './types';
import { stripHtml, uid } from './utils';

export const PROMPT_BLOCKS = {
  instructions: 'Instructions',
  text: 'Text',
  input: 'Text input',
  context: 'Project context',
  output: 'Output format',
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

type PromptBlockKind = keyof typeof PROMPT_BLOCKS;
type PromptSourceField = keyof typeof PROMPT_SOURCE_FIELDS;
export type PromptSource = { noteId: string; field: PromptSourceField };
type PromptBlockFields = { id: string; label: string; text: string };
export type PromptBlock = PromptBlockFields & (
  { kind: Exclude<PromptBlockKind, 'context'> } |
  { kind: 'context'; sources: PromptSource[] }
);
export type PromptInput = { text?: string; sources?: PromptSource[] };

export function makePromptBlock(kind: PromptBlockKind): PromptBlock {
  const fields = { id: uid(), label: PROMPT_BLOCKS[kind], text: '' };
  return kind === 'context' ? { ...fields, kind, sources: [] } : { ...fields, kind };
}

export function promptBlockLabel(block: PromptBlock): string {
  return block.label.trim() || PROMPT_BLOCKS[block.kind];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function validPromptBlocks(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length > MAX_PROMPT_BLOCKS) return false;
  const ids = new Set<string>();
  return value.every(block => {
    if (!isRecord(block) || typeof block.id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(block.id) || ids.has(block.id)
      || typeof block.kind !== 'string' || !Object.hasOwn(PROMPT_BLOCKS, block.kind)
      || typeof block.label !== 'string' || block.label.length > MAX_PROMPT_LABEL
      || typeof block.text !== 'string' || block.text.length > MAX_PROMPT_TEXT) return false;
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
  return blocks.flatMap(block => {
    const input = block.kind === 'input' || block.kind === 'context' ? inputs.get(block.id) : undefined;
    const parts = [(input?.text ?? block.text).trim()];
    if (block.kind === 'context') {
      for (const source of input?.sources ?? block.sources) {
        const note = notes.get(source.noteId);
        if (!note) continue;
        const text = promptSourceText(note.node[source.field] ?? '');
        if (text) parts.push(note.path + '\n' + text);
      }
    }
    const text = parts.filter(Boolean).join('\n\n');
    return text ? [{ id: block.id, label: promptBlockLabel(block), text }] : [];
  });
}
