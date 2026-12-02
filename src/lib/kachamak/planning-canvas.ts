import {v5 as namedUuid} from 'uuid';
import {
  EMPTY_HOMEPAGE, HOME_ROOT, legacyHomePageEntry, type HomePageEntry, type Homepage, type PlanningCanvasPage,
} from './homepage';
import {canvasMindMap} from './canvas-mind-map';
import {findPlanningStoryBoard} from './planning-story-boards';
import type {NoteNode, Novel, TabKey, TrashItem, ViewMode} from './types';
import {canPlaceNote, cloudNoteLevels, findNode, forEachNode, uid} from './utils';

type CanvasNote = NoteNode & {canvasPage: PlanningCanvasPage};
type Cursor = {activePane: 'a' | 'b'};

export function canvasNote(page: HomePageEntry, at: number, legacyPageId?: string): CanvasNote {
  const {id, parentId: _parentId, ...layout} = page;
  const {title, synopsis, notes, icon, color, ...canvasPage} = layout;
  return {
    id, title, kind: 'doc', content: '', synopsis: synopsis ?? '', notes: notes ?? '',
    icon: icon || (canvasMindMap(page.blocks) ? 'mind-map' : 'canvas-page'), ...(color === undefined ? {} : {color}),
    status: '', label: '', children: [], createdAt: at, updatedAt: at,
    canvasPage: {...canvasPage, ...(legacyPageId ? {legacyPageId} : {})},
  };
}

// Clone only the path that changed so editor views and undo keep their snapshots.
export function replacePlanningNote(roots: NoteNode[], node: NoteNode, next: NoteNode): NoteNode[] {
  for (const [index, current] of roots.entries()) {
    const children = current.id === node.id ? current.children : replacePlanningNote(current.children, node, next);
    if (current.id !== node.id && children === current.children) continue;
    const copy = roots.slice();
    copy[index] = current.id === node.id ? next : {...current, children};
    return copy;
  }
  return roots;
}

export function updateCanvasNote(book: Novel, node: CanvasNote, page: Homepage, child?: NoteNode): Novel {
  const {title, synopsis, notes, icon, color, id:_id, parentId:_parentId, legacyPageId:_legacy, ...canvasPage} =
    page as Homepage & Partial<HomePageEntry>;
  const next: CanvasNote = {
    ...node, ...(title === undefined ? {} : {title}),
    ...(synopsis === undefined ? {} : {synopsis}), ...(notes === undefined ? {} : {notes}),
    icon, color, canvasPage: {...canvasPage,
      ...(node.canvasPage.legacyPageId ? {legacyPageId:node.canvasPage.legacyPageId} : {})},
    ...(child ? {collapsed: false, children: [...node.children, child]} : {}),
    updatedAt: Date.now(),
  };
  return {...book, sections: {...book.sections, planning: replacePlanningNote(book.sections.planning, node, next)}};
}

export function insertPlanningCanvases(book: Novel, pages: HomePageEntry[]): Novel | undefined {
  const first = pages[0];
  if (!first) return;
  const roots = book.sections.planning;
  const parent = first.parentId && findNode(roots, first.parentId);
  if (first.parentId && !parent) return;
  const at = Date.now();
  const nodes = new Map(pages.map(page => [page.id, canvasNote(page, at)]));
  for (const page of pages.slice(1)) {
    const owner = page.parentId && nodes.get(page.parentId);
    if (!owner) return;
    owner.children.push(nodes.get(page.id)!);
  }
  const branch = nodes.get(first.id)!;
  if (!canPlaceNote(roots, first.parentId, branch, 'planning')) return;
  const planning = parent
    ? replacePlanningNote(roots, parent, {...parent, collapsed: false, children: [...parent.children, branch]})
    : [...roots, branch];
  return {...book, projectHomeId: book.projectHomeId ?? null, sections: {...book.sections, planning}};
}

export function canvasLocation(state: Cursor, node: NoteNode, activeTab: TabKey = 'planning') {
  return {
    activeTab, view: (node.canvasPage ? 'homepage' : 'write') as ViewMode,
    activeHomePageId: node.canvasPage ? node.id : HOME_ROOT, selectedNodeId: node.id,
    ...(state.activePane === 'a' ? {paneAId: node.id} : {paneBId: node.id}),
  };
}

export function projectHomeNote(book: Novel | undefined) {
  const node = book?.projectHomeId && findNode(book.sections.planning, book.projectHomeId);
  return node && (node.canvasPage || node.storyBoardPage) ? node : undefined;
}

const migrationSources = new WeakMap<NoteNode[], Novel>();
export function canvasMigrationSource(book: Novel) {
  return migrationSources.get(book.sections.planning);
}

/** Allocate stable IDs across devices replaying the same backup or cloud revision. */
export function migratePlanningCanvases(book: Novel): Novel {
  const nested = book.homePages ?? [];
  const legacyRoot = !book.homepageRemoved && (book.homepage || nested.length > 0)
    ? legacyHomePageEntry(book, HOME_ROOT) : undefined;
  const pages = [...(legacyRoot ? [legacyRoot] : []), ...nested];
  const rootBoard = !legacyRoot && book.projectHomeId === undefined ? findPlanningStoryBoard(book, HOME_ROOT) : undefined;
  const hadLegacyData = pages.length || book.homepageRemoved || rootBoard;
  if (!hadLegacyData) return book;

  const occupied = new Set<string>();
  for (const roots of Object.values(book.sections ?? {})) if (Array.isArray(roots)) forEachNode(roots, node => occupied.add(node.id));
  for (const item of book.trash ?? []) forEachNode([item.node], node => occupied.add(node.id));
  const pageIds = new Set(pages.map(page => page.id));
  function reserve(key: string, id?: string) {
    if (id !== undefined && id !== HOME_ROOT && /^[\w-]{1,128}$/.test(id) && !occupied.has(id)) {
      occupied.add(id);
      return id;
    }
    let index = 0;
    let fallback: string;
    do fallback = namedUuid(JSON.stringify(['draftopus:planning-canvases', book.id, key, index++]), namedUuid.URL);
    while (occupied.has(fallback) || pageIds.has(fallback));
    occupied.add(fallback);
    return fallback;
  }
  const at = book.createdAt ?? 0;
  const folder: NoteNode = {
    id: reserve('folder'), title: 'Canvases', kind: 'folder', icon: 'folder',
    content: '', synopsis: '', notes: '', label: '', status: '', createdAt: at, updatedAt: at, children: [],
  };
  const nodes = new Map(pages.map(page => {
    const id = reserve(page.id, page.id);
    return [page.id, canvasNote({...page, id}, at, id === page.id ? undefined : page.id)] as const;
  }));
  const parents = new Map(pages.map(page => [page.id, page.parentId]));
  const maxAncestors = cloudNoteLevels('planning') - 2;
  for (const page of pages) {
    let parentId = page.parentId;
    let ancestor = parentId;
    const seen = new Set([page.id]);
    while (ancestor && !seen.has(ancestor) && seen.size <= maxAncestors) {
      seen.add(ancestor);
      ancestor = parents.get(ancestor) ?? null;
    }
    if (ancestor) parentId = null;
    (parentId ? nodes.get(parentId)?.children ?? folder.children : folder.children).push(nodes.get(page.id)!);
  }
  const planning = folder.children.length ? [...(book.sections?.planning ?? []), folder] : book.sections?.planning ?? [];
  const next = {...book, sections: {...book.sections, planning},
    projectHomeId: book.projectHomeId !== undefined ? book.projectHomeId : nodes.get(HOME_ROOT)?.id ?? rootBoard?.id ?? null};
  delete next.homepage;
  delete next.homepageRemoved;
  delete next.homePages;
  if (pages.length || book.homepageRemoved) migrationSources.set(planning, book);
  return next;
}

/** Bulk removal targets canvas entries only. Other notes stay in the same folder where possible. */
export function trashPlanningCanvases(book: Novel) {
  const entries: TrashItem[] = [];
  const now = Date.now();
  function keep(nodes: NoteNode[], parentId: string | null): NoteNode[] {
    return nodes.flatMap((node, originalIndex) => {
      if (node.canvasPage) {
        entries.push({id: uid(), section:'planning', parentId, originalIndex, deletedAt: now, node: {...node, children: []}});
        return keep(node.children, node.id);
      }
      return [{...node, children:keep(node.children, node.id)}];
    });
  }
  const planning = keep(book.sections.planning, null);
  if (!entries.length) return book;
  return {...book, sections:{...book.sections, planning}, trash:[...entries, ...book.trash],
    projectHomeId: entries.some(item => item.node.id === book.projectHomeId) ? null : book.projectHomeId};
}
