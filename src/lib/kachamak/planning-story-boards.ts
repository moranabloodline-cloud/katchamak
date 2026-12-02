import { v5 as namedUuid } from 'uuid';
import { HOME_ROOT, homepageEntry, validHomepage, type HomePageEntry, type Homepage } from './homepage';
import { selectedPlanningNote } from './planning-kanban';
import { newStoryBoard, type StoryBoard } from './story-board';
import type { NoteNode, Novel } from './types';
import { cloudNoteLevels, findNode, forEachNode } from './utils';

export type PlanningStoryBoardPage = Omit<Homepage, 'title' | 'icon' | 'color' | 'synopsis' | 'notes'> & {
  storyBoard: StoryBoard;
  legacyPageId?: string;
};

export function newPlanningStoryBoard(book: Novel): PlanningStoryBoardPage {
  return { mode: 'canvas', locked: false, blocks: [], storyBoard: newStoryBoard(book) };
}

export function validPlanningStoryBoard(value: unknown): boolean {
  if (!validHomepage(value) || !value) return false;
  const page = value as PlanningStoryBoardPage;
  return !!page.storyBoard && (page.legacyPageId === undefined ||
    (typeof page.legacyPageId === 'string' && page.legacyPageId.length > 0));
}

type BoardNote = NoteNode & { storyBoardPage: PlanningStoryBoardPage };
const isStoryBoard = (node: NoteNode | null | undefined): node is BoardNote => !!node?.storyBoardPage;

export function selectedPlanningStoryBoard(state: Parameters<typeof selectedPlanningNote>[0]): BoardNote | null {
  const node = selectedPlanningNote(state);
  return isStoryBoard(node) ? node : null;
}

export function findPlanningStoryBoard(book: Novel | undefined, pageId: string): BoardNote | undefined {
  const roots = book?.sections?.planning ?? [];
  let alias: BoardNote | undefined;
  forEachNode(roots, node => {
    if (isStoryBoard(node) && node.storyBoardPage.legacyPageId === pageId) alias ??= node;
  });
  if (alias) return alias;
  const board = findNode(roots, pageId);
  return isStoryBoard(board) ? board : undefined;
}

export function isPlanningBoard(node: NoteNode | null | undefined): boolean {
  return !!(node?.kanban || node?.storyBoardPage || node?.canvasPage);
}

export function containsPlanningBoard(node: NoteNode): boolean {
  return isPlanningBoard(node) || node.children.some(containsPlanningBoard);
}

const migrationSources = new WeakMap<NonNullable<Novel['homePages']>, Novel>();

export function storyBoardMigrationSource(book: Novel): Novel | undefined {
  return book.homePages && migrationSources.get(book.homePages);
}

/** Transfer old Canvas boards to Planning in a single project change. */
export function migratePlanningStoryBoards(book: Novel): Novel {
  const home = book.homepage?.storyBoard && homepageEntry(book, HOME_ROOT);
  const pages = home ? [home, ...(book.homePages ?? [])] : book.homePages ?? [];
  const oldBoards = pages.filter(page => page.storyBoard);
  if (!oldBoards.length) return book;

  const used = new Set<string>();
  for (const roots of Object.values(book.sections ?? {})) if (Array.isArray(roots)) forEachNode(roots, node => used.add(node.id));
  for (const item of book.trash ?? []) forEachNode([item.node], node => used.add(node.id));
  const originalIds = new Set(pages.map(page => page.id));
  function reservedId(key: string, original?: string) {
    if (original && !used.has(original)) {
      used.add(original);
      return original;
    }
    let attempt = 0;
    let id: string;
    do {
      id = namedUuid(JSON.stringify(['draftopus:planning-story-boards', book.id, key, attempt++]), namedUuid.URL);
    } while (used.has(id) || originalIds.has(id));
    used.add(id);
    return id;
  }
  const date = book.updatedAt ?? book.createdAt ?? 0;
  const folder: NoteNode = {
    id: reservedId('folder'), title: 'Story Boards', kind: 'folder', icon: 'folder',
    content: '', synopsis: '', notes: '', status: '', label: '', children: [], createdAt: date, updatedAt: date,
  };
  const byId = new Map(pages.map(page => [page.id, page]));
  const moved = new Map(oldBoards.map(page => {
    const { id, parentId, title, icon, color, synopsis, notes, storyBoard, ...layout } = page;
    const usableNoteId = id !== HOME_ROOT && /^[\w-]{1,128}$/.test(id) ? id : undefined;
    const noteId = reservedId('page:' + id, usableNoteId);
    const node: BoardNote = {
      id: noteId, title, kind: 'doc', icon: icon || 'story-board', color,
      content: '', synopsis: synopsis ?? '', notes: notes ?? '', status: '', label: '',
      storyBoardPage: { ...layout, storyBoard: storyBoard!, ...(noteId !== id ? { legacyPageId: id } : {}) },
      children: [], createdAt: date, updatedAt: date,
    };
    return [id, { node, parentId }] as const;
  }));
  const closest = (start: string | null, includeMoved: boolean) => {
    const seen = new Set<string>();
    let id = start;
    while (id !== null && !seen.has(id)) {
      if (moved.has(id) === includeMoved) return id;
      seen.add(id);
      id = byId.get(id)?.parentId ?? null;
    }
    return null;
  };
  const parents = new Map([...moved].map(([id, { parentId }]) => [id, closest(parentId, true)]));
  const maxAncestors = cloudNoteLevels('planning') - 2;
  for (const [id, { node }] of moved) {
    let parent = parents.get(id) ?? null;
    const seen = new Set([id]);
    let ancestor = parent;
    while (ancestor !== null && !seen.has(ancestor) && seen.size <= maxAncestors) {
      seen.add(ancestor);
      ancestor = parents.get(ancestor) ?? null;
    }
    if (ancestor !== null) parent = null;
    (parent ? moved.get(parent)!.node.children : folder.children).push(node);
  }
  const remaining = (book.homePages ?? []).filter(page => !moved.has(page.id)).map((page): HomePageEntry =>
    moved.has(page.parentId ?? '') ? { ...page, parentId: closest(page.parentId, false) } : page);
  migrationSources.set(remaining, book);
  return {
    ...book,
    ...(home ? { homepage: undefined, homepageRemoved: true as const } : {}),
    homePages: remaining,
    sections: { ...book.sections, planning: [...(book.sections?.planning ?? []), folder] },
  };
}
