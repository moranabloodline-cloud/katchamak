"use client";

import {usePanelZoom} from './CtrlZoom';
import {addFinanceNote} from './Finance';
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Hourglass,
  House,
  Zap,
  ChevronDown,
  ChevronRight,
  Eye,
  Folder,
  FolderOpen,
  Landmark,
  Library,
  MoreVertical,
  Plus,
  BookText,
} from "lucide-react";
import type { NoteNode, SectionKey } from "@/lib/kachamak/types";
import { SECTION_KEYS, TABS } from "@/lib/kachamak/types";
import { noteTreeVersion, useKachamak } from "@/lib/kachamak/store";
import { exportNoteJson } from "@/lib/kachamak/store";
import { findNode, locateNode } from "@/lib/kachamak/utils";
import {TreeIconPicker} from "./TreeIconPicker";
import { iconForNote, noteIconKey } from "@/lib/kachamak/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { familyDeletionImpact } from "@/lib/kachamak/family-tree";
import { WorkspaceNavigation } from "./WorkspaceNavigation";
import { TemplatePicker } from "./TemplatePicker";
import {workspaceTabNameTaken} from '@/lib/kachamak/workspace-tabs';
import {containsPlanningBoard, isPlanningBoard} from '@/lib/kachamak/planning-story-boards';
import {canConvertNote} from '@/lib/kachamak/note-kind';
import { toast } from "sonner";
import {ContextMenu,ContextMenuTrigger,ContextMenuContent,ContextMenuItem,ContextMenuCheckboxItem,ContextMenuSeparator} from "@/components/ui/context-menu";

import {branchSources,insideBranches,noteParents,type BranchSource} from '@/lib/kachamak/tree-move';
import {useTreeSelection} from './useTreeSelection';
import {visibleNoteTree,timelineKind} from '@/lib/kachamak/timeline-tree';
import {addTimelineNote} from '@/lib/kachamak/timeline-actions';
import {PlanningCanvasDialog, type CanvasCreation} from './PlanningCanvasDialog';
import {CloneWorkspaceTabDialog} from './CloneWorkspaceTabDialog';
import {homepageRows} from '@/lib/kachamak/homepage';
import {isDemoWorkspace} from '@/lib/kachamak/demo-workspace';

/* fallback only for old notes that never got an icon — the user picks the real one */
const kindIcon = (n: NoteNode, open: boolean) => {
  const style = { color: n.color || undefined };
  if (n.kind === "act") return <Landmark className="h-3.5 w-3.5 text-orange-400/80" style={style} />;
  if (n.kind === "chapter" || n.kind === "folder")
    return open ? (
      <FolderOpen className="h-3.5 w-3.5 text-muted-foreground" style={style} />
    ) : (
      <Folder className="h-3.5 w-3.5 text-muted-foreground" style={style} />
    );
  return <BookText className="h-3.5 w-3.5 text-muted-foreground" style={style} />;
};

/* the note's own icon (user-chosen) tinted with its colour */
const rowIcon = (n: NoteNode, open: boolean) => {
  const Cmp = iconForNote(n);
  if (Cmp) {
    return <Cmp className="h-3.5 w-3.5" style={{ color: n.color || "#a1a1aa" }} />;
  }
  if(timelineKind(n)){const Icon=timelineKind(n)==='period'?Hourglass:Zap;return <Icon className="h-3.5 w-3.5 shrink-0" style={{color:n.color||undefined}}/>;}
  return kindIcon(n, open);
};

const SECTION_LABELS = TABS.filter((t) =>
  SECTION_KEYS.includes(t.key as SectionKey)
);

/* ---------- drag & drop u stablu (kao u Scriveneru) ----------
   gore/levo = „pre“, sredina = „u“ (postaje sub-strana), dole/desno = „posle“;
   prazan prostor na dnu stabla = vrh sekcije (kraj liste). Spuštanje u sopstveno
   podstablo je zabranjeno. Indikatori: zlatna linija iznad/ispod, okvir za „u“. */

type DropMode = "before" | "after" | "onto";

interface TreeDnd {
  onActivate?:()=>void;
  onOpenNote?:()=>void;
  rootId?:string;
  selection:ReturnType<typeof useTreeSelection>;
  drop: { id: string; mode: DropMode } | null;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
  onDragOverRow: (e: React.DragEvent, id: string) => void;
  onDragLeaveRow: (e: React.DragEvent, id: string) => void;
  onDropRow: (e: React.DragEvent, id: string) => void;
}

interface TreeRowProps {
  onTemplate: (parentId: string | null) => void;
  onCanvas: (options: CanvasCreation) => void;
  node: NoteNode;
  section: SectionKey;
  depth: number;
  onExport: (id: string) => void;
  dnd: TreeDnd;
  revealed?: ReadonlySet<string>;
  onDismissReveal?: () => void;
}

type TreeMenuItem = typeof DropdownMenuItem | typeof ContextMenuItem;

function CreateTreeItems({Item, section, parent, onTemplate, onCanvas}: {
  Item: TreeMenuItem;
  section: SectionKey;
  parent: NoteNode | null;
  onTemplate: (id: string | null) => void;
  onCanvas: (options: CanvasCreation) => void;
}) {
  const id = parent?.id ?? null;
  const create = (kind: Parameters<ReturnType<typeof useKachamak.getState>['addNode']>[2], title?: string) =>
    useKachamak.getState().addNode(section, id, kind, title);
  const folder = <Item onSelect={() => create('folder', 'New folder')}>New folder</Item>;

  if (section === 'maps' || section === 'publish') {
    const label = section === 'maps' ? 'New map' : 'New style';
    return <><Item onSelect={() => create('doc', label)}>{label}</Item>{folder}</>;
  }
  if (section === 'finance') {
    return <>
      {folder}
      <Item onSelect={() => addFinanceNote(id, 'income')}>+ Income</Item>
      <Item onSelect={() => addFinanceNote(id, 'expense')}>+ Expense</Item>
    </>;
  }
  if (section === 'family') {
    return <>
      <Item onSelect={() => create('doc', 'New family tree')}>New family tree</Item>
      {folder}
      <Item onSelect={() => onTemplate(id)}>Insert Template</Item>
    </>;
  }
  const title = parent?.title;
  return <>
    {section === 'timeline' && <>
      <Item onSelect={() => addTimelineNote(section, id, 'event')}><Zap className="mr-2 h-4 w-4"/>Add Event</Item>
      <Item onSelect={() => addTimelineNote(section, id, 'period')}><Hourglass className="mr-2 h-4 w-4"/>Add Time Period</Item>
    </>}
    <Item onSelect={() => create('doc')}>{parent ? 'Create note' : 'Create top-level note'}</Item>
    {folder}
    {section === 'planning' && <>
      <Item data-demo-edit-action onSelect={() => onCanvas({parentId:id})}>New canvas</Item>
      <Item data-demo-edit-action onSelect={() => onCanvas({parentId:id,template:'mind-map'})}>New mind map</Item>
      <Item onSelect={() => create('kanban-board')}>{parent?.kanban ? 'New sub-board' : 'New Kanban board'}</Item>
      <Item onSelect={() => create('story-board')}>New Story Board</Item>
    </>}
    {section === 'prompts' && <>
      <Item onSelect={() => create('prompt')}>New prompt</Item>
      <Item onSelect={() => create('scene-beat-prompt')}>New scene beat prompt</Item>
      {title === 'Scene Summarizations' && <Item onSelect={() => create('scene-summary-prompt')}>New scene summary prompt</Item>}
      {title === 'Text Replacements' && <>
        <Item onSelect={() => create('expand-prompt')}>New Expand prompt</Item>
        <Item onSelect={() => create('rephrase-prompt')}>New Rephrase prompt</Item>
        <Item onSelect={() => create('shorten-prompt')}>New Shorten prompt</Item>
      </>}
      {title === 'Workshop Chats' && <>
        <Item onSelect={() => create('developmental-editor-prompt')}>New Developmental Editor prompt</Item>
        <Item onSelect={() => create('general-chat-prompt')}>New General Chat prompt</Item>
        <Item onSelect={() => create('scene-beats-from-summary-prompt')}>New Scene Beats from Summary prompt</Item>
      </>}
      <Item onSelect={() => create('prompt-component')}>New prompt component</Item>
    </>}
    <Item onSelect={() => onTemplate(id)}>Insert Template</Item>
  </>;
}

function canCreateChild(section: SectionKey, node: NoteNode) {
  if (section === 'maps' || section === 'publish') return node.kind === 'folder';
  return section !== 'finance' || !node.transaction;
}

function TreeRow({ node, section, depth, onExport, dnd, revealed, onDismissReveal, onTemplate, onCanvas }: TreeRowProps) {
  const selected = useKachamak((s) => s.selectedNodeId === node.id);
  const projectHome = useKachamak(s => section === 'planning' && s.novels.some(book => book.id === s.activeNovelId && book.projectHomeId === node.id));
  const renaming = useKachamak((s) => s.renamingNodeId === node.id);
  const { select: selectNode, updateNode, deleteNode, moveNodeTo, duplicateNode, sortChildren, setRenamingNode } = useKachamak.getState();
  const select=(id:string|null)=>{
    selectNode(id);
    dnd.onActivate?.();
    if(section==="timeline" || section==="family")useKachamak.getState().setView(section);
    else if(id===node.id && node.promptBlocks)useKachamak.getState().setView('write');
    else if (section === 'planning' && id) {
      const state = useKachamak.getState();
      if (state.view === 'corkboard' || state.view === 'list') {
        const target = findNode(state.novels.find(book => book.id === state.activeNovelId)?.sections.planning ?? [], id);
        if (target && !isPlanningBoard(target)) state.setView('write');
      }
    }
  };

  const [draft, setDraft] = useState(node.title);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [cloneInProject, setCloneInProject] = useState<string | null>(null);

  const [deleteInBook, setDeleteInBook] = useState<string | null>(null);
  const needsBook = menuOpen || contextOpen || moveOpen || deleteInBook !== null;
  const novel = useKachamak((s) => needsBook ? s.novels.find((n) => n.id === s.activeNovelId) : undefined);
  const impact = novel && section === 'family' && deleteInBook === novel.id
    ? familyDeletionImpact(novel, node.id) : null;
  const sharedCount = impact ? impact.related.length - impact.exclusive.size : 0;
  const rowRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLButtonElement>(null);
  const requestDelete = () => {
    if (section === 'family') setDeleteInBook(useKachamak.getState().activeNovelId);
    else deleteNode(section, node.id);
  };
  const selectedIcon = noteIconKey(node);
  const open = !node.collapsed || !!revealed?.has(node.id);
  const setCollapsed = (collapsed: boolean) => {
    if (collapsed && revealed?.has(node.id)) onDismissReveal?.();
    updateNode(section, node.id, { collapsed });
  };
  const hasChildren = node.children.length > 0;
  const dropHere = dnd.drop && dnd.drop.id === node.id ? dnd.drop.mode : null;
  const iconButton = (
    <button ref={iconRef} type="button" aria-label="Change icon" title="Change icon"
      aria-haspopup="dialog" aria-expanded={pickerOpen}
      onClick={e => { e.stopPropagation(); if (!pickerOpen) setPickerOpen(true); }}
      className="shrink-0 rounded p-0.5 transition-colors hover:bg-white/10 max-md:grid max-md:min-h-9 max-md:min-w-8 max-md:place-items-center">
      {rowIcon(node, open)}
    </button>
  );
  const actionsButton = (
    <button type="button" aria-label="Note actions" aria-haspopup="menu" aria-expanded={menuOpen}
      onClick={e => { e.stopPropagation(); if (!menuOpen) setMenuOpen(true); }}
      onKeyDown={e => {
        if (menuOpen || e.key !== "ArrowDown") return;
        e.preventDefault();
        e.stopPropagation();
        setMenuOpen(true);
      }}
      className="p-0.5 rounded transition-colors hover:bg-white/10 text-muted-foreground hover:text-foreground max-md:grid max-md:min-h-9 max-md:min-w-9 max-md:place-items-center">
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  /* sync the draft every time the rename starts (menu or right after create)
     and grab the caret — closing the dropdown menu steals focus for a moment,
     so retry briefly (but only while nothing else holds the focus) */
  const renameRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!renaming) return;
    setDraft(node.title);
    let tries = 0;
    const grab = () => {
      tries += 1;
      const el = renameRef.current;
      if (!el || tries > 12) return;
      if (document.activeElement === el) {
        el.select();
        return;
      }
      if (document.activeElement === document.body) {
        el.focus();
        el.select();
      }
      setTimeout(grab, 50);
    };
    grab();
  }, [renaming, node.title]);

  const commitRename = () => {
    setRenamingNode(null);
    const v = draft.trim();
    if (v && v !== node.title) {
      const state=useKachamak.getState();
      const book=state.novels.find(n=>n.id===state.activeNovelId);
      if(book?.openNoteTabs?.includes(node.id)&&workspaceTabNameTaken(book,v,node.id)){
        toast.error('A tab with this name already exists.');
        return;
      }
      updateNode(section, node.id, { title: v });
    }
  };

  /* ids inside this note's own subtree — they are invalid Move destinations */
  const subtreeIds = new Set<string>();
  const collectIds = (n: NoteNode) => {
    subtreeIds.add(n.id);
    n.children.forEach(collectIds);
  };
  if (moveOpen) collectIds(node);
  const boardBranch = moveOpen && containsPlanningBoard(node);

  const pickDestination = (destSection: SectionKey, destParentId: string | null) => {
    const label =
      destParentId === null
        ? SECTION_LABELS.find((t) => t.key === destSection)?.label ?? destSection
        : novel
          ? (findTitle(novel.sections[destSection], destParentId) ?? "note")
          : "note";
    moveNodeTo(section, node.id, destSection, destParentId);
    setMoveOpen(false);
    toast.success(`Moved “${node.title}” to ${label}.`);
  };

  const renderDest = (n: NoteNode, d: number, sec: SectionKey): React.ReactNode => {
    const invalid = (sec === section && subtreeIds.has(n.id)) || (sec==="finance" && !!n.transaction) || ((sec==="publish"||sec==="maps") && n.kind!=="folder");
    return (
      <div key={n.id}>
        <button
          type="button"
          disabled={invalid}
          onClick={() => pickDestination(sec, n.id)}
          title={sec==="finance" && n.transaction ? "Choose a financial folder." : invalid ? "You can't move a note into itself or its sub-pages." : n.title}
          className={`flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-sm transition-colors ${
            invalid
              ? "cursor-not-allowed text-muted-foreground/40"
              : "cursor-pointer hover:bg-white/10"
          }`}
        >
          <span className="shrink-0" style={{ paddingLeft: `${d * 14}px` }} />
          {rowIcon(n, true)}
          <span className="min-w-0 truncate" style={{color:n.color || undefined}}>{n.title}</span>
        </button>
        {n.children.map((c) => renderDest(c, d + 1, sec))}
      </div>
    );
  };

  const menuItems = (
    Item: TreeMenuItem,
    Checkbox: typeof DropdownMenuCheckboxItem | typeof ContextMenuCheckboxItem,
    Separator: typeof DropdownMenuSeparator | typeof ContextMenuSeparator,
  ) => <>
      {canCreateChild(section, node) && <>
        <CreateTreeItems Item={Item} section={section} parent={node} onTemplate={onTemplate} onCanvas={onCanvas}/>
        <Separator className="bg-white/10" />
      </>}
      <Item onSelect={() => setRenamingNode(node.id)}>
        Rename
      </Item>
      {canConvertNote(section, node) && <Item onSelect={() => useKachamak.getState().convertNote(section, node.id)}>
        {node.kind === 'folder' ? 'Convert to Note' : 'Convert to Folder'}
      </Item>}
      {(node.canvasPage || node.storyBoardPage) && <Item data-demo-edit-action disabled={projectHome || !novel}
        onSelect={() => {if (novel) useKachamak.getState().setProjectHome(novel.id,node.id);}}>
        {projectHome ? 'Current Project Home' : 'Set as Project Home'}
      </Item>}
      {node.canvasPage && novel && <Item data-demo-edit-action onSelect={() => setCloneInProject(novel.id)}>Clone to project</Item>}
      {!node.canvasPage && <Item onSelect={() => {const error=useKachamak.getState().openNoteTab(node.id);if(error)toast.error(error);}}>Open as tab</Item>}
      {node.canvasPage && novel && (() => {
        const location = locateNode(novel.sections.planning,node.id);
        if (!location) return null;
        const parent = location.parentId && findNode(novel.sections.planning,location.parentId);
        const siblings = parent ? parent.children : novel.sections.planning;
        const move = (direction: 'up' | 'down' | 'indent' | 'outdent') =>
          useKachamak.getState().reorderHomePage(novel.id,node.id,direction);
        return <>
          <Item disabled={location.index === 0} onSelect={() => move('up')}>Move up</Item>
          <Item disabled={location.index === siblings.length - 1} onSelect={() => move('down')}>Move down</Item>
          <Item disabled={location.index === 0} onSelect={() => move('indent')}>Indent</Item>
          <Item disabled={!location.parentId} onSelect={() => move('outdent')}>Outdent</Item>
        </>;
      })()}
      <Item onSelect={() => duplicateNode(section, node.id)}>
        Duplicate
      </Item>
      <Item onSelect={() => onExport(node.id)}>
        Export
      </Item>
      <Item onSelect={() => setMoveOpen(true)}>
        Move
      </Item>
      <Item
        disabled={!novel || locateNode(novel.sections[section],node.id)?.parentId == null}
        onSelect={() => {
          moveNodeTo(section,node.id,section,null);
          const state=useKachamak.getState();
          if(state.activeTab.startsWith('note:'))state.setTab(section);
          select(node.id);
          toast.success(`Moved “${node.title}” to the top level.`);
        }}
      >
        Move to top level
      </Item>
      <Item
        onSelect={requestDelete}
        className="text-red-400 focus:text-red-300"
      >
        Delete
      </Item>
      <Separator className="bg-white/10" />
      <Item
        disabled={!hasChildren}
        onSelect={() => sortChildren(section, node.id, "title-asc")}
      >
        Sort sub-pages
      </Item>
      <Separator className="bg-white/10" />
      <Item
        onSelect={() => updateNode(section, node.id, { hidden: !node.hidden })}
      >
        {node.hidden ? "Show" : "Hide"}
      </Item>
      {section === 'codex' && <Checkbox
        checked={node.ignoreAutoLinking === true}
        onCheckedChange={checked => updateNode(section, node.id, { ignoreAutoLinking: checked === true })}
      >
        Ignore in auto-linking
      </Checkbox>}
      <Separator className="bg-white/10" />
      <Item
        disabled={!hasChildren}
        onSelect={() => setCollapsed(true)}
      >
        Collapse
      </Item>
      <Item
        disabled={!hasChildren}
        onSelect={() => setCollapsed(false)}
      >
        Expand
      </Item>
      <Separator className="bg-white/10" />
      <Item
        onSelect={() =>
          /* small delay: the closing dropdown menu dismisses a popover
             opened in the same tick — wait for its cleanup to finish */
          setTimeout(() => setPickerOpen(true), 100)
        }
      >
        Change icon
      </Item>
  </>;

  return (
    <div>
      <ContextMenu onOpenChange={setContextOpen}>
      <ContextMenuTrigger asChild disabled={renaming}>
      <div
        role="treeitem"
        ref={rowRef}
        aria-selected={dnd.selection.marked?.has(node.id)??selected}
        aria-expanded={hasChildren ? open : undefined}
        aria-level={depth + 1}
        data-note-id={node.id}
        data-tree-move-id={node.id!==dnd.rootId?node.id:undefined}
        tabIndex={0}
        onClick={e=>{
          if (renaming || !e.currentTarget.contains(e.target as Node)) return;
          const openNote = !dnd.selection.click(node.id,e);
          if (openNote) select(node.id);
          e.currentTarget.focus();
          if (openNote) dnd.onOpenNote?.();
        }}
        onContextMenu={(e) => {
          e.stopPropagation();
          if (renaming || !e.currentTarget.contains(e.target as Node)) return;
          setMenuOpen(false);
          select(node.id);
          e.currentTarget.focus();
        }}
        onKeyDown={(e) => {
          if(e.target===e.currentTarget&&(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))){
            e.preventDefault();e.stopPropagation();select(node.id);setMenuOpen(true);return;
          }
          // Inputs and popup controls keep their own editing/navigation keys.
          if (e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.nativeEvent.isComposing) return;
          if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
            e.preventDefault();e.stopPropagation();
            const tree=e.currentTarget.closest('[role="tree"]');
            const rows=Array.from(tree?.querySelectorAll<HTMLElement>('[role="treeitem"]')??[]);
            const index=rows.indexOf(e.currentTarget);
            const go=(row:HTMLElement|undefined)=>{if(!row?.dataset.noteId)return;dnd.selection.clear();select(row.dataset.noteId);row.focus();row.scrollIntoView?.({block:'nearest',inline:'nearest'});};
            if(e.key==='ArrowDown')go(rows[index+1]);
            if(e.key==='ArrowUp')go(rows[index-1]);
            if(e.key==='Home')go(rows[0]);
            if(e.key==='End')go(rows.at(-1));
            if(e.key==='ArrowRight'&&hasChildren){if(!open)setCollapsed(false);else if(Number(rows[index+1]?.getAttribute('aria-level'))>depth+1)go(rows[index+1]);}
            if(e.key==='ArrowLeft'){
              if(hasChildren&&open)setCollapsed(true);
              else go(rows.slice(0,index).reverse().find(row=>Number(row.getAttribute('aria-level'))<depth+1));
            }
            return;
          }
          if (e.key === "Enter") {
            select(node.id);
            dnd.onOpenNote?.();
          }
          /* Delete key deletes the selected note (goes to Trash) */
          if (e.key === "Delete" && selected && !renaming && (!dnd.selection.marked || (dnd.selection.marked.size===1 && dnd.selection.marked.has(node.id)))) {
            e.stopPropagation();
            e.preventDefault();
            requestDelete();
          }
        }}
        draggable={typeof window !== 'undefined' && window.location.pathname !== '/demo' && !renaming && node.id!==dnd.rootId}
        onDragStart={(e) => dnd.onDragStart(e, node.id)}
        onDragEnd={dnd.onDragEnd}
        onDragOver={(e) => dnd.onDragOverRow(e, node.id)}
        onDragLeave={(e) => dnd.onDragLeaveRow(e, node.id)}
        onDrop={(e) => dnd.onDropRow(e, node.id)}
        className={`group flex items-center gap-1.5 rounded-md px-2 py-1.5 pl-[var(--note-tree-indent)] cursor-pointer text-sm transition-colors select-none max-md:min-h-11 max-md:gap-0.5 max-md:pl-[min(var(--note-tree-indent),3.5rem)] ${
          node.hidden ? "opacity-50" : ""
        } ${
          selected
            ? "bg-amber-400/10 text-amber-100 border border-amber-400/40"
            : "border border-transparent hover:bg-white/5 text-foreground/90"
        } ${
          dnd.selection.marked?.has(node.id) ? "outline outline-1 -outline-offset-1 outline-teal-400" : ""
        } ${
          dropHere === "onto"
            ? "bg-amber-400/15 ring-1 ring-inset ring-amber-400/70"
            : ""
        } ${
          dropHere === "before" ? "shadow-[inset_0_2px_0_0_#ad7e2e]" : ""
        } ${
          dropHere === "after" ? "shadow-[inset_0_-2px_0_0_#ad7e2e]" : ""
        }`}
        style={{ "--note-tree-indent": `${depth * 14 + 8}px` } as CSSProperties}
      >
        <button
          type="button"
          aria-label={open ? "Collapse" : "Expand"}
          onClick={(e) => {
            e.stopPropagation();
            setCollapsed(open);
          }}
          className={`shrink-0 max-md:grid max-md:min-h-9 max-md:min-w-8 max-md:place-items-center ${hasChildren ? "visible" : "invisible"}`}
        >
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          )}
        </button>
        {pickerOpen ? <TreeIconPicker open onOpenChange={show => {
          setPickerOpen(show);
          if (!show) requestAnimationFrame(() => {
            if (document.activeElement === document.body) iconRef.current?.focus({ preventScroll: true });
          });
        }} icon={selectedIcon} color={node.color}
          onIcon={icon=>updateNode(section,node.id,{icon})} onColor={color=>updateNode(section,node.id,{color})}>
          {iconButton}
        </TreeIconPicker> : iconButton}
        {renaming ? (
          <input
            ref={renameRef}
            data-note-rename
            style={{ color: node.color || undefined }}
            onFocus={(e) => e.currentTarget.select()}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") setRenamingNode(null);
            }}
            className="flex-1 min-w-0 bg-black/40 border border-orange-500/50 rounded px-1 text-sm outline-none max-md:text-base"
          />
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate" style={{ color: node.color || undefined }} title={node.title}>{node.title}</span>
            {projectHome && <House aria-label="Project Home" className="size-3 shrink-0 text-amber-400"/>}
            {section === 'prompts' && node.promptComponent && <span title="Prompt component" className="shrink-0 text-[10px] text-muted-foreground">Component</span>}
          </>
        )}
        {/* three-dot menu at the END of the row — exact structure from the
            documentation; the dots stay visible while a menu/picker is open */}
        <span
          className={`${
            menuOpen || contextOpen || pickerOpen ? "flex" : "hidden group-hover:flex group-focus-within:flex"
          } shrink-0 items-center max-md:flex`}
        >
          {menuOpen ? <DropdownMenu open onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>{actionsButton}</DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={4}
              className="w-52 bg-[#1b1b1b] border-white/10 font-serif"
              /* don't yank focus back to the dots on close — it would dismiss the
                 icon picker that "Change icon" just opened */
              onCloseAutoFocus={(e) => e.preventDefault()}
            >
              {menuItems(DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuSeparator)}
            </DropdownMenuContent>
          </DropdownMenu> : actionsButton}
        </span>
      </div>
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Note actions" className="w-52 font-serif"
        onContextMenu={event => event.stopPropagation()}>
        {contextOpen && menuItems(ContextMenuItem, ContextMenuCheckboxItem, ContextMenuSeparator)}
      </ContextMenuContent>
      </ContextMenu>
      {open && hasChildren && (
        <div role="group">
          {node.children.map((c) => (
            <TreeRow key={c.id} node={c} section={section} depth={depth + 1} onExport={onExport} dnd={dnd} revealed={revealed} onDismissReveal={onDismissReveal} onTemplate={onTemplate} onCanvas={onCanvas} />
          ))}
        </div>
      )}

      {cloneInProject && <CloneWorkspaceTabDialog sourceId={cloneInProject}
        tab={{key:`note:${node.id}`,label:node.title,color:node.color}} onClose={() => setCloneInProject(null)}/>}
      {impact && (
        <AlertDialog open onOpenChange={open => { if (!open) setDeleteInBook(null); }}>
          <AlertDialogContent className="border-white/10 bg-[#1b1b1b]" onCloseAutoFocus={e => {
            if (rowRef.current?.isConnected) { e.preventDefault(); rowRef.current.focus(); }
          }}>
            <AlertDialogHeader>
              <AlertDialogTitle>Move “<span style={{color:node.color || undefined}}>{node.title}</span>” to Trash?</AlertDialogTitle>
              <AlertDialogDescription>
                {hasChildren ? 'This includes all nested family trees. ' : ''}
                {impact.exclusive.size
                  ? `This will remove ${impact.exclusive.size} recorded family relationship${impact.exclusive.size === 1 ? '' : 's'} from the linked Codex notes. Inferred kinship will update too. `
                  : 'No family relationships will be removed from Codex. '}
                {sharedCount > 0 && `${sharedCount} shared relationship${sharedCount === 1 ? ' stays' : 's stay'} in other trees. `}
                The character notes are kept. You can restore the tree and its relationships from Trash.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction className="bg-red-600 text-white hover:bg-red-500" onClick={() => {
                if (useKachamak.getState().activeNovelId === deleteInBook) deleteNode(section, node.id);
              }}>Move to Trash</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Move — pick any section root or any other note as the new parent */}
      {moveOpen && <Dialog open onOpenChange={setMoveOpen}>
        <DialogContent className="border-white/10 bg-[#1b1b1b] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Move “<span style={{color:node.color || undefined}}>{node.title}</span>”</DialogTitle>
          </DialogHeader>
          <p className="-mt-1 text-xs text-muted-foreground">
            Pick a destination — the note goes to the end of the chosen spot.
          </p>
          <div className="max-h-72 overflow-y-auto kachamak-scroll rounded-lg border border-white/10 bg-black/20 p-1.5">
            {SECTION_LABELS.filter(t=>(section==="maps")===(t.key==="maps") && (section==="publish")===(t.key==="publish") && (t.key==='planning'||!boardBranch)).map((t) => {
              const sec = t.key as SectionKey;
              const roots = novel?.sections[sec] ?? [];
              return (
                <div key={t.key}>
                  <button
                    type="button"
                    onClick={() => pickDestination(sec, null)}
                    className="flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm font-semibold transition-colors hover:bg-white/10"
                  >
                    <Library className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    <span>{t.label}</span>
                    <span className="text-[10px] font-normal text-muted-foreground">
                      top level
                    </span>
                  </button>
                  {roots.map((r) => renderDest(r, 1, sec))}
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>}
    </div>
  );
}

/* find a node title by id (for the Move toast) */
function findTitle(roots: NoteNode[], id: string): string | null {
  for (const n of roots) {
    if (n.id === id) return n.title;
    const hit = findTitle(n.children, id);
    if (hit) return hit;
  }
  return null;
}

export const NoteTree = memo(function NoteTree({ section, rootId, reveal, onDismissReveal, onActivate, onOpenNote }: { onActivate?:()=>void; onOpenNote?:()=>void; section: SectionKey; rootId?: string; reveal?: { id: string }; onDismissReveal?: () => void }) {
  const activeNovelId = useKachamak((s) => s.activeNovelId);
  const addNode = useKachamak((s) => s.addNode);
  const selectedNodeId = useKachamak((s) => s.selectedNodeId);
  const updateNode = useKachamak((s) => s.updateNode);
  const setAllNodesCollapsed = useKachamak((s) => s.setAllNodesCollapsed);
  const moveTreeNotes = useKachamak((s) => s.moveTreeNotes);
  const treeScope = useKachamak((s) => s.treeScope);
  const leftZoom = usePanelZoom("left");
  const [templateTarget, setTemplateTarget] = useState<{ bookId: string; parentId: string | null } | null>(null);
  const [canvasTarget, setCanvasTarget] = useState<{bookId: string; options: CanvasCreation} | null>(null);
  const [trashCanvasesIn, setTrashCanvasesIn] = useState<string | null>(null);
  useKachamak(s => {
    const book = s.novels.find(n => n.id === s.activeNovelId);
    if (!book || templateTarget) return book;
    return noteTreeVersion(book);
  });
  const novel = useKachamak.getState().novels.find(n => n.id === activeNovelId);
  const roots = novel?.sections[section] ?? [];
  useEffect(() => { setTemplateTarget(null); }, [activeNovelId, section, rootId]);
  const openTemplates = (parentId: string | null) => {
    if (activeNovelId) setTemplateTarget({ bookId: activeNovelId, parentId });
  };
  const openCanvasDialog = (options: CanvasCreation) => {if (activeNovelId) setCanvasTarget({bookId:activeNovelId, options});};
  const openProjectHome = () => {
    const state = useKachamak.getState();
    if (!activeNovelId || state.activeNovelId !== activeNovelId) return;
    if (state.openProjectHome(activeNovelId)) {
      onOpenNote?.();
      return;
    }
    if (!isDemoWorkspace()) openCanvasDialog({parentId:null,projectHome:true});
  };
  const treeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reveal) return;
    const tree = treeRef.current;
    const row = Array.from(tree?.querySelectorAll<HTMLElement>('[data-note-id]') ?? [])
      .find(el => el.dataset.noteId === reveal.id);
    // Scroll only the tree; do not move keyboard focus or the calendar viewport.
    if (tree && row) {
      const bounds = tree.getBoundingClientRect(), target = row.getBoundingClientRect();
      if (target.top < bounds.top) tree.scrollTop += (target.top - bounds.top) / leftZoom;
      else if (target.bottom > bounds.bottom) tree.scrollTop += (target.bottom - bounds.bottom) / leftZoom;
    }
  }, [reveal, leftZoom, treeScope]);

  const selection=useTreeSelection(treeRef,selectedNodeId);
  const [drag,setDrag]=useState<{sources:BranchSource[]; ids:Set<string>; parents:Map<string,string|null>}|null>(null);
  const [drop,setDrop]=useState<{id:string;mode:DropMode}|null>(null);
  const clearDrag=()=>{setDrag(null);setDrop(null);};
  const modeForEvent=(event:React.DragEvent):DropMode=>{
    const rect=event.currentTarget.getBoundingClientRect();
    const fraction=(event.clientY-rect.top)/Math.max(rect.height,1);
    return fraction<0.3?'before':fraction>0.7?'after':'onto';
  };
  const allowed=(id:string,mode:DropMode)=>drag && !insideBranches(id,drag.ids,drag.parents) &&
    (id!==rootId || mode==='onto') && ((section!=='publish'&&section!=='maps') || mode!=='onto' || findNode(roots,id)?.kind==='folder') && (section!=='finance' || mode!=='onto' || !findNode(roots,id)?.transaction);
  const finish=(event:React.DragEvent,id:string|null,mode:DropMode)=>{
    event.preventDefault();
    event.stopPropagation();
    clearDrag();
    if (!activeNovelId || !drag || event.dataTransfer.getData('application/x-kachamak-note-tree')!==JSON.stringify(drag.sources) ||
        (id && !allowed(id,mode))) return;
    try {
      const parentId=mode==='onto'?id:drag.parents.get(id!)!;
      moveTreeNotes(activeNovelId,section,drag.sources,parentId,id && mode!=='onto'?{id,side:mode}:undefined);
      selection.clear();
    } catch(error) {toast.error(error instanceof Error?error.message:'The notes could not be moved.');}
  };
  const treeDnd:TreeDnd={
    onActivate,
    onOpenNote,
    drop,selection,rootId,
    onDragStart:(event,id)=>{
      const parents=noteParents(roots);
      const ids=selection.dragIds(id);
      const sources=branchSources(ids,parents);
      event.dataTransfer.setData('application/x-kachamak-note-tree',JSON.stringify(sources));
      event.dataTransfer.setData('text/plain',id);
      event.dataTransfer.effectAllowed='move';
      setDrag({sources,ids:new Set(ids),parents});
    },
    onDragEnd:clearDrag,
    onDragOverRow:(event,id)=>{
      if (!drag) return;
      event.preventDefault();
      event.stopPropagation();
      const mode=modeForEvent(event);
      const valid=allowed(id,mode);
      event.dataTransfer.dropEffect=valid?'move':'none';
      setDrop(previous=>valid?(previous?.id===id && previous.mode===mode?previous:{id,mode}):null);
    },
    onDragLeaveRow:(event,id)=>{
      if (!event.currentTarget.contains(event.relatedTarget as Node|null)) setDrop(previous=>previous?.id===id?null:previous);
    },
    onDropRow:(event,id)=>finish(event,id,modeForEvent(event)),
  };
  const handleDropRoot=(event:React.DragEvent)=>finish(event,rootId??null,'onto');
  const scopedRoot = rootId ? findNode(roots, rootId) : null;
  const visibleRoots = visibleNoteTree(scopedRoot ? [scopedRoot] : roots, section, treeScope);
  const exportCurrentNote = (id: string) => {
    const state = useKachamak.getState();
    const book = state.novels.find(n => n.id === activeNovelId);
    if (!book || state.activeNovelId !== activeNovelId) return;
    const currentRoots = book.sections[section];
    const currentRoot = rootId ? findNode(currentRoots, rootId) : null;
    const node = findNode(visibleNoteTree(currentRoot ? [currentRoot] : currentRoots, section, state.treeScope), id);
    if (node) exportNoteJson(book.title, node);
  };

  // A selection can temporarily disclose its path without modifying saved notes.
  const revealed = new Set<string>();
  if (reveal && findNode(visibleRoots, reveal.id)) {
    let parentId = locateNode(visibleRoots, reveal.id)?.parentId;
    while (parentId) {
      revealed.add(parentId);
      parentId = locateNode(visibleRoots, parentId)?.parentId;
    }
  }

  /* every hidden note in this section — "Show" them from the section ••• menu */
  const hiddenNotes: NoteNode[] = [];
  const collectHidden = (nodes: NoteNode[]) =>
    nodes.forEach((n) => {
      if (n.hidden) hiddenNotes.push(n);
      collectHidden(n.children);
    });
  collectHidden(roots);

  const capLabel =
    scopedRoot?.title ?? TABS.find((t) => t.key === section)?.label ?? section.charAt(0).toUpperCase() + section.slice(1);
  const canAdd = !scopedRoot || canCreateChild(section, scopedRoot);

  return (
    <div className="flex h-full flex-col">
      {/* traka 2 (levo) — border-b se nastavlja preko editor toolbar-a i Info/
          Details/Mentions reda: jedna linija od leve do desne ivice ekrana */}
      <WorkspaceNavigation onNavigate={onOpenNote} actions={<>
        {section === 'planning' && <button type="button" aria-label="Project Home" title="Project Home"
          className="mr-2 shrink-0 rounded p-1.5 text-amber-400 hover:bg-muted max-md:mr-0 max-md:grid max-md:size-11 max-md:place-items-center" onClick={openProjectHome}>
          <House className="size-4" aria-hidden="true"/>
        </button>}
        {onOpenNote && canAdd && !isDemoWorkspace() && <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="Add to tree" className="grid size-11 shrink-0 place-items-center rounded text-amber-400 hover:bg-muted">
              <Plus className="size-5" aria-hidden="true"/>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="[&_[role=menuitem]]:min-h-11" onCloseAutoFocus={event=>{
            const rename=treeRef.current?.querySelector<HTMLInputElement>('[data-note-rename]');
            if(rename){event.preventDefault();rename.focus();}
          }}>
            <CreateTreeItems Item={DropdownMenuItem} section={section} parent={scopedRoot} onTemplate={openTemplates} onCanvas={openCanvasDialog}/>
          </DropdownMenuContent>
        </DropdownMenu>}
      </>}/>

      <ContextMenu>
      <ContextMenuTrigger asChild>
      <div
        ref={treeRef}
        className="flex-1 overflow-y-auto kachamak-scroll px-3 pb-2 pt-3"
        style={{ zoom: leftZoom }}
        role="tree"
        aria-multiselectable="true"
        aria-label={capLabel}
        tabIndex={0}
        onDragOver={e=>{if(drag){e.preventDefault();e.dataTransfer.dropEffect="move";}}}
        onDrop={handleDropRoot}
      >
        {visibleRoots.map((r) => (
          <TreeRow key={r.id} node={r} section={section} depth={0} onExport={exportCurrentNote} dnd={treeDnd} revealed={revealed} onDismissReveal={onDismissReveal} onTemplate={openTemplates} onCanvas={openCanvasDialog} />
        ))}
        {visibleRoots.length === 0 && (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            {onOpenNote ? (canAdd && !isDemoWorkspace() ? 'Tap + to add an item.' : 'No items here yet.')
              : section==='maps'?'Right-click to add a map or folder.':section==='publish'?'Right-click to add a style or folder.':section==='planning'?'Right-click to add a note, folder, canvas or board.':'Empty. Right-click here to create your first note.'}
          </p>
        )}
      </div>
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Tree actions" className="w-56 font-serif">
        {canAdd &&
          <CreateTreeItems Item={ContextMenuItem} section={section} parent={scopedRoot} onTemplate={openTemplates} onCanvas={openCanvasDialog}/>}
        <ContextMenuSeparator className="bg-white/10" />
        <ContextMenuItem onSelect={() => rootId?useKachamak.getState().setSubtreeCollapsed(section,rootId,false):setAllNodesCollapsed(section,false)}>Expand all</ContextMenuItem>
        <ContextMenuItem onSelect={() => { onDismissReveal?.(); if (rootId) useKachamak.getState().setSubtreeCollapsed(section,rootId,true); else setAllNodesCollapsed(section,true); }}>Collapse all</ContextMenuItem>
        {section === 'planning' && <>
          <ContextMenuItem onSelect={openProjectHome}>Project Home</ContextMenuItem>
          {!rootId && novel && !isDemoWorkspace() && novel.projectHomeId !== undefined && homepageRows(novel).length > 0 && <ContextMenuItem variant="destructive"
            onSelect={() => setTrashCanvasesIn(novel.id)}>Move all canvases to Trash…</ContextMenuItem>}
        </>}
        {hiddenNotes.length > 0 && <>
          <ContextMenuSeparator className="bg-white/10" />
          {hiddenNotes.map(hn=><ContextMenuItem key={hn.id} onSelect={()=>updateNode(section,hn.id,{hidden:false})}><Eye className="mr-2 h-3.5 w-3.5"/>Show <span style={{color:hn.color || undefined}}>{hn.title}</span></ContextMenuItem>)}
        </>}
      </ContextMenuContent>
      </ContextMenu>
      {drag && <div className="shrink-0 rounded border border-dashed border-teal-400/60 p-2 text-center text-xs" onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='move';}} onDrop={handleDropRoot}>
        Move to {rootId?capLabel:'top level'}
      </div>}
      {novel && canvasTarget?.bookId === novel.id &&
        <PlanningCanvasDialog book={novel} options={canvasTarget.options} close={() => setCanvasTarget(null)}/>}
      {novel && trashCanvasesIn === novel.id && <AlertDialog open onOpenChange={open => {if (!open) setTrashCanvasesIn(null);}}>
        <AlertDialogContent><AlertDialogHeader>
          <AlertDialogTitle>Move all canvases to Trash?</AlertDialogTitle>
          <AlertDialogDescription>Canvases and mind maps will go to Trash. Other Planning items will stay in the tree.</AlertDialogDescription>
        </AlertDialogHeader><AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => useKachamak.getState().deleteAllHomePages(novel.id)}>Move to Trash</AlertDialogAction>
        </AlertDialogFooter></AlertDialogContent>
      </AlertDialog>}
      {novel && templateTarget?.bookId === novel.id && <TemplatePicker templates={novel.sections.templates}
        onClose={() => setTemplateTarget(null)} onChoose={templateId => {
          const state = useKachamak.getState();
          if (state.activeNovelId !== templateTarget.bookId) return;
          const id = addNode(section, templateTarget.parentId, { templateId });
          setTemplateTarget(null);
          if (!id) return;
          if (!['write', 'split', 'continuous'].includes(state.view)) state.setView('write');
        }} />}
    </div>
  );
});
