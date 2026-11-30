import {v5 as namedUuid} from 'uuid';
import type {NoteNode, Novel, TabKey, ViewMode} from './types';
import {findNode, forEachNode} from './utils';

export function containsKanbanBoard(node: NoteNode): boolean {
  return !!node.kanban || node.children.some(containsKanbanBoard);
}

const migrationSources = new WeakMap<NoteNode[], {book: Novel; folderId: string}>();

export function kanbanMigrationSource(book: Novel) {
  return migrationSources.get(book.sections.planning);
}

/** Old backups are accepted as-is. Move their existing branches in one project update. */
export function migratePlanningKanban(book: Novel, historyFolderId?: string): Novel {
  const oldRoots = book.sections.kanban ?? [];
  const trashed = book.trash?.some(item => item.section === 'kanban');
  if (!oldRoots.length && !trashed && !historyFolderId) return book;

  // Two devices opening the same saved project must create the same folder ID.
  let folderId = historyFolderId;
  if (!folderId) {
    const used = new Set<string>();
    for (const roots of Object.values(book.sections)) forEachNode(roots, node => used.add(node.id));
    for (const item of book.trash ?? []) forEachNode([item.node], node => used.add(node.id));
    let attempt = 0;
    do folderId = namedUuid(`draftopus:planning-kanban:${book.id}:${attempt++}`, namedUuid.URL);
    while (used.has(folderId));
  }
  const date = book.createdAt ?? 0;
  const folder: NoteNode = {
    id: folderId, title: 'Kanban Boards', kind: 'folder', icon: 'folder',
    content: '', synopsis: '', notes: '', status: '', label: '',
    createdAt: date, updatedAt: date, children: oldRoots,
  };
  const planning = [...(book.sections.planning ?? []), folder];
  const trash = trashed ? book.trash.map(item => item.section === 'kanban'
    ? {...item, section: 'planning' as const, parentId: item.parentId ?? folder.id}
    : item) : book.trash;
  const kanbanWasVisible = !book.hiddenTabs?.includes('kanban') && !book.hiddenSections?.includes('kanban');
  if (!historyFolderId) migrationSources.set(planning, {book, folderId});
  return {
    ...book, sections: {...book.sections, planning, kanban: []}, trash,
    ...(kanbanWasVisible && book.hiddenTabs?.includes('planning') ? {hiddenTabs: book.hiddenTabs.filter(tab => tab !== 'planning')} : {}),
    ...(kanbanWasVisible && book.hiddenSections?.includes('planning') ? {hiddenSections: book.hiddenSections.filter(tab => tab !== 'planning')} : {}),
  };
}

export function legacyKanbanSelection(book: Novel | undefined, id: string | null): string | null {
  const roots = book?.sections.planning ?? [];
  if (id && findNode(roots, id)) return id;
  const firstBoard = (nodes: NoteNode[]): string | null => {
    for (const node of nodes) {
      if (node.hidden) continue;
      const found = node.kanban ? node.id : firstBoard(node.children);
      if (found) return found;
    }
    return null;
  };
  return firstBoard(roots);
}

type BoardSelection = {
  activeNovelId: string | null;
  activeTab: TabKey;
  selectedNodeId?: string | null;
  view: ViewMode;
  novels?: Novel[];
};

export function selectedPlanningBoard(state: BoardSelection): (NoteNode & Required<Pick<NoteNode, 'kanban'>>) | null {
  const {activeTab, selectedNodeId, view} = state;
  if (!selectedNodeId || view === 'homepage' || (activeTab !== 'planning' && !activeTab.startsWith('note:'))) return null;
  const roots = state.novels?.find(book => book.id === state.activeNovelId)?.sections.planning ?? [];
  const scoped = activeTab.startsWith('note:') ? findNode(roots, activeTab.slice(5)) : null;
  if (activeTab !== 'planning' && !scoped) return null;
  const node = findNode(scoped ? [scoped] : roots, selectedNodeId);
  return node?.kanban ? node as NoteNode & Required<Pick<NoteNode, 'kanban'>> : null;
}
