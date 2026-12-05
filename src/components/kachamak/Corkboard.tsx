"use client";

import { createElement, useRef, useState } from "react";
import { FileText } from "lucide-react";
import type { NoteNode, SectionKey } from "@/lib/kachamak/types";
import { useKachamak } from "@/lib/kachamak/store";
import { findNode, stripHtml } from "@/lib/kachamak/utils";
import { iconForNote } from "@/lib/kachamak/icons";
import { usePhoneWorkspace } from "@/lib/kachamak/use-phone-workspace";

/* ---------- classic Scrivener index card: icon + title + synopsis ---------- */

function IndexCard({
  node,
  draggable,
  openOnTap,
  onDragStartCard,
  onDragOverCard,
  onDropOnCard,
  isDropTarget,
  side,
}: {
  node: NoteNode;
  draggable: boolean;
  openOnTap: boolean;
  onDragStartCard?: (id: string) => void;
  onDragOverCard?: (id: string, zone: DropZone) => void;
  onDropOnCard?: (targetId: string, zone: DropZone) => void;
  isDropTarget: boolean;
  side: DropZone | null;
}) {
  const selectedNodeId = useKachamak((s) => s.selectedNodeId);
  const select = useKachamak((s) => s.select);
  const selected = selectedNodeId === node.id;
  const Icon = iconForNote(node);

  const open = () => {
    select(node.id);
    useKachamak.getState().setView("write");
  };

  /* leve trećine = „pre“, sredina = „u karticu“ (postaje sub-strana),
     desne trećine = „posle“ — kao u Scriveneru */
  const zoneForEvent = (e: React.DragEvent): DropZone => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(rect.width, 1);
    return x < 1 / 3 ? "before" : x > 2 / 3 ? "after" : "onto";
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${node.title} — index card`}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", node.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStartCard?.(node.id);
      }}
      onClick={() => openOnTap ? open() : select(node.id)}
      onDoubleClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter") open();
      }}
      onDragOver={(e) => {
        if (!onDropOnCard) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        onDragOverCard?.(node.id, zoneForEvent(e));
      }}
      onDrop={(e) => {
        if (!onDropOnCard) return;
        e.preventDefault();
        e.stopPropagation();
        onDropOnCard(node.id, zoneForEvent(e));
      }}
      className={`relative flex h-60 w-60 max-w-full shrink-0 cursor-pointer flex-col rounded-[3px] border border-t-2 bg-card text-card-foreground text-left transition-shadow max-md:w-full ${
        selected
          ? "border-[#ad7e2e] shadow-[0_0_0_2px_rgba(173,126,46,0.45),0_4px_10px_rgba(0,0,0,0.45)]"
          : "border-border shadow-[0_3px_8px_rgba(0,0,0,0.4)] hover:shadow-[0_5px_12px_rgba(0,0,0,0.5)]"
      } ${isDropTarget && side === "before" ? "shadow-[-4px_0_0_0_#ad7e2e]" : ""} ${
        isDropTarget && side === "after" ? "shadow-[4px_0_0_0_#ad7e2e]" : ""
      } ${isDropTarget && side === "onto" ? "shadow-[0_0_0_3px_#ad7e2e]" : ""} ${
        node.hidden ? "opacity-50" : ""
      }`}
      style={{ borderTopColor: node.color || undefined }}
    >
      {/* title line — icon + title, thin rule under it, like the original card */}
      <div className="grid grid-cols-[0.875rem_minmax(0,1fr)_0.875rem] items-center gap-1.5 border-b border-border px-3 py-2">
        {Icon ? (
          createElement(Icon, { className: "h-3.5 w-3.5 shrink-0", style: { color: node.color || "var(--muted-foreground)" } })
        ) : (
          <FileText className="h-3.5 w-3.5 shrink-0" style={{color:node.color||"var(--muted-foreground)"}} />
        )}
        <span title={node.title} className="line-clamp-2 text-center text-[13px] [overflow-wrap:anywhere] font-semibold leading-tight" style={{color:node.color || undefined}}>{node.title}</span>
      </div>
      <p className="flex-1 overflow-hidden px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
        {stripHtml(node.synopsis) || (
          <span className="italic text-muted-foreground/70">
            No synopsis yet — write it in the Info panel.
          </span>
        )}
      </p>
    </div>
  );
}

/* ---------- the Grid: classic index cards, one hierarchy level at a time ----------
   (Nikola's name for this mode is "Grid" — the label everywhere user-visible) */

type DropZone = "before" | "onto" | "after";

export function Corkboard({ section, rootId }: { section: SectionKey; rootId?: string }) {
  const phone = usePhoneWorkspace();
  const novels = useKachamak((s) => s.novels);
  const activeNovelId = useKachamak((s) => s.activeNovelId);
  const selectedNodeId = useKachamak((s) => s.selectedNodeId);
  const addNode = useKachamak((s) => s.addNode);
  const moveNodeTo = useKachamak((s) => s.moveNodeTo);
  const novel = novels.find((n) => n.id === activeNovelId);
  const allRoots = novel?.sections[section] ?? [];
  const scoped = rootId ? findNode(allRoots,rootId) : null;
  const roots = scoped ? [scoped] : allRoots;

  /* which level is open: children of the selected container; a leaf note
     shows itself; nothing selected shows the section roots (top level) */
  const selected = (selectedNodeId ? findNode(roots, selectedNodeId) : null) ?? scoped;
  const isContainer = !!selected && selected.children.length > 0;
  const cards = selected ? (isContainer ? selected.children : [selected]) : roots;
  const reorderParentId = isContainer ? selected.id : null;
  const canReorder = isContainer || !selected;
  const levelChildren = isContainer && selected ? selected.children : !selected ? roots : [];
  const newNoteParentId = selected ? selected.id : null;

  /* the id travels in a ref (HTML5 dataTransfer can't be read during dragover) */
  const dragSrcId = useRef<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; side: DropZone } | null>(null);

  const onCardDrop = (targetId: string, zone: DropZone) => {
    const srcId = dragSrcId.current;
    dragSrcId.current = null;
    setDrop(null);
    if (!srcId || srcId === targetId) return;
    if (zone === "onto") {
      /* pad NA sredinu kartice — nota postaje sub-strana te kartice
         (hijerarhija se menja, kao u Scriveneru) */
      const srcNode = findNode(roots, srcId);
      if (!srcNode || findNode([srcNode], targetId)) return;
      moveNodeTo(section, srcId, section, targetId);
      return;
    }
    if (!canReorder) return;
    const list = levelChildren;
    const srcIdx = list.findIndex((n) => n.id === srcId);
    const tgtIdx = list.findIndex((n) => n.id === targetId);
    if (srcIdx < 0 || tgtIdx < 0) return;
    let insertIdx = zone === "after" ? tgtIdx + 1 : tgtIdx;
    if (srcIdx < tgtIdx) insertIdx -= 1;
    if (insertIdx === srcIdx) return;
    moveNodeTo(section, srcId, section, reorderParentId, insertIdx);
  };

  return (
    <div
      className="min-h-full bg-background text-foreground"
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => {
        /* drop on the bare cork (gaps, "+" button) → move to the end of the level */
        const srcId = dragSrcId.current;
        dragSrcId.current = null;
        setDrop(null);
        if (!srcId || !canReorder) return;
        const list = levelChildren;
        const srcIdx = list.findIndex((n) => n.id === srcId);
        if (srcIdx < 0 || srcIdx === list.length - 1) return;
        moveNodeTo(section, srcId, section, reorderParentId, list.length - 1);
      }}
    >
      <div className="flex flex-wrap items-start gap-4 p-3 md:p-6">
        {cards.map((c) => (
          <IndexCard
            key={c.id}
            node={c}
            draggable={canReorder}
            openOnTap={phone}
            onDragStartCard={(id) => (dragSrcId.current = id)}
            onDragOverCard={(id, zone) => setDrop({ id, side: zone })}
            onDropOnCard={onCardDrop}
            isDropTarget={drop?.id === c.id}
            side={drop?.id === c.id ? drop.side : null}
          />
        ))}

        <button
          type="button"
          onClick={() => addNode(section, newNoteParentId, "doc")}
          className="flex h-60 w-60 max-w-full shrink-0 flex-col items-center justify-center gap-2 rounded-[3px] border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-amber-500/50 hover:text-foreground cursor-pointer max-md:h-20 max-md:w-full"
        >
          <span className="text-lg leading-none">+</span>
          <span className="text-xs">New note</span>
        </button>

        {cards.length === 0 && (
          <p className="w-full text-sm text-muted-foreground">
            Empty container — use “+” to add the first sub-note.
          </p>
        )}
      </div>
    </div>
  );
}
