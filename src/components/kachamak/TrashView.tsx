"use client";
import {useWorkspaceScrollTarget} from './WorkspaceScrollTop';

import {usePanelZoom} from './CtrlZoom';
import { WorkspaceNavigation } from "./WorkspaceNavigation";

import { useState } from "react";
import { toast } from "sonner";
import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem, ContextMenuSeparator } from "@/components/ui/context-menu";
import { AlertTriangle, RotateCcw, Trash2, FileText } from "lucide-react";
import { useKachamak } from "@/lib/kachamak/store";
import type { Novel, SectionKey } from "@/lib/kachamak/types";
import { formatDate } from "@/lib/kachamak/utils";
import { iconForNote } from "@/lib/kachamak/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const SECTION_NAMES: Record<SectionKey, string> = {
  binder: "Binder",
  codex: "Codex",
  planning: "Planning",
  research: "Research",
  templates: "Templates",
  prompts: "Prompts",
  timeline: "Timeline",
  family: "Relationships",
  finance: "Finance",
  publish: "Publish",
  kanban: "Planning",
  maps: "Maps",
};

export function TrashSections({novel, filterSection}: {novel: Novel; filterSection: (section: SectionKey | null) => void}) {
  const leftZoom=usePanelZoom("left");
  return (
    <div className="flex h-full flex-col">
      <WorkspaceNavigation />
      <ContextMenu>
      <ContextMenuTrigger asChild>
      <div tabIndex={0} aria-label="Trash sections" style={{zoom:leftZoom}} className="min-h-0 flex-1 overflow-y-auto">
        <div className="space-y-1 px-3 pb-3 pt-3">
          {(Object.keys(SECTION_NAMES) as SectionKey[]).filter(key=>key!=='kanban').map((k) => {
            const count = novel.trash.filter((t) => t.section === k).length;
            return (
              <ContextMenu key={k}>
              <ContextMenuTrigger asChild>
              <div tabIndex={0} onContextMenu={event => event.stopPropagation()}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground/80"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="flex-1">{SECTION_NAMES[k]}</span>
                <span className="text-[10px] text-muted-foreground">{count || ""}</span>
              </div>
              </ContextMenuTrigger>
              <ContextMenuContent aria-label="Trash section actions" onContextMenu={event => event.stopPropagation()}>
                <ContextMenuItem onSelect={() => filterSection(k)}>Show deleted items from {SECTION_NAMES[k]}</ContextMenuItem>
                <ContextMenuSeparator/>
                <ContextMenuItem onSelect={() => filterSection(null)}>Show all deleted items</ContextMenuItem>
              </ContextMenuContent>
              </ContextMenu>
            );
          })}
        </div>
      </div>
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Trash actions">
        <ContextMenuItem onSelect={() => filterSection(null)}>Show all deleted items</ContextMenuItem>
      </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}

export function TrashInfo() {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">About restoring</h4>
      <p className="mt-2 text-xs text-muted-foreground">
        Restoring a note keeps its text, formatting, synopsis, status and metadata. If
        its original parent folder was also deleted, the note returns to the top of its
        section.
      </p>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Deleted items never expire — they stay here until you remove them.
      </p>
    </div>
  );
}

export function TrashView({section, clearSection}: {section?: SectionKey; clearSection: () => void}) {
  const workspaceScroll=useWorkspaceScrollTarget();
  const novels = useKachamak((s) => s.novels);
  const activeNovelId = useKachamak((s) => s.activeNovelId);
  const restoreFromTrash = useKachamak((s) => s.restoreFromTrash);
  const deleteForever = useKachamak((s) => s.deleteForever);
  const emptyTrash = useKachamak((s) => s.emptyTrash);
  const novel = novels.find((n) => n.id === activeNovelId);
  const [filter, setFilter] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ projectId: string; id: string; title: string } | null>(null);
  const [pendingEmpty, setPendingEmpty] = useState<{ projectId: string; ids: Set<string> } | null>(null);

  if (!novel) return null;

  const items = novel.trash.filter((t) =>
    (!section || t.section === section) && t.node.title.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div ref={workspaceScroll} style={{zoom:"var(--workspace-canvas-zoom, 1)"}} className="min-h-0 flex-1 overflow-y-auto kachamak-scroll">
        <div className="mx-auto max-w-2xl p-8">
          <h2 className="text-2xl font-bold">Trash</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Deleted notes and their sub-pages appear here. Restore them whenever you need
            them.
          </p>

          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by name…"
            aria-label="Filter trash by name"
            className="mt-4 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none transition-colors focus:border-amber-500/50"
          />

          {section && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>Showing deleted items from {SECTION_NAMES[section]}</span>
            <button type="button" className="underline hover:text-foreground" onClick={clearSection}>Show all</button>
          </div>}

          <div className="mt-4 space-y-2">
            {items.map((t) => {
              const Icon = iconForNote(t.node) ?? FileText;
              return <div
                key={t.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
              >
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" style={{color:t.node.color || undefined}} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" style={{color:t.node.color || undefined}}>{t.node.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {SECTION_NAMES[t.section]} · deleted {formatDate(t.deletedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const error = restoreFromTrash(t.id);
                    if (error) toast.error(error);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-green-500/40 px-2.5 py-1.5 text-xs text-green-300 transition-colors hover:bg-green-500/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restore
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete({ projectId: novel.id, id: t.id, title: t.node.title })}
                  aria-label={`Delete ${t.node.title} forever`}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>;
            })}
          </div>

          {novel.trash.length === 0 && (
            <div className="mt-8 rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-muted-foreground">
              Trash is empty — {novel.trash.length} items.
            </div>
          )}
          {novel.trash.length > 0 && items.length === 0 && (
            <div className="mt-8 rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-muted-foreground">
              No items match “{filter}”.
            </div>
          )}

          {/* danger zone */}
          <div className="mt-10 rounded-xl border border-red-500/30 bg-red-500/[0.04] p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-red-400">
              <AlertTriangle className="h-4 w-4" /> Danger Zone
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Emptying the trash permanently removes {novel.trash.length} item
              {novel.trash.length === 1 ? "" : "s"} and their entire history. This cannot
              be undone.
            </p>
            <AlertDialog open={!!pendingEmpty} onOpenChange={open => setPendingEmpty(open
              ? {projectId:novel.id, ids:new Set(novel.trash.map(item => item.id))}
              : null)}>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  disabled={novel.trash.length === 0}
                  className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Delete {novel.trash.length} item{novel.trash.length === 1 ? "" : "s"} forever
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-[#1b1b1b] border-white/10">
                <AlertDialogHeader>
                  <AlertDialogTitle>Empty the Trash?</AlertDialogTitle>
                  <AlertDialogDescription>
                    All {pendingEmpty?.ids.size} deleted items will be permanently destroyed.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="bg-white/10">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-500"
                    onClick={() => {
                      if (pendingEmpty && !emptyTrash(pendingEmpty.projectId, pendingEmpty.ids))
                        toast.error('The Trash changed. Review its contents and try again.');
                    }}
                  >
                    Empty Trash
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <AlertDialogContent className="bg-[#1b1b1b] border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{pendingDelete?.title}” forever?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the note and all its sub-pages. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-500" onClick={() => { if (pendingDelete) deleteForever(pendingDelete.id, pendingDelete.projectId); setPendingDelete(null); }}>Delete forever</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
