"use client";

import { createContext, createElement, useContext, useEffect, useRef, useState, type CSSProperties, type DragEvent, type HTMLAttributes, type ReactNode } from "react";
import { Archive, ArrowUpDown, BookOpen, ChevronDown, ChevronRight, Download, FolderOpen, Layers, LayoutGrid, List, MoreVertical, Plus, Search } from "lucide-react";
import {exportWebProjectBackup, loadWebProject, saveWebLibrary} from "@/lib/kachamak/cloud-library";
import {useKachamak} from "@/lib/kachamak/store";
import { PROJECT_BACKUP_ATTACHMENT_NOTICE } from "@/lib/kachamak/project-settings";
import type { LibraryProjectCard } from "@/lib/kachamak/library-projects";
import { canMoveCollection, useCollections, type Collection } from "@/lib/kachamak/collections-store";
import { useLibraryPreferences } from "@/lib/kachamak/library-preferences";
import {compareLibraryProjects,groupLibraryProjects} from '@/lib/kachamak/library-order';
import { bindDashboardZoom } from "@/lib/kachamak/dashboard-zoom";
import { iconByName } from "@/lib/kachamak/icons";
import type { LibraryAppearance } from "@/lib/kachamak/library-appearance";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AccountMenu } from "./AccountMenu";
import { CollectionIcon } from './CollectionIcon';
import { HelpCenter } from "./HelpCenter";
import { LibrarySaveStatus } from "./WebLibraryStorage";
import { TreeIconPicker } from "./TreeIconPicker";
import { toast } from "sonner";

// Each surface owns one menu, shared by right-click and its ellipsis button.
const ItemMenuContext = createContext<{open:boolean;setOpen:(open:boolean)=>void}|null>(null);
function LibraryItem({as:Tag='div',children,...props}:HTMLAttributes<HTMLElement>&{as?:'div'|'article'}) {
  const [open,setOpen]=useState(false);
  const openMenu=(event:React.SyntheticEvent)=>{event.preventDefault();event.stopPropagation();setOpen(true);};
  return <ItemMenuContext.Provider value={{open,setOpen}}><Tag {...props} onContextMenu={openMenu} onKeyDown={event=>{if(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10')openMenu(event);}}>{children}</Tag></ItemMenuContext.Provider>;
}
function LibraryItemMenu({children}:{children:ReactNode}) {
  const menu=useContext(ItemMenuContext)!;
  return <DropdownMenu open={menu.open} onOpenChange={menu.setOpen}>{children}</DropdownMenu>;
}
const itemActions='pointer-fine:opacity-0 group-hover/library-item:opacity-100 group-focus-within/library-item:opacity-100 data-[state=open]:opacity-100 focus-visible:opacity-100';

type DragItem = { kind: "collection" | "project"; id: string; sourceId: string | null };
const DRAG_TYPE = "application/x-katchamak-library";
const control = "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-white/15 px-3 text-sm text-[#d4d1c9] transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-400";
const createControl = `${control} border-[#b78b43]/70 bg-[#211a10] font-medium text-[#f5d99d] hover:bg-[#342615]`;

function modified(ts: number) {
  const date = new Date(ts);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function collectionPath(collections: Collection[], id: string | null): Collection[] {
  const result: Collection[] = [];
  const seen = new Set<string>();
  while (id && !seen.has(id)) {
    seen.add(id);
    const c = collections.find((entry) => entry.id === id);
    if (!c) break;
    result.unshift(c);
    id = c.parentId;
  }
  return result;
}

function Cover({ novel, small = false }: { novel: LibraryProjectCard; small?: boolean }) {
  const image = novel.coverImage;
  const Icon = iconByName(novel.icon);
  const coverIconSize = small ? "size-4" : "size-12";
  return <span data-project-cover aria-hidden="true" className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-r-md shadow-[4px_5px_14px_#0007] ${small ? "h-12 w-8 text-xl" : "aspect-[2/3] w-full text-5xl"}`} style={image ? undefined : { background: novel.cover?.bg || "linear-gradient(135deg,#30291f,#171717)" }}>
    {image ? <img src={image} alt="" draggable={false} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-fill" /> : <>
      <span className="absolute inset-y-0 left-0 w-[7%] border-r border-black/30 bg-black/20" />
      <span className="absolute inset-[8%] border border-white/15" />
      <span className="text-[#dbc38d] drop-shadow-lg" style={{ color: novel.color }}>
        {Icon ? createElement(Icon, { className: coverIconSize }) : novel.cover?.icon || <BookOpen className={coverIconSize} />}
      </span>
    </>}
  </span>;
}

function LibraryIconButton({ appearance, label, className, onChange, children }: {
  appearance: LibraryAppearance;
  label: string;
  className: string;
  onChange: (patch: LibraryAppearance) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return <TreeIconPicker open={open} onOpenChange={setOpen} icon={appearance.icon} color={appearance.color}
    onIcon={(icon) => onChange({ icon: icon || undefined })}
    onColor={(color) => onChange({ color: color || undefined })} allowDefault>
    <button type="button" aria-label={label} title={label} style={{ color: appearance.color }}
      className={`inline-flex shrink-0 items-center justify-center rounded hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-amber-400 ${className}`}>
      <span aria-hidden="true" className="contents">{children}</span>
    </button>
  </TreeIconPicker>;
}

interface Props {
  novels: LibraryProjectCard[];
  onOpenProject: (id: string) => void;
  openingId: string | null;
  onCreateCollection: () => void;
  onCreateProject: () => void;
  onImport: () => void;
  onRenameCollection: (collection: Collection) => void;
  onDeleteCollection: (id: string) => void;
  onDeleteProject: (novel: LibraryProjectCard) => void;
  onSendProjectCopy?: (novel: LibraryProjectCard) => void;
  children: ReactNode;
}

export function DashboardLibrary(props: Props) {
  const { novels } = props;
  const { collections, moveCollection, moveProject, setMembership, updateCollectionAppearance } = useCollections();
  const updateNovelAppearance = useKachamak((state) => state.updateNovelAppearance);
  const prefs = useLibraryPreferences();
  const { selectedCollection, expanded, layout, sort, group, coverZoom } = prefs;
  const active = collections.find((c) => c.id === selectedCollection);
  const location = active?.id ?? null;
  const libraryRef = useRef<HTMLDivElement>(null);
  const collectionsToggle = useRef<HTMLButtonElement>(null);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showArchived,setShowArchived]=useState(false);
  const [dragItem, setDragItem] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null | undefined>();

  useEffect(() => {
    if (libraryRef.current) return bindDashboardZoom(libraryRef.current, prefs.changeCoverZoom);
  }, [prefs.changeCoverZoom]);

  const navigate = (id: string | null) => {
    prefs.setLocation(id, collectionPath(collections, id).map((c) => c.id));
    setSearch("");
    if (collectionsOpen) {
      if (collectionsToggle.current?.offsetWidth) collectionsToggle.current.focus({preventScroll:true});
      setCollectionsOpen(false);
    }
    libraryRef.current?.scrollTo(0, 0);
  };
  const alreadyThere = (item: DragItem, destination: string | null) => {
    if (item.kind === "collection") return collections.some((c) => c.id === item.id && c.parentId === destination);
    if (destination === null) return !collections.some((c) => c.projectIds.includes(item.id));
    const hasProject = (id: string | null) => collections.some((c) => c.id === id && c.projectIds.includes(item.id));
    return hasProject(destination) && (destination === item.sourceId || !hasProject(item.sourceId));
  };
  const move = (item: DragItem, destination: string | null) => {
    if (alreadyThere(item, destination)) return;
    if (item.kind === "collection") {
      if (!moveCollection(item.id, destination)) { toast.error("A collection cannot be moved inside itself or its descendants."); return; }
    } else {
      if (!novels.some((n) => n.id === item.id) || (destination && !collections.some((c) => c.id === destination))) return;
      moveProject(item.id, destination, item.sourceId);
    }
    if (destination && !expanded.includes(destination)) prefs.toggleExpanded(destination);
    toast.success("Moved.");
  };
  const startDrag = (event: DragEvent, item: DragItem) => {
    event.stopPropagation();
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(item));
    setDragItem(item);
  };
  const dropZone = (destination: string | null) => ({
    "data-drop-zone": destination ?? "root",
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
      event.preventDefault(); event.stopPropagation();
      const allowed = !dragItem || (!alreadyThere(dragItem, destination) &&
        (dragItem.kind !== "collection" || canMoveCollection(collections, dragItem.id, destination)));
      event.dataTransfer.dropEffect = allowed ? "move" : "none";
      setDropTarget(allowed ? destination : undefined);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(undefined);
    },
    onDrop: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
      event.preventDefault(); event.stopPropagation();
      try {
        const item = JSON.parse(event.dataTransfer.getData(DRAG_TYPE)) as DragItem;
        if ((item.kind === "collection" || item.kind === "project") && typeof item.id === "string") move(item, destination);
      } catch { /* Ignore unrelated or malformed drag payloads. */ }
      setDragItem(null); setDropTarget(undefined);
    },
  });
  const dragProps = (item: DragItem) => ({ draggable: true, onDragStart: (event: DragEvent) => startDrag(event, item), onDragEnd: () => { setDragItem(null); setDropTarget(undefined); } });
  const destinationMenu = (item: DragItem) => <DropdownMenuSub><DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger><DropdownMenuSubContent className="max-h-72 max-w-80 overflow-y-auto">
    <DropdownMenuItem disabled={alreadyThere(item, null)} onSelect={() => move(item, null)}>Library</DropdownMenuItem>
    {collections.map((c) => <DropdownMenuItem key={c.id} disabled={alreadyThere(item, c.id) || (item.kind === "collection" && !canMoveCollection(collections, item.id, c.id))} onSelect={() => move(item, c.id)}><span className="truncate">{collectionPath(collections, c.id).map((p) => p.name).join(" / ")}</span></DropdownMenuItem>)}
  </DropdownMenuSubContent></DropdownMenuSub>;
  const folderMenu = (c: Collection) => <LibraryItemMenu><DropdownMenuTrigger asChild><button aria-label={`Options for collection ${c.name}`} className={`${itemActions} shrink-0 rounded p-1.5 text-muted-foreground hover:bg-white/10`}><MoreVertical className="h-4 w-4" /></button></DropdownMenuTrigger><DropdownMenuContent align="end">
    <DropdownMenuItem onSelect={() => navigate(c.id)}>Open collection</DropdownMenuItem>
    <DropdownMenuItem onSelect={() => props.onRenameCollection(c)}>Rename</DropdownMenuItem>
    {destinationMenu({ kind: "collection", id: c.id, sourceId: c.parentId })}
    <DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={() => props.onDeleteCollection(c.id)}>Delete collection</DropdownMenuItem>
  </DropdownMenuContent></LibraryItemMenu>;
  const projectMenu = (n: LibraryProjectCard, sourceId: string | null) => <LibraryItemMenu><DropdownMenuTrigger asChild><button aria-label={`Options for project ${n.title}`} className={`${itemActions} shrink-0 rounded p-1.5 text-muted-foreground hover:bg-white/10`}><MoreVertical className="h-4 w-4" /></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="max-h-96 max-w-80 overflow-y-auto">
    <DropdownMenuItem disabled={props.openingId !== null} onSelect={() => props.onOpenProject(n.id)}>Open project</DropdownMenuItem>
    {props.onSendProjectCopy && <DropdownMenuItem onSelect={() => props.onSendProjectCopy?.(n)}>Send project copy</DropdownMenuItem>}
    <DropdownMenuItem aria-label="Export backup" aria-describedby={`backup-attachments-${n.id}`} textValue="Export backup" onSelect={() => void exportWebProjectBackup(n.id).then(() => toast.success("Backup downloaded."), error => toast.error(String(error)))} className="flex-col items-start gap-1"><span>Export backup</span><span id={`backup-attachments-${n.id}`} className="text-xs leading-normal text-muted-foreground">{PROJECT_BACKUP_ATTACHMENT_NOTICE}</span></DropdownMenuItem>
    {destinationMenu({ kind: "project", id: n.id, sourceId })}
    <DropdownMenuItem onSelect={async()=>{
      try {
        const current = await loadWebProject(n.id);
        useKachamak.getState().updateNovelSettings(n.id,{archived:!current.archived});
        await saveWebLibrary();
        toast.success(current.archived?'Project restored.':'Project archived.');
      } catch(error) { toast.error(String(error)); }
    }}>{n.archived?'Restore from archive':'Archive project'}</DropdownMenuItem>
    <DropdownMenuItem variant="destructive" onSelect={() => props.onDeleteProject(n)}>Delete project</DropdownMenuItem>
    <DropdownMenuSeparator />
    {collections.map((c) => <DropdownMenuCheckboxItem key={c.id} checked={c.projectIds.includes(n.id)} onSelect={(e) => e.preventDefault()} onCheckedChange={(checked) => setMembership(c.id, n.id, checked === true)}><span className="truncate">{collectionPath(collections, c.id).map((p) => p.name).join(" / ")}</span></DropdownMenuCheckboxItem>)}
  </DropdownMenuContent></LibraryItemMenu>;
  const projectsAt = (id: string | null) => novels.filter((n) => !!n.archived===showArchived).filter((n) => id ? collections.find((c) => c.id === id)?.projectIds.includes(n.id) : !collections.some((c) => c.projectIds.includes(n.id)));
  const sortedCollections = (parentId: string | null) => collections.filter((c) => c.parentId === parentId).sort((a, b) => ['title','series','author'].includes(sort) ? a.name.localeCompare(b.name) : (sort === "created" ? (b.createdAt ?? 0) - (a.createdAt ?? 0) : (b.updatedAt ?? 0) - (a.updatedAt ?? 0)));
  const collectionIconButton = (collection: Collection, className: string, iconSize = "size-4", currentlyOpen = false) =>
    <LibraryIconButton appearance={collection} label={`Change icon and colour for collection ${collection.name}`}
      className={`${collection.color ? "" : "text-[#cba457]"} ${className}`} onChange={(patch) => updateCollectionAppearance(collection.id, patch)}>
      <CollectionIcon name={collection.name} icon={collection.icon} open={currentlyOpen} className={iconSize} />
    </LibraryIconButton>;
  const projectIconButton = (novel: LibraryProjectCard, className: string) => {
    const Icon = iconByName(novel.icon) ?? BookOpen;
    return <LibraryIconButton appearance={novel} label={`Change icon and colour for project ${novel.title}`}
      className={`${novel.color ? "" : "text-[#bfae8c]"} ${className}`} onChange={(patch) => {
        void loadWebProject(novel.id).then(() => updateNovelAppearance(novel.id, patch), error => toast.error(String(error)));
      }}>
      {createElement(Icon, { className: "size-4" })}
    </LibraryIconButton>;
  };
  const tree = (parentId: string | null, depth = 0): ReactNode => <>
    {sortedCollections(parentId).map((c) => <div key={c.id}>
      <LibraryItem {...dropZone(c.id)} {...dragProps({ kind: "collection", id: c.id, sourceId: c.parentId })} data-tree-collection={c.id} className={`group/library-item flex h-9 items-center rounded-md pr-1 text-sm ${dropTarget === c.id ? "bg-amber-400/25 ring-1 ring-inset ring-amber-300" : location === c.id ? "bg-amber-400/10 text-[#f5d99d]" : "text-[#bcb8b0] hover:bg-white/5"}`} style={{ paddingLeft: 6 + depth * 16, minWidth: 150 + depth * 16 }}>
        <button type="button" aria-label={`${expanded.includes(c.id) ? "Collapse" : "Expand"} ${c.name}`} aria-expanded={expanded.includes(c.id)} onClick={() => prefs.toggleExpanded(c.id)} className="shrink-0 rounded p-1 hover:bg-white/10">{expanded.includes(c.id) ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}</button>
        {collectionIconButton(c, "mr-1 size-6")}
        <button type="button" onClick={() => navigate(c.id)} aria-current={location === c.id ? "location" : undefined} className="min-w-0 flex-1 truncate text-left" title={c.name}>{c.name}</button>
        {folderMenu(c)}
      </LibraryItem>
      {expanded.includes(c.id) && tree(c.id, depth + 1)}
    </div>)}
    {projectsAt(parentId).map((n) => <LibraryItem key={n.id} {...dragProps({ kind: "project", id: n.id, sourceId: parentId })} data-tree-project={n.id} className="group/library-item flex h-9 items-center rounded-md pr-1 text-sm text-[#bcb8b0] hover:bg-white/5" style={{ paddingLeft: 30 + depth * 16, minWidth: 150 + depth * 16 }}>
      {projectIconButton(n, "mr-1 size-6")}
      <button type="button" disabled={props.openingId !== null} onClick={() => props.onOpenProject(n.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left" title={n.title}><span className="truncate">{n.title}</span>{n.demo&&<span className="shrink-0 text-[10px] text-amber-300">Demo</span>}</button>{projectMenu(n, parentId)}
    </LibraryItem>)}
  </>;

  const query = search.trim().toLocaleLowerCase();
  const folders = sortedCollections(location).filter((c) => c.name.toLocaleLowerCase().includes(query));
  const projects = (showArchived&&location===null?novels.filter(n=>n.archived):projectsAt(location)).filter((n) => n.title.toLocaleLowerCase().includes(query) || n.author.toLocaleLowerCase().includes(query)).sort((a,b)=>compareLibraryProjects(a,b,sort));
  const projectGroups=groupLibraryProjects(projects,group);
  const itemCount = folders.length + projects.length;
  const gridStyle = { gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${Math.round(156 * coverZoom / 100)}px), 1fr))` };

  return <div className="flex h-dvh flex-col overflow-hidden bg-[#0a0c10] text-foreground">
    <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#a97f33]/25 bg-[#0c0906] px-4 py-1.5">
      <button type="button" aria-label="Draftopus — Library home" onClick={() => navigate(null)} className="flex items-center gap-2.5 py-1 text-[#e8c265]"><img src="/draftopus-logo-small.webp" alt="" width={28} height={28} className="h-7 w-7 shrink-0 object-contain"/><span className="font-serif text-lg font-semibold tracking-[0.25em]">DRAFTOPUS</span></button>
      <div className="ml-auto flex items-center gap-1">
        <HelpCenter />
        <span className="mx-1 h-5 w-px bg-white/10" />
        <AccountMenu />
      </div>
    </header>
    <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
      <div className="shrink-0 border-b border-white/[0.07] px-3 py-1 sm:hidden">
        <button ref={collectionsToggle} type="button" aria-expanded={collectionsOpen} aria-controls="library-collections" onClick={() => setCollectionsOpen(!collectionsOpen)}
          className="flex min-h-10 w-full items-center gap-2 rounded-md px-2 text-left text-sm text-[#e8c265] hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-400">
          <FolderOpen aria-hidden="true" className="size-4" />Collections
          <ChevronDown aria-hidden="true" className={`ml-auto size-4 ${collectionsOpen ? "rotate-180" : ""}`} />
        </button>
      </div>
      <aside id="library-collections" aria-label="Collections" className={`${collectionsOpen ? "flex" : "hidden"} max-h-[38dvh] min-w-0 shrink-0 flex-col bg-[#090b0f] sm:flex sm:max-h-none sm:w-(--library-sidebar-width)`}
        style={{ "--library-sidebar-width": `min(${prefs.sidebarWidth}px, 45vw)` } as CSSProperties}>
        <div className="hidden h-16 shrink-0 items-center gap-2 border-b border-white/[0.07] px-3 sm:flex"><h2 className="min-w-0 flex-1 truncate font-serif text-lg text-[#f2ead9]">Collections</h2><button aria-label="New collection" onClick={props.onCreateCollection} className="rounded-md border border-[#a97f33]/40 p-1 text-[#e8c265] hover:bg-white/5"><Plus className="h-4 w-4" /></button></div>
        <nav aria-label="Collection tree" className="min-h-0 flex-1 overflow-auto p-2 kachamak-scroll">
          {tree(null)}
          {!collections.length && !novels.length && <p className="px-2 py-4 text-xs leading-relaxed text-muted-foreground">Create a collection or project to start your library.</p>}
        </nav>
        <div className="shrink-0 border-t border-white/[0.07] px-3 py-2 text-xs text-muted-foreground">{collections.length} {collections.length === 1 ? "collection" : "collections"} · {novels.length} {novels.length === 1 ? "project" : "projects"}</div>
      </aside>
      <div role="separator" aria-label="Resize collections panel" aria-orientation="vertical" aria-valuemin={140} aria-valuemax={600} aria-valuenow={prefs.sidebarWidth} tabIndex={0} className="z-10 hidden w-[5px] shrink-0 cursor-col-resize touch-none bg-white/[0.07] outline-none hover:bg-amber-400/60 focus:bg-amber-400/60 sm:block" onKeyDown={(event) => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); prefs.setSidebarWidth(prefs.sidebarWidth + (event.key === "ArrowLeft" ? -16 : 16)); } }} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) prefs.setSidebarWidth(Math.min(event.clientX, window.innerWidth * .45)); }} onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} />
      <main aria-label="Library" className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-white/[0.07] bg-[#0c0e12] px-4 py-3">
          <div aria-label="Library toolbar" className="flex flex-wrap items-center gap-2">
            <button onClick={props.onCreateCollection} className={createControl}><Plus className="h-4 w-4" />Collection</button>
            <button onClick={props.onCreateProject} className={createControl}><Plus className="h-4 w-4" />Project</button>
            <button onClick={props.onImport} className={control}><Download className="h-4 w-4" />Import</button>
            <button aria-pressed={showArchived} onClick={()=>{setShowArchived(!showArchived);navigate(null);}} className={control}><Archive className="h-4 w-4"/>{showArchived?"Active projects":"Archived"}</button>
            <div className="relative min-w-[100px] flex-1 basis-40 max-sm:order-first max-sm:basis-full"><Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><input aria-label="Search library" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this location…" className="h-9 w-full rounded-md border border-white/15 bg-black/25 pl-8 pr-2 text-sm outline-none focus:border-[#c9973c]" /></div>
            <DropdownMenu><DropdownMenuTrigger asChild><button className={control}><ArrowUpDown className="h-4 w-4" />Sort: {sort==="title"?"Name":sort==="series"?"Series":sort==="author"?"Author":"Date"}<ChevronDown className="h-3 w-3" /></button></DropdownMenuTrigger><DropdownMenuContent align="end">{([ ["title", "Name"], ["series", "Series"], ["updated", "Date"], ["author", "Author"] ] as const).map(([value, label]) => <DropdownMenuCheckboxItem key={value} checked={sort === value || value === "updated" && sort === "created"} onSelect={() => prefs.setSort(value)}>{label}</DropdownMenuCheckboxItem>)}</DropdownMenuContent></DropdownMenu>
            <DropdownMenu><DropdownMenuTrigger asChild><button className={control}><Layers className="h-4 w-4" />Group: {group==="none"?"None":group==="series"?"Series":group==="date"?"Date":"Author"}<ChevronDown className="h-3 w-3" /></button></DropdownMenuTrigger><DropdownMenuContent align="end">{([["none","None"],["series","Series"],["date","Date"],["author","Author"]] as const).map(([value,label])=><DropdownMenuCheckboxItem key={value} checked={group===value} onSelect={()=>prefs.setGroup(value)}>{label}</DropdownMenuCheckboxItem>)}</DropdownMenuContent></DropdownMenu>
            <div className="flex h-9 shrink-0 overflow-hidden rounded-md border border-[#c9973c]/60">{([ ["grid", LayoutGrid], ["list", List] ] as const).map(([value, Icon]) => <button key={value} aria-label={`${value === "grid" ? "Grid" : "List"} view`} aria-pressed={layout === value} onClick={() => prefs.setLayout(value)} className={`px-2.5 ${layout === value ? "bg-[#e8b65c] text-[#221503]" : "text-[#e8c265] hover:bg-white/5"}`}><Icon className="h-4 w-4" /></button>)}</div>
          </div>
        </div>
        <div ref={libraryRef} {...dropZone(location)} data-testid="library-content" className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 kachamak-scroll ${dropTarget !== undefined && dropTarget === location ? "bg-amber-400/[0.04] ring-1 ring-inset ring-amber-400/40" : ""}`}>
          <div className="mb-5 flex items-center gap-2">
            {active && collectionIconButton(active, "size-8", "size-5", true)}
            <h1 className="min-w-0 flex-1 truncate font-serif text-2xl text-[#f2ead9]" title={active?.name ?? (showArchived ? "Archived" : "Library")}>{active?.name ?? (showArchived ? "Archived" : "Library")}</h1>
            <span className="shrink-0 text-xs text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "items"}</span>
          </div>
          {folders.length > 0 && <section aria-label="Folders" className="mb-6"><div className={layout === "grid" ? "grid gap-3" : "space-y-1"} style={layout === "grid" ? gridStyle : undefined}>{folders.map((c) => <LibraryItem key={c.id} {...dragProps({ kind: "collection", id: c.id, sourceId: c.parentId })} {...dropZone(c.id)} data-library-collection={c.id} className={`group/library-item flex min-w-0 items-center gap-2 rounded-lg border px-2 py-3 ${dropTarget === c.id ? "border-amber-300 bg-amber-400/15" : "border-white/10 bg-white/[0.02] hover:border-[#a97f33]/60"}`}>
            {collectionIconButton(c, layout === "grid" ? "size-9" : "h-12 w-8", layout === "grid" ? "size-8" : "size-6", true)}
            <button type="button" onClick={() => navigate(c.id)} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-left" aria-label={`Open collection ${c.name}`}><span className="min-w-0 flex-1 basis-16"><span className="block truncate text-sm text-[#e9dfcb]">{c.name}</span>{layout === "grid" && <span className="mt-0.5 block text-xs text-muted-foreground">Collection</span>}</span>{layout === "list" && <><span className="w-14 text-xs text-muted-foreground">Collection</span><span className="w-24 text-xs text-muted-foreground">—</span><span className="w-24 text-xs text-muted-foreground/70">{c.updatedAt ? modified(c.updatedAt) : "—"}</span></>}</button>{folderMenu(c)}
          </LibraryItem>)}</div></section>}
          {projectGroups.map(([name, entries]) => entries.length > 0 && <section key={name || "projects"} aria-label={name || "Projects"} className="mb-6">{name && <h2 className="mb-3 border-b border-white/10 pb-2 text-sm text-[#d9c394]">{name}</h2>}
            <div className={layout === "grid" ? "grid items-start gap-x-5 gap-y-7" : "space-y-1"} style={layout === "grid" ? gridStyle : undefined}>{entries.map((n) => <LibraryItem as="article" key={n.id} {...dragProps({ kind: "project", id: n.id, sourceId: location })} data-library-project={n.id} className={`group group/library-item relative min-w-0 ${layout === "list" ? "flex items-center gap-2 rounded-md border border-white/[0.07] bg-white/[0.02] px-2 py-2 hover:bg-white/5" : ""}`}>
              <button type="button" disabled={props.openingId !== null} onClick={() => props.onOpenProject(n.id)} aria-label={`Open ${n.title}`} className={layout === "grid" ? "block w-full" : "shrink-0"}>
                <Cover novel={n} small={layout === "list"} />
              </button>
              <div className={`flex min-w-0 gap-1.5 ${layout === "grid" ? "mt-3 items-start pr-6" : "flex-1 items-center"}`}>
                {projectIconButton(n, "size-6")}
                <button type="button" disabled={props.openingId !== null} onClick={() => props.onOpenProject(n.id)} className={layout === "grid" ? "min-w-0 flex-1 text-left" : "flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-left"}>
                  <span className={layout === "grid" ? "block" : "min-w-0 flex-1 basis-24"}>
                    <span className="block break-words font-serif text-base leading-snug text-[#eee7d8] group-hover:text-[#f5d99d]">{n.title}{n.demo && <span className="ml-2 inline-block rounded border border-amber-400/30 px-1.5 py-0.5 align-middle font-sans text-[10px] text-amber-300">Demo</span>}</span>
                    {n.series && <span className="mt-1 block text-xs text-muted-foreground">{n.series}{n.seriesIndex ? " · " + n.seriesIndex : ""}</span>}
                    {layout === "list" && <span className="text-xs text-muted-foreground">{n.author}</span>}
                  </span>
                  {layout === "list" && <span className="w-14 text-xs text-muted-foreground">Novel</span>}
                  <span title="Manuscript words in Binder" className={layout === "grid" ? "mt-1.5 block text-xs leading-relaxed text-muted-foreground" : "w-24 text-xs text-muted-foreground"}>{n.words.toLocaleString()} words</span>
                  <span title={new Date(n.updatedAt).toLocaleString()} className={layout === "grid" ? "block text-xs leading-relaxed text-muted-foreground/70" : "w-24 text-xs text-muted-foreground/70"}>{layout === "grid" ? "Modified " : ""}{modified(n.updatedAt)}</span>
                </button>
              </div>
              <div className={layout === "grid" ? "absolute right-2 top-2 rounded bg-background/80 has-[button[data-state=open]]:opacity-100 pointer-fine:opacity-0 group-hover/library-item:opacity-100 group-focus-within/library-item:opacity-100" : ""}>{projectMenu(n, location)}</div>
            </LibraryItem>)}</div>
          </section>)}
          {!folders.length && !projects.length && <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center text-muted-foreground"><FolderOpen className="h-10 w-10 text-[#8d7548]" /><p className="text-sm">{query ? "No matching collections or projects." : "This location is empty."}</p>{!query && <p className="max-w-64 text-xs leading-relaxed">Create a collection or project, or drag items here from the tree.</p>}</div>}
        </div>
        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-white/[0.07] px-4 py-2 text-xs text-muted-foreground"><span className="mr-auto hidden pointer-fine:inline">{layout === "grid" ? "Ctrl + scroll to resize covers" : "List view"}</span>{props.openingId ? <span role="status">Opening project…</span> : <LibrarySaveStatus />}</footer>
      </main>
    </div>
    {props.children}
  </div>;
}
