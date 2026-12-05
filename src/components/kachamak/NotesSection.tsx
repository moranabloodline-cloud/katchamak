"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Info, PanelRight, X } from "lucide-react";
import {Button} from "@/components/ui/button";
import {DocumentTarget} from './DocumentTarget';
import { WorkspaceStatusBar } from './WorkspaceStatusBar';
import { WorkspacePhoneNavigation, type WorkspacePhonePanel, type WorkspaceViewOption } from './WorkspacePhoneNavigation';
import { requestLinkReview } from './AutoLinkReview';
import { WorkspaceScrollArea, WorkspaceScrollTop } from './WorkspaceScrollTop';
import { WorkspaceWordCount } from './WorkspaceWordCount';
import {FinanceWorkspace, FinanceEditor, FinanceSummary} from "./Finance";
import { NoteTree } from "./NoteTree";
import { DocumentOutline } from "./DocumentOutline";
import { Corkboard } from "./Corkboard";
import {MapsWorkspace} from './MapsWorkspace';
import {KanbanWorkspace} from './KanbanWorkspace';
import { EditorToolbar, WriteArea } from "./WriteArea";
import {GalleryCanvas, GalleryEditDialog, GalleryTree, type GalleryDrag, type GalleryEdit} from './Gallery';
import {galleryPath} from '@/lib/kachamak/gallery';
import {projectImageSrc} from '@/lib/kachamak/project-image';
import {ProjectHomepage} from './ProjectHomepage';
import {HOME_ROOT, homepageEntry} from '@/lib/kachamak/homepage';
import {ContinuousWriteArea} from './ContinuousWriteArea';
import { SplitEditors } from "./SplitEditors";
import {timelineDefaultStart} from "@/lib/kachamak/timeline-tree";
import {TimelineEventEditor} from "./TimelineEventEditor";
import {GREGORIAN} from "@/lib/kachamak/story-calendar";
import {FamilyTreeGraph,FamilyTreeEditor} from './FamilyTree';
import { TimelineView } from "./TimelineView";
import {isDemoWorkspace} from "@/lib/kachamak/demo-workspace";
import { ListView } from "./ListView";
import { clampInspectorWidth, inspectorOpen, inspectorWidth } from "@/lib/kachamak/inspector-tabs";
import { PublishWorkspace } from "./PublishWorkspace";
import { PromptWorkspace } from "./PromptWorkspace";
import { RightPanel } from "./RightPanel";
import { changeNoteInspectorTab } from "@/lib/kachamak/note-inspector-settings";
import { TrashInfo, TrashSections, TrashView } from "./TrashView";
import { CtrlZoom, usePanelZoom } from "./CtrlZoom";
import { LibrarySaveStatus } from "./WebLibraryStorage";
import { useWebLibrary } from "@/lib/kachamak/cloud-library";
import { useKachamak } from "@/lib/kachamak/store";
import { usePhoneWorkspace } from "@/lib/kachamak/use-phone-workspace";
import type { NoteNode, SectionKey, ViewMode } from "@/lib/kachamak/types";
import { findNodeInNovel } from "@/lib/kachamak/utils";
import { selectedPlanningBoard } from "@/lib/kachamak/planning-kanban";
import { selectedPlanningStoryBoard } from "@/lib/kachamak/planning-story-boards";
import { openProjectNote } from "@/lib/kachamak/note-navigation";
import { CanvasStoryBoard } from "./CanvasStoryBoard";
import {ColourPalette} from "./PresetColourPicker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* naziv moda je „Grid“ — po Nikoli; interno ključ ostaje corkboard (kompatibilnost
   sačuvanih podataka). Kartice (ikona+naslov+Synopsis) su iz arhitektura dokumenta */
const VIEW_BTNS: { key: ViewMode; label: string }[] = [
  { key: "write", label: "Write" },
  { key: "corkboard", label: "Grid" },
  { key: "list", label: "List" },
  { key: "continuous", label: "Continuous" },
  { key: "split", label: "Split" },
];

/* ---------- zoom po panelu (Ctrl + skrol) — vidi CtrlZoom.tsx ---------- */

/* kužić — document colour palette (shared with the tree icon picker) */


/* vertical line between the panels — drag it to widen / narrow a panel */
type ResizerProps =
  | {side: 'left'; onMove: (dx: number) => void}
  | {side: 'right'; width: number; onResize: (width: number) => void};

function Resizer(props: ResizerProps) {
  const {side} = props;
  const [dragging, setDragging] = useState(false);
  const lastX = useRef(0);
  const preview = useRef<{host: HTMLElement; width: number} | null>(null);

  const clearPreview = () => {
    preview.current?.host.style.removeProperty('--inspector-drag-width');
    preview.current = null;
  };
  useEffect(() => clearPreview, []);

  useEffect(() => {
    if (!dragging) return;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [dragging]);

  return (
    <div
      role="separator"
      data-workspace-chrome
      aria-orientation="vertical"
      aria-label={`Resize ${side} panel`}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        if (props.side === 'right') {
          const host = e.currentTarget.closest<HTMLElement>('[data-workspace]') ?? e.currentTarget.parentElement!;
          preview.current = {host, width: props.width};
        }
        lastX.current = e.clientX;
        setDragging(true);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const dx = e.clientX - lastX.current;
        lastX.current = e.clientX;
        if (props.side === 'left') {
          props.onMove(dx);
        } else if (preview.current) {
          // Resize the panel and its header live. Save one book update on release.
          const draft = preview.current;
          draft.width = clampInspectorWidth(draft.width - dx);
          draft.host.style.setProperty('--inspector-drag-width', draft.width + 'px');
        }
      }}
      onPointerUp={() => {
        if (props.side === 'right' && preview.current) props.onResize(preview.current.width);
        clearPreview();
        setDragging(false);
      }}
      onPointerCancel={() => { clearPreview(); setDragging(false); }}
      onLostPointerCapture={() => { clearPreview(); setDragging(false); }}
      className={`relative col-start-2 row-start-1 hidden w-px shrink-0 cursor-col-resize bg-white/10 after:absolute after:inset-y-0 after:-left-1.5 after:-right-1.5 after:content-[''] after:hover:bg-orange-500/10 ${side==="left"?"md:block":"lg:block"} ${
        dragging ? "bg-orange-500/70" : "hover:bg-orange-500/40"
      }`}
    />
  );
}

/* bottom of the left panel: circled "i" opens save information */
function SaveInfoButton() {
  const cloud = useWebLibrary();
  const failed = cloud.error && !cloud.retrying;
  const hint = cloud.conflict ? "Export unsaved edits before reloading the saved library."
    : cloud.retrying ? "Keep Draftopus open while it retries the save."
    : failed ? "Use the save banner to retry or export unsaved edits."
    : "Download a JSON backup under Settings → Data & Privacy → Backups & export.";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-demo-view-action aria-label="Save information"
          title="Save information"
          className="rounded-full p-1 text-amber-400/90 transition-colors hover:bg-amber-400/10 hover:text-amber-300"
        >
          <Info className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="w-64 border-white/10 bg-[#1b1b1b] p-3 text-xs"
      >
        <p className="mb-2 font-semibold text-foreground">Save information</p>
        <p role="status" className={failed ? "text-red-300" : cloud.retrying ? "text-amber-200" : "text-foreground"}>
          <LibrarySaveStatus />
        </p>
        <p className="mt-2 text-muted-foreground">{hint}</p>
      </PopoverContent>
    </Popover>
  );
}

/* bottom of the right panel, one line: label box + status dropdown + colour dot */
function NoteMetaBar({ section, node }: { section: SectionKey; node: NoteNode }) {
  const updateNode = useKachamak((s) => s.updateNode);
  const statuses = useKachamak(
    (s) => s.novels.find((n) => n.id === s.activeNovelId)?.statuses ?? []
  );
  const addStatus = useKachamak((s) => s.addStatus);
  const removeStatus = useKachamak((s) => s.removeStatus);
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState("");

  return (
    <div className="flex h-10 items-center justify-end gap-2 overflow-hidden border-t border-amber-500/25 px-2">
      {/* Label i Status „wrap“ oko svog teksta (size po broju znakova / w-fit)
          i stoje uz desnu ivicu panela — na širokom panelu ostaje prazno desno,
          na uzom se seku (overflow-hidden), po Nikolinoj odluci */}
      <Input
        value={node.label}
        onChange={(e) => updateNode(section, node.id, { label: e.target.value })}
        placeholder="No Label"
        aria-label="Label"
        size={Math.max(8, node.label.length + 1)}
        className="h-7 w-auto max-w-full min-w-0 border-white/10 bg-black/20 text-xs"
      />
      <Select
        value={node.status || "none"}
        onValueChange={(v) => {
          if (v === "__edit") {
            setEditOpen(true);
            return;
          }
          updateNode(section, node.id, { status: v === "none" ? "" : v });
        }}
      >
        <SelectTrigger
          className="h-7 max-w-full min-w-0 border-white/10 bg-black/20 text-xs"
          data-demo-edit-action aria-label="Status"
        >
          <SelectValue placeholder="No Status" />
        </SelectTrigger>
        <SelectContent className="border-white/10 bg-[#1b1b1b]">
          <SelectItem value="none">No Status</SelectItem>
          {statuses.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
          <SelectItem value="__edit" className="text-orange-300">
            Edit…
          </SelectItem>
        </SelectContent>
      </Select>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-demo-edit-action aria-label="Document colour"
            title="Document colour"
            className="flex h-7 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-black/20 transition-colors hover:bg-white/5"
          >
            <span
              className="h-4 w-4 rounded-full border border-white/20"
              style={{ backgroundColor: node.color || "transparent" }}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="end" className="w-52 border-white/10 bg-[#1b1b1b] p-2.5">
          <ColourPalette value={node.color} onChange={color=>updateNode(section,node.id,{color})}/>
        </PopoverContent>
      </Popover>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="border-white/10 bg-[#1b1b1b] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit statuses</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <ul className="max-h-48 space-y-1 overflow-y-auto kachamak-scroll">
              {statuses.map((s) => (
                <li
                  key={s}
                  className="flex items-center justify-between rounded-md border border-white/10 bg-black/20 px-2.5 py-1.5 text-sm"
                >
                  <span>{s}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${s}`}
                    title={`Remove ${s}`}
                    onClick={() => removeStatus(s)}
                    className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-white/10 hover:text-red-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
              {statuses.length === 0 && (
                <li className="px-2 py-3 text-center text-xs text-muted-foreground">
                  No statuses yet.
                </li>
              )}
            </ul>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                addStatus(draft);
                setDraft("");
              }}
            >
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="New status name"
                className="h-8 text-sm"
              />
              <button
                type="submit"
                className="shrink-0 rounded-md border border-orange-500/40 px-3 text-xs text-orange-300 transition-colors hover:bg-orange-500/10"
              >
                Add
              </button>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function NotesSection({ section, rootId, revealSearch, focusMode = false, trash = false, gallery = false }: { section: SectionKey; rootId?: string; revealSearch?: boolean; focusMode?: boolean; trash?: boolean; gallery?: boolean }) {
  const phone=usePhoneWorkspace();
  const [phonePanel,setPhonePanel]=useState<WorkspacePhonePanel|null>(null);
  const browseId=useId(), detailsId=useId();
  const browseButton=useRef<HTMLButtonElement>(null), detailsButton=useRef<HTMLButtonElement>(null);
  const phoneBrowse=phone && (revealSearch || (!focusMode&&phonePanel==='browse'));
  const phoneDetails=phone && !revealSearch && !focusMode && phonePanel==='details';
  const novels = useKachamak((s) => s.novels);
  const activeNovelId = useKachamak((s) => s.activeNovelId);
  const storedView = useKachamak((s) => s.view);
  const finance=section==='finance' && !trash && !gallery && storedView!=='homepage';
  const maps = section==='maps' && !trash && !gallery && storedView!=='homepage';
  const board = useKachamak(selectedPlanningBoard);
  const storyBoard = useKachamak(selectedPlanningStoryBoard);
  const kanban = section === 'planning' && !trash && !gallery && !!board;
  const publish = section==='publish' && !trash && !gallery && storedView!=='homepage';
  const view = maps ? 'maps' : publish ? 'publish' : kanban ? 'kanban' : storyBoard && !trash && !gallery ? 'story-board' : finance ? (storedView==='list'?'finance-list':'finance-dashboard') : trash ? 'trash' : gallery ? 'gallery' : storedView==='family' && section!=='family' ? 'write' : storedView;
  const selectedNodeId = useKachamak((s) => {
    if (section === "binder" && view === "split") {
      return s.activePane === "a" ? s.paneAId : s.paneBId;
    }
    return s.selectedNodeId;
  });

  const wideCanvas = view==='homepage' || view==='gallery';
  const [galleryFolder,setGalleryFolder]=useState<{book:string;id:string|null}>();
  const [galleryDrag,setGalleryDrag]=useState<GalleryDrag|null>(null);
  const [galleryEdit,setGalleryEdit]=useState<GalleryEdit|null>(null);
  const [trashSection,setTrashSection]=useState<SectionKey>();
  const [closedFolders,setClosedFolders]=useState<Set<string>>(new Set());
  const [publishInspector,setPublishInspector]=useState<'tools'|'manuscript'>('tools');
  const [canvasToolsHost,setCanvasToolsHost]=useState<HTMLDivElement|null>(null);
  const [mapFeaturesHost,setMapFeaturesHost]=useState<HTMLDivElement|null>(null);
  const [galleryPreviewHost,setGalleryPreviewHost]=useState<HTMLDivElement|null>(null);
  const [galleryDetailsHost,setGalleryDetailsHost]=useState<HTMLDivElement|null>(null);
  const [timelineToolsHost,setTimelineToolsHost]=useState<HTMLDivElement|null>(null);
  const [timelineToolsActive,setTimelineToolsActive]=useState(true);
  const [promptToolsHost,setPromptToolsHost]=useState<HTMLDivElement|null>(null);
  const [promptToolsActive,setPromptToolsActive]=useState(true);
  const [compactTimeline,setCompactTimeline]=useState(false);
  const showTimelineTools=()=>{
    setTimelineToolsActive(true);
    if(phone){setPhonePanel('details');return;}
    setCompactTimeline(true);
    if(!inspectorOpen(useKachamak.getState()))useKachamak.getState().setRightPanelOpen(true);
  };
  const [compactCanvas,setCompactCanvas]=useState(false);
  const [compactFamily,setCompactFamily]=useState(false);
  const activePane = useKachamak((s) => s.activePane);
  const setView = useKachamak((s) => s.setView);
  const leftPanelOpen = useKachamak((s) => s.leftPanelOpen);
  const rightPanelOpen = useKachamak(inspectorOpen);
  const toggleLeftPanel = useKachamak((s) => s.toggleLeftPanel);
  const toggleRightPanel = useKachamak((s) => s.toggleRightPanel);
  const showBrowse=()=>{
    if(phone)setPhonePanel('browse');
    else if(!leftPanelOpen)toggleLeftPanel();
  };
  const showWorkspaceInspector=()=>{
    if(phone){setPhonePanel('details');return;}
    setCompactCanvas(true);
    if(!rightPanelOpen)toggleRightPanel();
  };
  const finishToolPick=()=>{
    if(phone)setPhonePanel(null);
    else setCompactCanvas(false);
  };
  const leftPanelWidth = useKachamak((s) => s.leftPanelWidth);
  const rightPanelWidth = useKachamak(inspectorWidth);
  const workspaceTab = useKachamak(s => s.activeTab);
  const setLeftPanelWidth = useKachamak((s) => s.setLeftPanelWidth);
  const setRightPanelWidth = useKachamak((s) => s.setRightPanelWidth);
  const setAllNodesCollapsed = useKachamak((s) => s.setAllNodesCollapsed);
  const [treeReveal, setTreeReveal] = useState<{ id: string; scope: string }>();
  const dismissTreeReveal = useCallback(() => setTreeReveal(undefined), []);
  const treeScopeKey = `${activeNovelId}:${section}:${rootId ?? ''}`;
  const reveal = view === 'timeline' && treeReveal?.scope === treeScopeKey && treeReveal.id === selectedNodeId
    ? treeReveal : undefined;

  /* zone za Ctrl+skrol (zoom po panelu) */
  const leftPanelRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const canvasZoom=usePanelZoom("mid");
  const rightPanelRef = useRef<HTMLElement | null>(null);
  useEffect(()=>{
    if(!phone || focusMode || !phonePanel || revealSearch)return;
    const panel=phonePanel==='browse'?leftPanelRef.current:rightPanelRef.current;
    const trigger=phonePanel==='browse'?browseButton:detailsButton;
    panel?.querySelector<HTMLElement>('[data-phone-panel-close]')?.focus({preventScroll:true});
    const escape=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('[role="dialog"],[role="alertdialog"],[role="menu"]'))
        setPhonePanel(null);
    };
    document.addEventListener('keydown',escape);
    return ()=>{
      document.removeEventListener('keydown',escape);
      if(document.activeElement===document.body || panel?.contains(document.activeElement)) {
        requestAnimationFrame(()=>{
          if(document.activeElement===document.body || panel?.contains(document.activeElement))
            trigger.current?.focus({preventScroll:true});
        });
      }
    };
  },[phone,focusMode,phonePanel,revealSearch]);

  const novel = novels.find((n) => n.id === activeNovelId);
  /* selekcija preživi prelazak na drugi tab: nota se traži u celom romanu, ne
     samo u tekućoj sekciji — editor toolbar, editor i desni panel drže istu
     notu dok korisnik ne klikne novu u levom panelu (po Nikoli). Izmene idu u
     matičnu sekciju note (selectedSection), ne u tekući tab. */
  const hit =
    selectedNodeId && novel ? findNodeInNovel(novel, selectedNodeId) : null;
  const folderId=novel && galleryFolder?.book===novel.id && novel.gallery?.some(item=>item.id===galleryFolder.id && item.kind==='folder') ? galleryFolder.id : null;
  const openFolder=(id:string|null)=>{
    if(!novel)return;
    setGalleryFolder({book:novel.id,id});
    const ancestors=galleryPath(novel.gallery??[],id);
    setClosedFolders(previous=>{
      const next=new Set(previous);
      for(const item of ancestors)next.delete(item.id);
      return next;
    });
  };
  const sectionOnly = (view==='timeline' && section==='timeline') || view==='family' || finance || publish || maps;
  const otherSpecialSection = hit?.section !== section && (hit?.section==='maps' || hit?.section==='publish' || hit?.section==='finance');
  const selected = view === 'story-board' ? storyBoard : kanban ? board : wideCanvas || view==='trash' || otherSpecialSection || hit?.node.kanban || hit?.node.storyBoardPage || hit?.node.canvasPage ||
    (sectionOnly && hit?.section !== section) ? null : hit?.node ?? null;
  const familySettings=selected && novel && hit?.section==='family'
    ? <FamilyTreeEditor key={selected.id} novel={novel} tree={selected}/> : undefined;
  const openFamilyInspector=()=>{
    if(novel && selected)changeNoteInspectorTab(novel,workspaceTab,selected.id,'family','show');
    if(phone){setPhonePanel('details');return;}
    if(!rightPanelOpen)toggleRightPanel();
    setCompactFamily(true);
  };
  const selectedSection = hit?.section ?? section;
  const noteInspector = selected && (selectedSection==='binder' || selectedSection==='codex') &&
    (view==='write' || view==='split' || view==='continuous' || view==='corkboard' || view==='list');
  const promptBlocks = view==='write' ? selected?.promptBlocks : undefined;
  const homeSelection = useKachamak(s=>s.activeHomePageId);
  const homePage = view==='homepage' && novel ? homepageEntry(novel,homeSelection) ?? homepageEntry(novel,HOME_ROOT) ?? novel.homePages?.[0] : undefined;
  const homeId = homePage?.id ?? HOME_ROOT;
  const closeBrowse=useCallback(()=>setPhonePanel(panel=>panel==='browse'?null:panel),[]);
  const activatePublishNote = useCallback(() => {
    setPublishInspector('tools');
    if (!rightPanelOpen && window.matchMedia('(min-width:64rem)').matches) toggleRightPanel();
  }, [rightPanelOpen, toggleRightPanel]);
  const [previousWorkspace,setPreviousWorkspace]=useState({
    activeNovelId,view,section,workspaceTab,selectedNodeId,hasPrompt:!!promptBlocks
  });
  const projectChanged=activeNovelId!==previousWorkspace.activeNovelId;
  const viewChanged=view!==previousWorkspace.view;
  const sectionChanged=section!==previousWorkspace.section;
  const selectionChanged=selectedNodeId!==previousWorkspace.selectedNodeId;
  const tabChanged=workspaceTab!==previousWorkspace.workspaceTab;
  const promptChanged=!!promptBlocks!==previousWorkspace.hasPrompt;
  if(projectChanged||viewChanged||sectionChanged||tabChanged||selectionChanged||promptChanged){
    setPreviousWorkspace({activeNovelId,view,section,workspaceTab,selectedNodeId,hasPrompt:!!promptBlocks});
    if(projectChanged||sectionChanged)setPublishInspector('tools');
    if(projectChanged || viewChanged){
      setGalleryEdit(null);
      setTrashSection(undefined);
    }
    if(projectChanged||viewChanged){
      setTimelineToolsActive(true);
      setCompactTimeline(false);
      setCompactCanvas(false);
    }
    if(projectChanged||sectionChanged||selectionChanged)setCompactFamily(false);
    if(projectChanged||selectionChanged||promptChanged)setPromptToolsActive(true);
    if(projectChanged){
      setClosedFolders(new Set());
    }
    if(projectChanged||tabChanged||sectionChanged)setPhonePanel(null);
  }
  if(phonePanel && (!phone || focusMode))setPhonePanel(null);
  const mapReady=maps&&selected?.kind!=='folder'&&!!projectImageSrc(novel?.gallery,selected?.image);
  const workspaceInspector=maps ? {
    label:'Maps inspector',
    tabs:[
      {key:'tools',label:'Tools',keepMounted:true,content:<div ref={setCanvasToolsHost}>{!mapReady&&<p className="text-sm text-muted-foreground">Open a map with an image to use its tools.</p>}</div>},
      {key:'features',label:'Features',keepMounted:true,content:<div ref={setMapFeaturesHost}>{!mapReady&&<p className="text-sm text-muted-foreground">Open a map to browse its pins, paths, and regions.</p>}</div>},
    ],
  } as const : finance && novel ? {
    label:'Finance inspector',
    tabs:[
      {key:'info',label:'Info',content:selected?.transaction ? <FinanceEditor key={selected.id} node={selected} currency={novel.financeCurrency??'EUR'}/> : <p className="text-sm text-muted-foreground">Select a transaction to see its details.</p>},
      {key:'summary',label:'Summary',content:<FinanceSummary novel={novel} selected={selected} rootId={rootId}/>},
    ],
  } as const : gallery ? {
    label:'Gallery inspector',
    tabs:[
      {key:'preview',label:'Preview',keepMounted:true,content:<div ref={setGalleryPreviewHost}/>},
      {key:'details',label:'Details',keepMounted:true,content:<div ref={setGalleryDetailsHost}/>},
    ],
  } as const : undefined;
  const modes: WorkspaceViewOption[] = finance
    ? [{key:'write',label:'Dashboard'},{key:'list',label:'List'}]
    : section==='timeline' ? [{key:'timeline',label:'Timeline'},...VIEW_BTNS]
    : section==='family' ? [{key:'family',label:'Tree'},...VIEW_BTNS] : VIEW_BTNS;
  const mode = finance ? (view==='finance-list'?'list':'write') : storedView;
  const standardView = !['trash','gallery','homepage','maps','publish','kanban','story-board'].includes(view);
  const hasInspector = view!=='homepage' || !!homePage;
  const browseLabel = gallery ? 'Browse gallery folders' : trash ? 'Browse Trash' : 'Browse notes';
  const closePanel = () => setPhonePanel(null);
  const phonePanelHeader = (title: string) => <div className="flex min-h-11 shrink-0 items-center justify-between border-b border-border pl-3 md:hidden">
    <h2 className="text-sm font-semibold">{title}</h2>
    <button type="button" aria-label={`Close ${title.toLowerCase()}`} data-phone-panel-close onClick={closePanel}
      className="grid size-11 place-items-center text-muted-foreground hover:bg-muted"><X aria-hidden="true" className="size-5"/></button>
  </div>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
    <div className="workspace-note-panels relative flex min-h-0 flex-1">
      {leftPanelOpen || revealSearch || phoneBrowse ? (
        <>
          <aside
            data-workspace-chrome
            data-search-shortcut={revealSearch || undefined}
            data-workspace-tree
            id={browseId}
            aria-label={phoneBrowse ? browseLabel : undefined}
            ref={leftPanelRef}
            style={phone ? undefined : { width: leftPanelWidth }}
            className={'hidden min-w-0 shrink-0 flex-col bg-black/20 md:flex '+(phoneBrowse?'max-md:absolute max-md:inset-0 max-md:z-40 max-md:flex max-md:bg-background':'')}
          >
            {phoneBrowse && phonePanelHeader(gallery?'Folders':trash?'Trash sections':'Notes')}
            <CtrlZoom panel="left" targetRef={leftPanelRef} />
            <div className="min-h-0 flex-1">
              {view==='gallery' && novel ? <GalleryTree key={novel.id} novel={novel} drag={galleryDrag} setDrag={setGalleryDrag} folderId={folderId}
                openFolder={id=>{openFolder(id);closeBrowse();}} collapsed={closedFolders} setCollapsed={setClosedFolders} edit={setGalleryEdit}/> :
                view==='trash' && novel ? <TrashSections novel={novel} filterSection={next=>{setTrashSection(next ?? undefined);closeBrowse();}}/> :
                <NoteTree onActivate={publish ? activatePublishNote : undefined} onOpenNote={phone ? closeBrowse : undefined}
                  key={treeScopeKey} section={section} rootId={rootId} reveal={reveal} onDismissReveal={dismissTreeReveal} />}
            </div>
            {/* dno levog panela: ⓘ levo (ostaje left align), Expand i
                Collapse skroz desno u istom redu — po Nikoli */}
            {!trash && <div className="flex h-11 shrink-0 items-center gap-1.5 border-t border-amber-500/25 px-2 md:h-10">
              <SaveInfoButton />
              <span className="ml-auto" />
              <button
                type="button"
                onClick={() => view==='gallery'?setClosedFolders(new Set()):setAllNodesCollapsed(section, false)}
                className="min-h-9 shrink-0 rounded border border-white/15 px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground md:min-h-0 md:text-[11px]"
              >
                Expand
              </button>
              <button
                type="button"
                onClick={() => { if(view==='gallery'){setClosedFolders(new Set(novel?.gallery?.filter(item=>item.kind==='folder').map(item=>item.id)));return;} setTreeReveal(undefined); setAllNodesCollapsed(section, true); }}
                className="min-h-9 shrink-0 rounded border border-white/15 px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground md:min-h-0 md:text-[11px]"
              >
                Collapse
              </button>
            </div>}
          </aside>
          <Resizer
            side="left"
            onMove={(dx) => setLeftPanelWidth(useKachamak.getState().leftPanelWidth + dx)}
          />
        </>
      ) : (
        // zatvoreni levi panel — uska traka; h-10 red održava donju liniju
        // trake 2 kontinuiranom i kad je panel sakriven
        <div data-workspace-chrome className="hidden w-7 shrink-0 flex-col items-center border-r border-white/10 bg-black/20 md:flex">
          <div className="flex h-10 w-full shrink-0 items-center justify-center border-b border-white/10">
            <button
              type="button"
              aria-label="Show panel"
              title="Show panel"
              onClick={toggleLeftPanel}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main ref={mainRef} tabIndex={-1} inert={phoneBrowse} style={{"--workspace-canvas-zoom":canvasZoom} as CSSProperties} className="relative flex min-w-0 flex-1 flex-col outline-none">
        <WorkspaceScrollTop pane={view==="split"?activePane:undefined} workspace={mainRef}>
        <CtrlZoom panel="mid" targetRef={mainRef} />
        {!promptBlocks && <EditorToolbar node={typeof window !== 'undefined' && window.location.pathname !== '/demo' && (view==='write' || view==='split') ? selected : null} inspectorId={homePage?.id ?? selected?.id} board={kanban || view === 'story-board'} />}
        <div className="contents" inert={phoneDetails}>
        {trash ? <TrashView key={activeNovelId} section={trashSection} clearSection={() => setTrashSection(undefined)}/> : view==='gallery' && novel ? <>
          <GalleryCanvas key={novel.id} novel={novel} setDrag={setGalleryDrag} folderId={folderId} openFolder={openFolder} edit={setGalleryEdit}
            inspector={{preview:galleryPreviewHost,details:galleryDetailsHost,show:showWorkspaceInspector}}/>
          {galleryEdit && <GalleryEditDialog key={novel.id} novel={novel} editing={galleryEdit} close={() => setGalleryEdit(null)}/>}
        </> : view==='homepage' && novel ? (homePage ? <ProjectHomepage key={novel.id+':'+homeId} novel={novel} pageId={homeId} toolsHost={canvasToolsHost}
          onShowInspector={showWorkspaceInspector} onToolPicked={finishToolPick} onShowPages={showBrowse} /> : <div className="grid flex-1 content-center justify-items-center gap-3 p-6 text-center">
          <p className="text-sm text-muted-foreground">Create a canvas from the Planning tree.</p>
          <Button type="button" variant="outline" size="sm" onClick={showBrowse}>Show Planning tree</Button>
        </div>) : maps && novel ? <MapsWorkspace novel={novel} selected={selected} host={canvasToolsHost} featuresHost={mapFeaturesHost} showTree={showBrowse} showTools={showWorkspaceInspector} onToolPicked={finishToolPick}/> : publish && novel ? <PublishWorkspace key={novel.id} novel={novel} selected={selected} rootId={rootId} zoom={canvasZoom} toolsHost={canvasToolsHost} inspector={publishInspector} onInspect={setPublishInspector} onShowTree={showBrowse} onShowTools={showWorkspaceInspector}/> : kanban && novel && board ? <KanbanWorkspace key={novel.id+':'+board.id} novel={novel} node={board} zoom={canvasZoom} onShowTree={showBrowse} onShowInspector={showWorkspaceInspector} /> : view === 'story-board' && novel && storyBoard ? (
          <CanvasStoryBoard key={novel.id + ':' + storyBoard.id} novel={novel}
            page={{id: storyBoard.id, title: storyBoard.title, locked: isDemoWorkspace() || storyBoard.storyBoardPage.locked}}
            zoomId={storyBoard.storyBoardPage.legacyPageId} board={storyBoard.storyBoardPage.storyBoard}
            change={(previous, next) => useKachamak.getState().changePlanningStoryBoard(novel.id, storyBoard.id, {type: 'storyBoard', previous, next})}
            openNote={openProjectNote} treeLabel="Planning" onShowPages={showBrowse}
            toggleLock={isDemoWorkspace() ? undefined : () => useKachamak.getState().changePlanningStoryBoard(novel.id, storyBoard.id, {type: 'lock', locked: !storyBoard.storyBoardPage.locked})}/>
        ) : <>
        {promptBlocks && selected && novel ? <PromptWorkspace key={novel.id+':'+selected.id}
          novel={novel} node={selected} section={selectedSection} blocks={promptBlocks} toolsHost={promptToolsHost}
          onShowTools={()=>{setPromptToolsActive(true);showWorkspaceInspector();}}/> :
        <WorkspaceScrollArea zoom={view==="split"?undefined:canvasZoom}>
          {finance && novel && <FinanceWorkspace key={treeScopeKey} novel={novel} rootId={rootId} selected={selected} list={view==='finance-list'} showInspector={showWorkspaceInspector}/>}
          {view === "corkboard" && <Corkboard section={section} rootId={rootId} />}
          {view==='family' && novel && <FamilyTreeGraph key={treeScopeKey+':'+selected?.id} novel={novel} tree={selected}
            onCreate={()=>useKachamak.getState().addNode('family',rootId??null,'doc','New family tree')} onEdit={openFamilyInspector}/>}
          {view === "timeline" && <TimelineView key={treeScopeKey} section={section} rootId={rootId} toolsHost={timelineToolsHost} toolsPanelOpen={phone ? phoneDetails : rightPanelOpen} onShowTools={showTimelineTools} onRevealNote={id=>{
            setTreeReveal({id,scope:treeScopeKey});
            if(phone)showBrowse();
          }} />}
          {view === "list" && <ListView section={section} rootId={rootId} />}
          {(view === "write" || view === "split" || view === "continuous") && <DocumentOutline title={view === "continuous" && selectedSection !== section ? novel?.title ?? "Manuscript" : selected?.title ?? ""} scopeKey={`${activeNovelId}:${section}:${rootId ?? ""}:${selectedNodeId}:${view}`} pane={view === "split" ? activePane : undefined}>
            {view === "split" && <SplitEditors section={section} />}
            {view === "write" && (selected ? <WriteArea key={selected.id} node={selected} section={selectedSection}/> : <div className="flex flex-col items-center gap-3 p-8 text-center text-sm text-muted-foreground">
              <p>Select a note from the tree to start writing.</p>
              {!focusMode&&<Button type="button" variant="outline" onClick={showBrowse} className="min-h-11 md:hidden">Choose a note</Button>}
            </div>)}
            {view === "continuous" && <ContinuousWriteArea key={`${activeNovelId}:${section}:${rootId??""}`} section={section} rootId={rootId}/>}
          </DocumentOutline>}
        </WorkspaceScrollArea>}

        <WorkspaceStatusBar
          split={view === "split"}
          metrics={!finance && !promptBlocks && <>
            <div className="flex w-4 shrink-0 justify-center">
              <DocumentTarget node={selected} section={selectedSection}/>
            </div>
            <WorkspaceWordCount novel={novel} section={section} selectedSection={selectedSection} selected={selected} view={storedView} rootId={rootId}/>
          </>}
          viewModes={(view==='timeline'?VIEW_BTNS:modes).map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => setView(!finance && view === b.key ? "write" : b.key)}
                aria-pressed={(finance?(view==='finance-list'?'list':'write'):view) === b.key}
                className={`shrink-0 rounded-lg px-1.5 py-1 text-xs transition-colors @[440px]:px-2 @[440px]:text-[13px] ${
                  (finance?(view==='finance-list'?'list':'write'):view) === b.key
                    ? "border border-amber-400/70 bg-amber-400/15 text-amber-300"
                    : "border border-transparent text-zinc-300 hover:text-white"
                }`}
              >
                {b.label}
              </button>
          ))}
          trailingAction={noteInspector && <button type="button" aria-label="Show note inspector" title="Show note inspector"
            aria-expanded={rightPanelOpen && compactCanvas}
            onClick={showWorkspaceInspector} className="hidden shrink-0 rounded p-2 text-muted-foreground hover:bg-muted md:block lg:hidden">
            <PanelRight className="size-4" aria-hidden="true"/>
          </button>}
        />
        </>}
        </div>
        </WorkspaceScrollTop>
      </main>

      {hasInspector && (rightPanelOpen || phoneDetails ? (
        <>
          <Resizer
            key={JSON.stringify([activeNovelId, homePage?'homepage':kanban?'kanban':workspaceTab])}
            side="right" width={rightPanelWidth} onResize={setRightPanelWidth}
          />
          <aside
            data-workspace-chrome
            id={detailsId}
            aria-label={phoneDetails?'Note and workspace details':undefined}
            ref={rightPanelRef}
            style={phone ? undefined : {width: `var(--inspector-drag-width, ${rightPanelWidth}px)`}}
            className={phoneDetails ? `absolute inset-x-0 bottom-0 z-40 flex min-w-0 flex-col border-t border-border bg-background ${promptBlocks?'top-0':'top-10'}`
              : !phone && ((homePage || publish || kanban || view === 'story-board' || workspaceInspector || promptBlocks || noteInspector) && compactCanvas || view==='family' && compactFamily && familySettings || view==='timeline' && compactTimeline) ? "absolute right-0 top-10 bottom-0 z-30 flex max-w-[95vw] flex-col border-l border-border bg-background lg:static lg:z-auto lg:shrink-0" : "hidden min-w-0 shrink-0 flex-col bg-black/20 lg:flex"}
          >
            {phoneDetails && phonePanelHeader('Details')}
            <CtrlZoom panel="right" targetRef={rightPanelRef} />
            {novel && <div className="min-h-0 flex-1">
              <RightPanel timelineTools={view==='timeline'?{host:setTimelineToolsHost, active:timelineToolsActive, setActive:setTimelineToolsActive}:undefined} workspaceInspector={workspaceInspector} publishTools={publish?{host:setCanvasToolsHost,tab:publishInspector,select:setPublishInspector}:undefined} canvas={homePage?{page:homePage,toolsRef:setCanvasToolsHost}:undefined} key={homePage?'canvas:'+novel.id+':'+homeId:novel.id}
                promptTools={promptBlocks?{host:setPromptToolsHost,active:promptToolsActive,setActive:setPromptToolsActive}:undefined}
                novel={novel} node={selected} section={selectedSection} board={kanban} familySettings={familySettings}
                emptyInfo={trash ? <TrashInfo/> : undefined}
                onHide={()=>{
                  if(phone){closePanel();return;}
                  if((homePage || publish || workspaceInspector || promptBlocks || noteInspector) && !window.matchMedia('(min-width:64rem)').matches){setCompactCanvas(false);return;}
                  if(view==='timeline'&&!window.matchMedia('(min-width:64rem)').matches){setCompactTimeline(false);return;}
                  setCompactFamily(false);
                  if(!compactFamily || window.matchMedia('(min-width:64rem)').matches)toggleRightPanel();
                }}
                timelineSettings={!isDemoWorkspace() && selected && (selectedSection==='timeline' || view==='timeline' && selectedSection===section)
                  ? <TimelineEventEditor key={`${novel.id}:${selected.id}:${selected.title}:${JSON.stringify(selected.event)}:${selected.icon}:${JSON.stringify(selected.links)}:${JSON.stringify(novel.timeline?.calendar)}`}
                      embedded start={timelineDefaultStart(novel.sections[selectedSection],selected.id)} novel={novel}
                      calendar={novel.timeline?.calendar??GREGORIAN} current={{node:selected,section:selectedSection}}
                      section={selectedSection} onClose={()=>{}} onSaved={()=>{}}/>
                  : undefined}
              />
            </div>}
            {!trash && !homePage && !publish && !maps && !gallery && (selected ? <NoteMetaBar section={selectedSection} node={selected}/> : <div className="h-10 shrink-0 border-t border-amber-500/25"/>)}
          </aside>
        </>
      ) : (
        // zatvoreni desni panel — uska traka; h-10 red održava donju liniju
        // trake 2 kontinuiranom i kad je panel sakriven
        <div data-workspace-chrome className="hidden w-7 shrink-0 flex-col items-center border-l border-white/10 bg-black/20 lg:flex">
          <div className="flex h-10 w-full shrink-0 items-center justify-center border-b border-white/10">
            <button
              type="button"
              aria-label="Show panel"
              title="Show panel"
              onClick={toggleRightPanel}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
    {phone&&<WorkspacePhoneNavigation panel={phoneBrowse?'browse':phoneDetails?'details':null}
      browse={{id:browseId,label:browseLabel,open:()=>phoneBrowse ? closePanel() : showBrowse()}} browseRef={browseButton}
      details={hasInspector?{id:detailsId,open:()=>phoneDetails ? closePanel() : showWorkspaceInspector()}:undefined} detailsRef={detailsButton}
      modes={standardView?modes:[]} mode={mode} onMode={next=>{closePanel();setView(next);}}
      onSave={isDemoWorkspace()?undefined:()=>requestLinkReview()}/>}
    </div>
  );
}
