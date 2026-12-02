"use client";

import {closestCenter, DndContext, PointerSensor, useSensor, useSensors, type Modifier} from '@dnd-kit/core';
import {horizontalListSortingStrategy, SortableContext, useSortable} from '@dnd-kit/sortable';
import {CSS} from '@dnd-kit/utilities';
import {usePanelZoom} from './CtrlZoom';
import {
  useEffect,
  useRef,
  useState,
  type RefObject,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  ChevronRight,
  Plus,
} from "lucide-react";
import { NoteConnections } from "./NoteConnections";
import { TimelineEventBacklinks } from "./TimelineRelatedNotes";
import { RichEditor } from "./RichEditor";
import {useNoteAppearance} from "./PageSurface";
import {noteTypography} from "@/lib/kachamak/page-format";
import { useKachamak } from "@/lib/kachamak/store";
import { finishTimelineAdd, usesTimelineDialog, useTimelineAddRequest } from "@/lib/kachamak/timeline-actions";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type {HomePageEntry} from '@/lib/kachamak/homepage';
import type {GalleryImage} from '@/lib/kachamak/project-image';
import { selectedInspectorTab, type InspectorTabAction } from "@/lib/kachamak/inspector-tabs";
import { changeNoteInspectorTab, useNoteInspectorSettings } from "@/lib/kachamak/note-inspector-settings";
import {saveZoomSetting, useZoomSetting} from '@/lib/kachamak/workspace-zoom';
import {isDemoWorkspace} from '@/lib/kachamak/demo-workspace';
import { INSPECTOR_TABS, type InspectorTabKey, type Novel, type NoteNode, type SectionKey } from "@/lib/kachamak/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";

/* vodoravni razdelnik Info taba — vuče se gore/dole i menja koliko visine
   uzima Synopsis spram Notes (arhitektura §11); granice čuva store setter */
function SynopsisResizer({
  boxRef,
  ratio,
  onDrag,
}: {
  boxRef: RefObject<HTMLDivElement | null>;
  ratio: number;
  onDrag: (next: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const pointer = useRef<{ id: number; y: number; ratio: number } | null>(null);

  useEffect(() => {
    if (!dragging) return;
    const style = document.body.style;
    const { cursor, userSelect } = style;
    style.cursor = "row-resize";
    style.userSelect = "none";
    return () => {
      style.cursor = cursor;
      style.userSelect = userSelect;
    };
  }, [dragging]);

  const endDrag = ({ pointerId }: { pointerId: number }) => {
    if (pointer.current?.id !== pointerId) return;
    pointer.current = null;
    setDragging(false);
  };

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label="Resize Synopsis and Notes"
      aria-valuemin={15}
      aria-valuemax={85}
      aria-valuenow={Math.round(ratio * 100)}
      tabIndex={0}
      onKeyDown={(e) => {
        const current = useKachamak.getState().infoSynopsisRatio ?? 0.5;
        let next: number;
        switch (e.key) {
          case "ArrowUp": next = current - 0.02; break;
          case "ArrowDown": next = current + 0.02; break;
          case "Home": next = 0.15; break;
          case "End": next = 0.85; break;
          default: return;
        }
        e.preventDefault();
        onDrag(next);
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 || pointer.current) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = { id: e.pointerId, y: e.clientY, ratio };
        setDragging(true);
      }}
      onPointerMove={(e) => {
        const active = pointer.current;
        if (!active || active.id !== e.pointerId) return;
        const box = boxRef.current;
        if (!box || box.clientHeight === 0) return;
        onDrag(active.ratio + (e.clientY - active.y) / box.clientHeight);
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      className={`relative h-px w-full shrink-0 touch-none cursor-row-resize bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 after:absolute after:inset-x-0 after:-bottom-1.5 after:-top-1.5 after:content-[''] after:hover:bg-orange-500/10 ${
        dragging ? "bg-orange-500/70" : "hover:bg-orange-500/40"
      }`}
    />
  );
}

const toolsTab = {key:'tools',label:'Tools'} as const;
const manuscriptTab = {key:'manuscript',label:'Manuscript'} as const;
type RibbonTab = InspectorTabKey | 'tools' | 'manuscript' | 'features' | 'summary' | 'preview';
type RibbonLayout = {order?:RibbonTab[];hidden?:RibbonTab[];selected?:RibbonTab};
type WorkspaceInspector = {
  label: string;
  tabs: readonly {key: RibbonTab; label: string; content: ReactNode; keepMounted?: boolean}[];
};

const horizontalOnly: Modifier = ({transform})=>({...transform,y:0});

function SortableInspectorTrigger({id,label,className,enabled,onSelect}: {
  id:RibbonTab; label:string; className:string; enabled:boolean; onSelect:()=>void;
}) {
  const {listeners,setNodeRef,transform,transition,isDragging}=useSortable({id,disabled:!enabled});
  return <ContextMenuTrigger asChild>
    <TabsTrigger ref={setNodeRef} value={id} {...listeners}
      className={className+(enabled?' relative cursor-grab select-none active:cursor-grabbing':'')+(isDragging?' z-10 bg-background shadow-lg ring-1 ring-amber-400/40':'')}
      style={enabled?{transform:CSS.Transform.toString(transform),transition}:undefined}
      onMouseDown={event=>{
        // Wait for a click before selecting. A drag must preserve the active tab.
        if(event.button===0&&!event.ctrlKey)event.preventDefault();
      }}
      onClick={event=>{
        if(event.ctrlKey)return;
        event.currentTarget.focus();
        onSelect();
      }}
    >{label}</TabsTrigger>
  </ContextMenuTrigger>;
}

export function RightPanel({
  novel,
  node,
  section,
  onHide,
  timelineSettings,
  timelineTools,
  promptTools,
  familySettings,
  emptyInfo,
  workspaceInspector,
  publishTools,
  canvas,
  board=false,
}: {
  novel: Novel;
  node: NoteNode | null;
  section: SectionKey;
  onHide?: () => void;
  timelineSettings?: ReactNode;
  timelineTools?: {host:(host:HTMLDivElement|null)=>void;active:boolean;setActive:(active:boolean)=>void};
  promptTools?: {host:(host:HTMLDivElement|null)=>void;active:boolean;setActive:(active:boolean)=>void};
  familySettings?: ReactNode;
  emptyInfo?: ReactNode;
  workspaceInspector?: WorkspaceInspector;
  publishTools?: {host:(host:HTMLDivElement|null)=>void;tab:"tools"|"manuscript";select:(tab:"tools"|"manuscript")=>void};
  canvas?: {page:HomePageEntry; toolsRef:(host:HTMLDivElement|null)=>void};
  board?: boolean;
}) {
  const updateNode = useKachamak((s) => s.updateNode);
  const {font,size,spacing}=useNoteAppearance(node);
  const proseStyle=noteTypography(font,size,spacing);
  const rightZoom = usePanelZoom("right");
  const infoRatio = useKachamak((s) => s.infoSynopsisRatio ?? 0.5);
  const setInfoSynopsisRatio = useKachamak((s) => s.setInfoSynopsisRatio);
  const workspace = useKachamak(s => board ? 'kanban' : s.activeTab);
  const {page: canvasPage, toolsRef: canvasToolsRef} = canvas ?? {};
  const {host: timelineHost, active: timelineToolsActive, setActive: setTimelineToolsActive} = timelineTools ?? {};
  const {host: promptHost, active: promptToolsActive, setActive: setPromptToolsActive} = promptTools ?? {};
  const {host: publishHost, tab: publishTab, select: selectPublishTab} = publishTools ?? {};
  const toolsHost = timelineHost ?? promptHost;
  const hasTimelineTools = timelineToolsActive !== undefined;
  const hasPromptTools = promptToolsActive !== undefined;
  const noteToolsActive = timelineToolsActive ?? promptToolsActive;
  const setNoteToolsActive = setTimelineToolsActive ?? setPromptToolsActive;
  const inspectorNoteId = canvasPage || workspaceInspector || publishTab ? undefined : node?.id;
  const settings = useNoteInspectorSettings(novel, workspace, inspectorNoteId);
  const demo=isDemoWorkspace();
  const tabSensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:5}}));
  const localSelection=!!workspaceInspector;
  const localOnly = !!(canvasPage || publishTab || localSelection);
  const layoutKey='draftopus-inspector-ribbon-v1:'+JSON.stringify([novel.id,canvasPage?'canvas':workspace,demo]);
  const savedLayout=useZoomSetting(layoutKey,'tabs');
  let layout:RibbonLayout={};
  try { layout=JSON.parse(savedLayout??'{}')??{}; } catch { /* Use the default order. */ }
  const tabs = workspaceInspector?.tabs ?? (publishTab ? [toolsTab,manuscriptTab] :
    canvasPage ? [INSPECTOR_TABS[0],toolsTab] : [...(hasTimelineTools||hasPromptTools?[toolsTab]:[]),...INSPECTOR_TABS]);
  const byKey=new Map<RibbonTab,{key:RibbonTab;label:string}>(tabs.map(tab=>[tab.key,tab] as const));
  const rememberedOrder=[...new Set([...(Array.isArray(layout.order)?layout.order:[]),...byKey.keys()])];
  const order=rememberedOrder.filter(key=>byKey.has(key));
  const localHidden=Array.isArray(layout.hidden)?layout.hidden:[];
  const usesLocalLayout=(key:RibbonTab)=>localOnly||key==='tools'||key==='manuscript';
  const hidden=(key:RibbonTab)=>usesLocalLayout(key)?localHidden.includes(key):settings.hidden.includes(key as InspectorTabKey);
  const visibleTabs=order.filter(key=>!hidden(key));
  const hiddenTabs=order.filter(hidden);
  const saveLayout=(change:RibbonLayout)=>saveZoomSetting(layoutKey,'tabs',JSON.stringify({order:rememberedOrder,hidden:localHidden,selected:layout.selected,...change}));
  const selectCanvasTab = useKachamak(s=>s.selectCanvasInspectorTab);
  const changeHomepage = useKachamak(s=>s.changeHomepage);
  const info = canvasPage ?? node;
  const writeInfo = (field:'synopsis'|'notes', html:string, images?:GalleryImage[]) => {
    if(canvasPage)changeHomepage(novel.id,{type:'info',field,value:html},canvasPage.id,false,images);
    else if(node)updateNode(section,node.id,{[field]:html},images);
  };
  const preferredTab = workspaceInspector ? layout.selected ?? workspaceInspector.tabs[0].key :
    noteToolsActive ? 'tools' : publishTab ? publishTab : canvasPage ? novel.inspectorByTab?.homepage?.selected ?? 'info' : selectedInspectorTab(settings, workspace) ?? '';
  const activeTab=visibleTabs.includes(preferredTab as RibbonTab)?preferredTab:visibleTabs[0]??'';
  const setInspectorTabHidden = useKachamak(s => s.setInspectorTabHidden);
  const selectInspectorTab = useKachamak(s => s.selectInspectorTab);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const restoringTab = useRef(false);
  const changeTab = (key: InspectorTabKey, action: InspectorTabAction) => {
    if (inspectorNoteId && changeNoteInspectorTab(novel, workspace, inspectorNoteId, key, action)) return;
    if (action === "select") selectInspectorTab(novel.id,key);
    else setInspectorTabHidden(novel.id,key,action === "hide");
  };
  const selectTab=(key:RibbonTab)=>{
    if(selectPublishTab){if(key==='tools'||key==='manuscript')selectPublishTab(key);return;}
    if(canvasPage){if(key==='info'||key==='tools')selectCanvasTab(novel.id,key);return;}
    if(localSelection){if(layout.selected!==key)saveLayout({selected:key});return;}
    if(localOnly)return;
    setNoteToolsActive?.(key==='tools');
    const noteTab=INSPECTOR_TABS.find(tab=>tab.key===key);
    if(noteTab)changeTab(noteTab.key,'select');
  };
  const focusTabs=()=>requestAnimationFrame(()=>toolbarRef.current?.querySelector<HTMLButtonElement>(
    '[role="tab"][aria-selected="true"], button[aria-label="Show hidden inspector tabs"]'
  )?.focus());
  const hideTab=(key:RibbonTab)=>{
    const index=visibleTabs.indexOf(key);
    const next=visibleTabs[index+1]??visibleTabs[index-1];
    if(usesLocalLayout(key))saveLayout({
      hidden:[...localHidden,key],
      ...(localSelection&&activeTab===key?{selected:next}:{}),
    });
    else changeTab(key as InspectorTabKey,'hide');
    if(!localSelection&&activeTab===key&&next)selectTab(next);
    focusTabs();
  };
  const moveTab=(key:RibbonTab,target:RibbonTab)=>{
    if(key===target||!visibleTabs.includes(key)||!visibleTabs.includes(target))return;
    const reordered=[...rememberedOrder], from=reordered.indexOf(key), to=reordered.indexOf(target);
    reordered.splice(from,1);
    reordered.splice(to,0,key);
    saveLayout({order:reordered});
  };
  const activeNovelId = useKachamak((s) => s.activeNovelId);
  const addRequest = useTimelineAddRequest();
  const hasTimelineSettings = !!timelineSettings;
  const detailsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!hasTimelineSettings || !addRequest || addRequest.novelId !== activeNovelId || addRequest.section !== section
      || addRequest.noteId !== node?.id || usesTimelineDialog()) return;
    if(activeTab!=='details'){
      setTimelineToolsActive?.(false);
      if (!changeNoteInspectorTab(novel, workspace, addRequest.noteId, 'details', 'select')) selectInspectorTab(novel.id, 'details');
      return;
    }
    detailsRef.current?.querySelector('[aria-label="Timeline block"]')?.scrollIntoView?.({block:"nearest"});
    finishTimelineAdd(addRequest);
  }, [addRequest, activeNovelId, activeTab, hasTimelineSettings, node?.id, section, novel, workspace, selectInspectorTab, setTimelineToolsActive]);


  /* Info razdelnik — meri se nad kontejnerom oba polja (vidi SynopsisResizer) */
  const infoBoxRef = useRef<HTMLDivElement | null>(null);

  // The context-menu trigger shares this button's data-state. aria-selected belongs to the tab.
  const tabCls =
    "h-8 flex-none rounded-md border border-transparent bg-transparent px-3 text-sm font-normal text-muted-foreground shadow-none transition-colors aria-selected:border-[#ad7e2e]/70 aria-selected:bg-[#3a2c18] aria-selected:text-[#fbe4a6] dark:aria-selected:text-[#fbe4a6]";

  return (
    <Tabs value={activeTab} onValueChange={value=>selectTab(value as RibbonTab)} className="flex h-full flex-col gap-0">
      {/* traka 2 (desno) — ista donja linija kao header stabla i editor toolbar;
          „Hide panel“ skroz desno u istom redu, ne zalepljen uz tabove */}
      <div ref={toolbarRef} className="flex h-10 min-w-0 shrink-0 items-center gap-1 border-b border-white/10 px-2">
        <DndContext key={layoutKey} sensors={tabSensors} collisionDetection={closestCenter}
          modifiers={[horizontalOnly]} onDragEnd={({active,over})=>{
            if(over)moveTab(active.id as RibbonTab,over.id as RibbonTab);
          }}>
          <TabsList aria-label={workspaceInspector?.label ?? (publishTab?"Publish inspector":canvasPage?"Canvas inspector":hasTimelineTools?"Timeline inspector":hasPromptTools?"Prompt inspector":"Note inspector")} className={"h-auto min-w-0 justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0 "+(visibleTabs.length>3?"[&>[role=tab]]:px-2 [&>[role=tab]]:text-xs":"")}>
            <SortableContext items={visibleTabs} strategy={horizontalListSortingStrategy}>
              {visibleTabs.map((key,index)=>{
                const label=byKey.get(key)!.label;
                if(demo)return <TabsTrigger key={key} value={key} className={tabCls}>{label}</TabsTrigger>;
                const left=visibleTabs[index-1],right=visibleTabs[index+1];
                return <ContextMenu key={key}>
                  <SortableInspectorTrigger id={key} label={label} enabled={visibleTabs.length>1} onSelect={()=>selectTab(key)} className={tabCls}/>
                  <ContextMenuContent aria-label={label+' tab actions'}>
                    <ContextMenuItem onSelect={()=>hideTab(key)}>Hide tab</ContextMenuItem>
                    <ContextMenuItem disabled={!left} onSelect={()=>moveTab(key,left)}>Move left</ContextMenuItem>
                    <ContextMenuItem disabled={!right} onSelect={()=>moveTab(key,right)}>Move right</ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>;
              })}
            </SortableContext>
          </TabsList>
        </DndContext>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button type="button" disabled={!hiddenTabs.length||demo} aria-label="Show hidden inspector tabs" title={hiddenTabs.length?'Show hidden tabs':'All tabs are visible'} className="shrink-0 rounded p-1 text-muted-foreground hover:bg-white/10 disabled:opacity-40"><Plus className="size-4"/></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" aria-label="Hidden inspector tabs" onCloseAutoFocus={event=>{
            if(!restoringTab.current)return;
            restoringTab.current=false;
            event.preventDefault();
            focusTabs();
          }}>
            {hiddenTabs.map(key=><DropdownMenuItem key={key} onSelect={()=>{
              restoringTab.current=true;
              if(usesLocalLayout(key))saveLayout({hidden:localHidden.filter(tab=>tab!==key),...(localSelection?{selected:key}:{})});
              else changeTab(key as InspectorTabKey,'show');
              if(!localSelection)selectTab(key);
            }}>Show {byKey.get(key)!.label}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        {onHide && (
          <button
            type="button"
            aria-label="Hide panel"
            title="Hide panel"
            onClick={onHide}
            className="ml-auto shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* zoom desnog panela (Ctrl + skrol) — samo sadržina; red tabova (traka 2)
          i NoteMetaBar na dnu ostaju istih visina, linije ostaju poravnate */}
      <div
        className="min-h-0 flex-1 overflow-y-auto kachamak-scroll p-3"
        style={{ zoom: rightZoom }}
      >
        {!activeTab&&<p className="text-xs text-muted-foreground">Use + to show an inspector tab.</p>}
        {workspaceInspector ? workspaceInspector.tabs.map(tab=>
          <TabsContent key={tab.key} value={tab.key} forceMount={tab.keepMounted?true:undefined}
            hidden={activeTab!==tab.key} className="mt-0 data-[state=inactive]:hidden">{tab.content}</TabsContent>
        ) : <>
        {/* Info — Synopsis i Notes vertikalno; razdelnik između njih se vuče
            (arhitektura §11), svako polje skroluje svoj sadržaj nezavisno */}
        {info && <TabsContent value="info" className="mt-0 h-full">
          <div key={info.id} ref={infoBoxRef} data-inspector-prose={info.id}
            data-link-source-id={canvasPage ? undefined : info.id} className="flex h-full min-h-0 flex-col">
            <div
              className="flex min-h-0 shrink-0 flex-col"
              style={{ height: `${infoRatio * 100}%` }}
            >
              <Label className="shrink-0 text-xs text-muted-foreground">
                Synopsis
              </Label>
              <div style={proseStyle} className="note-prose mt-1 min-h-0 flex-1 overflow-y-auto kachamak-scroll rounded-lg border border-white/10 bg-black/20 p-2.5">
                <RichEditor
                  ariaLabel="Synopsis" html={info.synopsis??''}
                  onChange={(html,images)=>writeInfo('synopsis',html,images)}
                  placeholder="Write here..."
                />
              </div>
            </div>

            <SynopsisResizer
              boxRef={infoBoxRef}
              ratio={infoRatio}
              onDrag={setInfoSynopsisRatio}
            />

            <div className="flex min-h-0 flex-1 flex-col pt-2">
              <Label className="shrink-0 text-xs text-muted-foreground">
                Notes
              </Label>
              <div style={proseStyle} className="note-prose mt-1 min-h-0 flex-1 overflow-y-auto kachamak-scroll rounded-lg border border-white/10 bg-black/20 p-2.5">
                <RichEditor
                  ariaLabel="Notes" html={info.notes??''}
                  onChange={(html,images)=>writeInfo('notes',html,images)}
                  placeholder="Write here..."
                />
              </div>
            </div>
          </div>
        </TabsContent>}
        {(hasTimelineTools||hasPromptTools) && <TabsContent value="tools" forceMount hidden={activeTab!=='tools'} className="mt-0 data-[state=inactive]:hidden"><div ref={toolsHost}/></TabsContent>}
        {publishTab && <TabsContent value={publishTab} className="mt-0"><div ref={publishHost}/></TabsContent>}
        {canvasPage && <TabsContent value="tools" className="mt-0"><div ref={canvasToolsRef}/></TabsContent>}

        {node && <>
        {/* Details — postojeće veze, aliasi i podaci note
            (arhitektura §11); osnovni podaci note ostaju ispod */}
        <TabsContent ref={detailsRef} value="details" forceMount={timelineSettings?true:undefined} hidden={activeTab!=='details'} className="mt-0 h-full min-h-0 flex-col gap-1 data-[state=active]:flex data-[state=inactive]:hidden">
          <NoteConnections node={node} section={section} mode="details" timelineSettings={timelineSettings}/>

          {(section==='binder' || section==='codex') && <TimelineEventBacklinks novel={novel} noteId={node.id}/>}
          <dl className="mt-auto shrink-0 space-y-2 rounded-lg border border-white/10 bg-black/20 p-3 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground flex items-center gap-1">
                <CalendarDays className="h-3 w-3" /> Created
              </dt>
              <dd>{new Date(node.createdAt).toLocaleDateString()}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground flex items-center gap-1">
                <CalendarDays className="h-3 w-3" /> Updated
              </dt>
              <dd>{new Date(node.updatedAt).toLocaleDateString()}</dd>
            </div>

          </dl>
        </TabsContent>

        <TabsContent value="mentions" className="mt-0">
          <NoteConnections node={node} section={section} mode="mentions" />
        </TabsContent>
        </>}
        {!publishTab && !info && activeTab && activeTab!=='family' && activeTab!=='tools' && <TabsContent value={activeTab} className="mt-0 text-xs text-muted-foreground">{activeTab==='info' && emptyInfo ? emptyInfo : <>Select a note to see its {activeTab==='info'?'synopsis and notes':activeTab}.</>}</TabsContent>}
        {!canvasPage && <TabsContent value="family" forceMount={familySettings?true:undefined} hidden={activeTab!=='family'} className="mt-0 data-[state=inactive]:hidden">
          {familySettings ?? <p className="text-xs text-muted-foreground">Select a Family Tree note to edit its members and relationships.</p>}
        </TabsContent>}
        </>}
      </div>
    </Tabs>
  );
}
