import type { NoteNode, SectionKey } from './types';

const textSections: ReadonlySet<SectionKey> = new Set(['binder', 'codex', 'planning', 'research', 'templates', 'prompts']);

export function canConvertNote(section: SectionKey, node: NoteNode): boolean {
  return textSections.has(section) && (node.kind === 'doc' || node.kind === 'folder') &&
    !node.kanban && !node.storyBoardPage && !node.canvasPage && !node.promptBlocks && !node.promptComponent &&
    !node.transaction && !node.bookStyle && !node.mapAtlas && !node.event && !node.timelineKind && !node.familyMembers;
}
