'use client';
import { createElement, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  BookOpen, BookUp, CalendarRange, Check, ChevronDown, FolderOpen, Images, LibraryBig, Map as MapIcon,
  MessageSquareQuote, Network, NotebookPen, PanelsTopLeft, Plus, Telescope, Trash2, Wallet, type LucideIcon,
} from 'lucide-react';
import { useKachamak } from '@/lib/kachamak/store';
import { type Novel, type TabKey, type WorkspaceTabKey } from '@/lib/kachamak/types';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import {ContextMenu,ContextMenuTrigger,ContextMenuContent,ContextMenuItem} from '@/components/ui/context-menu';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';
import {DndContext,closestCenter,PointerSensor,KeyboardSensor,useSensors,useSensor,type Modifier} from '@dnd-kit/core';
import {SortableContext,useSortable,horizontalListSortingStrategy,sortableKeyboardCoordinates} from '@dnd-kit/sortable';
import {CSS} from '@dnd-kit/utilities';
import {clearMapVisit} from '@/lib/kachamak/map-navigation';
import {findNode} from '@/lib/kachamak/utils';
import {workspaceTabs,visibleTabLocation,workspaceTabNameTaken,type WorkspaceTab} from '@/lib/kachamak/workspace-tabs';
import {iconByName} from '@/lib/kachamak/icons';
import {CloneWorkspaceTabDialog} from './CloneWorkspaceTabDialog';
import {isDemoWorkspace} from '@/lib/kachamak/demo-workspace';
import {usePhoneWorkspace} from '@/lib/kachamak/use-phone-workspace';

type TabIconStyle = {icon: LucideIcon; dark: string; light: string};
const tabStyles: Partial<Record<TabKey, TabIconStyle>> = {
  binder:    {icon: BookOpen,          dark: '#efc06c', light: '#875300'},
  codex:     {icon: LibraryBig,        dark: '#5bd2be', light: '#096b5f'},
  planning:  {icon: NotebookPen,      dark: '#f7ab7c', light: '#a44920'},
  research:  {icon: Telescope,        dark: '#a0aafa', light: '#4e55a1'},
  templates: {icon: PanelsTopLeft,    dark: '#c7a6f3', light: '#783da1'},
  prompts:   {icon: MessageSquareQuote, dark: '#f2a2c0', light: '#9e3367'},
  timeline:  {icon: CalendarRange,    dark: '#77b8fa', light: '#1e63a2'},
  family:    {icon: Network,          dark: '#dc9be3', light: '#893e91'},
  maps:      {icon: MapIcon,          dark: '#83d1a0', light: '#2b7150'},
  publish:   {icon: BookUp,           dark: '#f78a76', light: '#a63728'},
  finance:   {icon: Wallet,           dark: '#bfd37d', light: '#536721'},
  gallery:   {icon: Images,           dark: '#66cbdf', light: '#146b80'},
  trash:     {icon: Trash2,           dark: '#fb8194', light: '#a42b45'},
};
const folderStyle: TabIconStyle = {icon: FolderOpen, dark: '#dcb272', light: '#80551c'};

export function WorkspaceTabIcon({tab, compact=false}: {
  tab: Pick<WorkspaceTab, 'key' | 'icon' | 'color'>;
  compact?: boolean;
}) {
  const {icon, dark, light} = tabStyles[tab.key] ?? folderStyle;
  const Icon = iconByName(tab.icon) ?? icon;
  const props = {
    'aria-hidden': true,
    className: `workspace-tab-icon ${compact ? 'size-3.5' : 'size-6'}`,
    style: {
      '--workspace-tab-dark': tab.color || dark,
      '--workspace-tab-light': tab.color || light,
    } as CSSProperties,
  };
  return createElement(Icon, props);
}

const horizontalOnly:Modifier=({transform})=>({...transform,y:0});
function SortableWorkspaceTab({tab,active,onOpen,onHide,onDelete,onClone}:{tab:WorkspaceTab;active:boolean;onOpen:()=>void;onHide:()=>void;onDelete:()=>void;onClone?:()=>void}) {
  const {attributes,listeners,setNodeRef,transform,transition,isDragging}=useSortable({id:tab.key});
  const button=<button ref={setNodeRef} {...attributes} {...listeners} type="button" onClick={onOpen} aria-current={active?'page':undefined} title={tab.label} style={{transform:CSS.Transform.toString(transform),transition,position:'relative',zIndex:isDragging?10:undefined}} className={`workspace-ribbon-tile cursor-grab touch-none select-none active:cursor-grabbing ${isDragging?'bg-background shadow-lg ring-1 ring-amber-400/40':''}`}><WorkspaceTabIcon tab={tab}/><span className="max-w-full truncate" style={{color:tab.color || undefined}}>{tab.label}</span></button>;
  const canDelete = tab.key.startsWith('note:');
  return <ContextMenu modal={false}><ContextMenuTrigger asChild>{button}</ContextMenuTrigger>
    <ContextMenuContent aria-label={`${tab.label} tab actions`} className="min-w-36 border-white/15 bg-[#1b1b1b]">
      <ContextMenuItem onSelect={onHide}>Hide tab</ContextMenuItem>
      {onClone && <ContextMenuItem onSelect={onClone}>Clone to project</ContextMenuItem>}
      {canDelete && <ContextMenuItem variant="destructive" onSelect={onDelete}>Delete</ContextMenuItem>}
    </ContextMenuContent>
  </ContextMenu>;
}

export function useOpenWorkspaceTab(novel: Novel | undefined) {
  const setTab=useKachamak(s=>s.setTab);
  const view=useKachamak(s=>s.view), setView=useKachamak(s=>s.setView);
  const inGallery=useKachamak(s=>s.activeTab==='gallery'||s.activeTab==='finance'||s.activeTab==='publish'||s.activeTab==='maps');
  const specialView=inGallery||view==='timeline'||view==='family'||view==='homepage';
  const lastNoteView=useRef(specialView?'write':view);
  useEffect(()=>{if(!specialView)lastNoteView.current=view;},[view,specialView]);
  return (key:TabKey)=>{
    if(!novel)return;
    const node = key.startsWith('note:') ? findNode(novel.sections.planning, key.slice(5)) : null;
    if (key === 'planning' && view === 'homepage' && useKachamak.getState().activeTab === 'planning') return;
    if (key === 'kanban' || node?.kanban || node?.storyBoardPage) {
      setTab(key);
      return;
    }
    if (key === 'maps') {
      clearMapVisit(novel.id);
      const state = useKachamak.getState(), roots = novel.sections[key] ?? [];
      const current = state.selectedNodeId ? findNode(roots, state.selectedNodeId) : null;
      setTab(key); setView('write'); state.select(current?.id ?? roots.find(n => !n.hidden)?.id ?? null);
      return;
    }
    if(key==='publish'){setTab(key);setView('write');useKachamak.getState().select(null);return;}
    if(key==='finance'){setTab(key);setView('write');useKachamak.getState().select(null);return;}
    if(key==='gallery'){setTab(key);setView('write');return;}
    if(key==='family'){
      const state=useKachamak.getState(), roots=novel.sections.family;
      const tree=state.selectedNodeId && findNode(roots,state.selectedNodeId);
      setTab(key);setView('family');state.select(tree ? tree.id : roots.find(n=>!n.hidden)?.id??null);
      return;
    }
    if(key==='timeline'){setTab('timeline');setView('timeline');useKachamak.setState({selectedNodeId:null});return;}
    const nextView=specialView?lastNoteView.current:view;
    if(specialView)setView(nextView);
    setTab(key);
    if(nextView==='continuous'&&key!=='trash')useKachamak.setState({selectedNodeId:null});
  };
}

export function WorkspaceTabs({novel,openTab}:{novel:Novel;openTab:(key:TabKey)=>void}) {
  const active=useKachamak(s=>s.activeTab), view=useKachamak(s=>s.view), closeTab=useKachamak(s=>s.closeTab);
  const phone=usePhoneWorkspace();
  const ribbon=useRef<HTMLElement>(null);
  useEffect(()=>{
    // A restored or newly revealed tab may start beyond the visible ribbon.
    const nav=ribbon.current;
    const current=nav?.querySelector<HTMLElement>('button[aria-current="page"]');
    if(!nav || !current)return;
    const reveal = (tab: DOMRectReadOnly, viewport: DOMRectReadOnly) => {
      if (tab.right > viewport.right) nav.scrollLeft += tab.right - viewport.right;
      else if (tab.left < viewport.left) nav.scrollLeft += tab.left - viewport.left;
    };
    if (typeof IntersectionObserver === 'undefined') {
      reveal(current.getBoundingClientRect(), nav.getBoundingClientRect());
      return;
    }
    // Reuse the browser's layout result instead of forcing layout while the new tab mounts.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.rootBounds) reveal(entry.boundingClientRect, entry.rootBounds);
      observer.disconnect();
    }, { root: nav });
    observer.observe(current);
    return () => observer.disconnect();
  },[active,view,novel.id,phone]);
  const [name,setName]=useState(''), [open,setOpen]=useState(false), [nameError,setNameError]=useState('');
  const [sectionsOpen,setSectionsOpen]=useState(false);
  if(!phone && sectionsOpen)setSectionsOpen(false);
  if(phone && open)setOpen(false);
  const demo=isDemoWorkspace();
  const [pendingDelete,setPendingDelete]=useState<{key:TabKey;label:string;projectId:string}|null>(null);
  const [pendingClone,setPendingClone]=useState<{key:WorkspaceTabKey;label:string;color?:string;projectId:string}|null>(null);
  const [dialogProject,setDialogProject]=useState(novel.id);
  if(dialogProject!==novel.id){setDialogProject(novel.id);setPendingDelete(null);setPendingClone(null);}
  useEffect(()=>{
    const current=useKachamak.getState();
    if(current.activeNovelId!==novel.id || !current.novels.includes(novel))return;
    const location=visibleTabLocation(novel,current.activeTab,current.view);
    if(location)useKachamak.setState(location);
  },[novel,active,view]);
  const tabs=workspaceTabs(novel), hiddenTabs=workspaceTabs(novel,true);
  const trashTab: WorkspaceTab = {key:'trash', label:'Trash'};
  const selectedTab = active==='trash' ? trashTab
    : tabs.find(tab=>tab.key===active) ?? tabs[0] ?? hiddenTabs.find(tab=>tab.key===active) ?? {key:active,label:'Workspace'};
  const closeTabPicker=()=>{setOpen(false);setSectionsOpen(false);};
  const tabLabel=(id:unknown)=>tabs.find(tab=>tab.key===id)?.label??'tab';
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:5}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates,keyboardCodes:{start:['Space'],cancel:['Escape'],end:['Space']}}));
  const tabManagement = <>
      <form className="space-y-2" onSubmit={event=>{
        event.preventDefault();
        const title=name.trim(), state=useKachamak.getState();
        const book=state.novels.find(book=>book.id===novel.id&&book.id===state.activeNovelId);
        if(!title||!book)return;
        if(workspaceTabNameTaken(book,title)){setNameError('A tab with this name already exists.');return;}
        const id=state.addNode('binder',null,'doc',title);
        if(!id)return;
        state.updateNode('binder',id,{icon:'folder'});
        state.openNoteTab(id);
        state.select(id);
        state.setRenamingNode(null);
        setName('');setNameError('');closeTabPicker();
      }}>
        <div className="flex gap-2">
          <input aria-label="New folder tab name" aria-invalid={!!nameError} maxLength={500} placeholder="Research, World, Marketing…" value={name}
            onChange={event=>{setName(event.target.value);setNameError('');}}
            className="min-w-0 flex-1 rounded border border-border bg-background px-2 py-1.5 text-base md:text-xs"/>
          <button className="rounded bg-amber-400 px-2 text-xs text-black">Create</button>
        </div>
        {nameError&&<p role="alert" className="text-xs text-red-300">{nameError}</p>}
      </form>
      {hiddenTabs.length>0&&<div aria-label="Hidden tabs" className="mt-3 max-h-60 overflow-y-auto border-t border-white/10 pt-2">
        {hiddenTabs.map(tab=><button type="button" key={tab.key} className="flex min-h-11 w-full items-center gap-2 rounded p-2 text-left text-sm hover:bg-muted md:min-h-0 md:text-xs" onClick={()=>{
          openTab(tab.key);
          if(tab.key==='publish')useKachamak.getState().installPublishStyles(novel.id);
          closeTabPicker();
        }}><WorkspaceTabIcon tab={tab} compact/>Show <span style={{color:tab.color || undefined}}>{tab.label}</span></button>)}
      </div>}
  </>;
  return <>
    {phone && <div className="flex min-w-0 flex-1 items-center px-1 md:hidden">
      <Popover open={sectionsOpen} onOpenChange={setSectionsOpen} modal>
        <PopoverTrigger asChild>
          <button type="button" aria-label={`Switch section, ${selectedTab.label}`} className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-muted">
            <WorkspaceTabIcon tab={selectedTab} compact/>
            <span className="min-w-0 truncate">{selectedTab.label}</span>
            <ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 text-muted-foreground"/>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="max-h-[min(65dvh,var(--radix-popover-content-available-height))] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain p-2 md:hidden">
          <nav aria-label="Workspace sections" className="space-y-0.5">
            {[...tabs,...(demo?[]:[trashTab])].map(tab=><button key={tab.key} type="button"
              onClick={()=>{openTab(tab.key);setSectionsOpen(false);}} aria-current={tab.key===active?'page':undefined}
              className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted aria-[current=page]:bg-amber-400/15">
              <WorkspaceTabIcon tab={tab} compact/>
              <span className="min-w-0 break-words">{tab.label}</span>
              {tab.key===active&&<Check className="ml-auto size-4 shrink-0" aria-hidden="true"/>}
            </button>)}
          </nav>
          {!demo&&<details className="mt-2 border-t border-border px-1 pt-1">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Manage tabs</summary>
            {tabManagement}
          </details>}
        </PopoverContent>
      </Popover>
    </div>}
    {!phone && <nav ref={ribbon} aria-label="Workspace sections" className="workspace-ribbon">
    <div className="workspace-ribbon-grid">
    {demo ? tabs.map(tab=><button key={tab.key} type="button" className="workspace-ribbon-tile" title={tab.label} aria-current={active===tab.key?'page':undefined} onClick={()=>openTab(tab.key)}><WorkspaceTabIcon tab={tab}/><span className="max-w-full truncate" style={{color:tab.color || undefined}}>{tab.label}</span></button>)
      : <DndContext key={novel.id} sensors={sensors} collisionDetection={closestCenter} modifiers={[horizontalOnly]} onDragEnd={({active,over})=>{if(over&&active.id!==over.id)useKachamak.getState().moveWorkspaceTab(novel.id,active.id as TabKey,over.id as TabKey);}} accessibility={{screenReaderInstructions:{draggable:'Press Space to move a tab, Left or Right to choose a position, Space to drop, or Escape to cancel.'},announcements:{onDragStart:({active})=>`Moving ${tabLabel(active.id)}.`,onDragOver:({active,over})=>over?`${tabLabel(active.id)} over ${tabLabel(over.id)}.`:undefined,onDragEnd:({active,over})=>over?`Moved ${tabLabel(active.id)}.`:'Tab order unchanged.',onDragCancel:()=> 'Tab move cancelled.'}}}>
      <SortableContext items={tabs.map(tab=>tab.key)} strategy={horizontalListSortingStrategy}>
        {tabs.map(tab=><SortableWorkspaceTab key={tab.key} tab={tab} active={active===tab.key} onOpen={()=>openTab(tab.key)} onHide={()=>useKachamak.getState().hideTab(novel.id,tab.key)} onDelete={()=>setPendingDelete({...tab,projectId:novel.id})} onClone={()=>setPendingClone({...tab,projectId:novel.id})}/>)}
      </SortableContext>
    </DndContext>}
    </div>
    {!demo && <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><button aria-label="Open workspace tab" title="Open workspace tab" className="shrink-0 rounded p-1.5 text-muted-foreground hover:bg-white/10"><Plus className="h-4 w-4"/></button></PopoverTrigger><PopoverContent align="start" className="hidden w-72 border-white/15 bg-[#1b1b1b] p-3 md:block">
      <p className="mb-2 text-sm font-medium">Your workspace</p>
      {tabManagement}
    </PopoverContent></Popover>}
  </nav>}
    {pendingClone?.projectId===novel.id && <CloneWorkspaceTabDialog sourceId={novel.id} tab={pendingClone} onClose={()=>setPendingClone(null)}/>}
    <AlertDialog open={!!pendingDelete} onOpenChange={value=>{if(!value)setPendingDelete(null);}}><AlertDialogContent className="border-white/15 bg-[#1b1b1b]"><AlertDialogHeader><AlertDialogTitle>Delete {pendingDelete?.label} tab?</AlertDialogTitle><AlertDialogDescription>This removes only the tab from your workspace. All notes and folders stay saved in your project. Reopen it from the note menu using Open as tab.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-red-600 text-white hover:bg-red-500" onClick={()=>{if(pendingDelete&&useKachamak.getState().activeNovelId===pendingDelete.projectId)closeTab(pendingDelete.key);setPendingDelete(null);}}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
