"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, EyeOff, LockKeyhole, Minimize2, UserRound } from "lucide-react";
import { AutoLinkReview, requestLinkReview } from "./AutoLinkReview";
import { inspectorOpen, inspectorWidth } from "@/lib/kachamak/inspector-tabs";
import { resetZoomUnderPointer } from "@/lib/kachamak/workspace-zoom";
import { usePhoneWorkspaceViewport } from "@/lib/kachamak/use-phone-workspace-viewport";
import { useKachamak } from "@/lib/kachamak/store";
import { TABS, type SectionKey } from "@/lib/kachamak/types";
import { WorkspaceBrand } from "./WorkspaceBrand";
import { activeWritingEditor } from "./WorkspaceNavigation";
import { PageFormatMenu } from "./PageFormatMenu";
import { useOpenWorkspaceTab, WorkspaceTabIcon, WorkspaceTabs } from "./WorkspaceTabs";
import { findNodeInNovel } from "@/lib/kachamak/utils";
import { selectedPlanningNote } from "@/lib/kachamak/planning-kanban";
import { isPlanningBoard } from "@/lib/kachamak/planning-story-boards";
import { NoteLinkDialog } from "./NoteLinkDialog";
import { NotesSection } from "./NotesSection";

import { AccountMenu } from "./AccountMenu";
import { isDemoWorkspace, lockDemoControls } from "@/lib/kachamak/demo-workspace";



/* ---------- project search (top bar, left panel zone) ---------- */

/* ---------- workspace ---------- */

export function Workspace() {
  usePhoneWorkspaceViewport();
  const demo = isDemoWorkspace();
  useEffect(()=>demo ? lockDemoControls() : undefined,[demo]);
  const novels = useKachamak((s) => s.novels);
  const activeNovelId = useKachamak((s) => s.activeNovelId);
  const activeTab = useKachamak((s) => s.activeTab);
  const setTab = useKachamak((s) => s.setTab);
  const [searchShortcut,setSearchShortcut]=useState(false);
  useEffect(()=>{
    const keyboard=(event:KeyboardEvent)=>{
      if(!(event.ctrlKey||event.metaKey))return;
      if(event.key.toLowerCase()==='s'&&!event.altKey&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(!demo&&!event.repeat)requestLinkReview();}
      if(event.shiftKey && !event.altKey && event.key.toLowerCase()==='f' && !event.defaultPrevented
        && !document.querySelector('[role="dialog"],[role="alertdialog"]')){
        event.preventDefault();
        flushSync(()=>setSearchShortcut(true));
        const search=document.querySelector<HTMLInputElement>('[data-project-search]');
        search?.focus();
        search?.select();
      }
    };
    window.addEventListener('keydown', resetZoomUnderPointer, true);
    document.addEventListener('keydown', keyboard);
    return () => {
      window.removeEventListener('keydown', resetZoomUnderPointer, true);
      document.removeEventListener('keydown', keyboard);
    };
  },[demo]);
  const setTreeScope = useKachamak((s) => s.setTreeScope);
  useEffect(()=>{if(useKachamak.getState().treeScope!=="all")setTreeScope("all");},[setTreeScope]);
  const leftPanelOpen = useKachamak((s) => s.leftPanelOpen);
  const toggleLeftPanel = useKachamak((s) => s.toggleLeftPanel);
  const rightPanelOpen = useKachamak(inspectorOpen);
  const leftPanelWidth = useKachamak((s) => s.leftPanelWidth);
  const rightPanelWidth = useKachamak(inspectorWidth);

  const [focusMode,setFocusMode]=useState(false);
  const [focusProject,setFocusProject]=useState(activeNovelId);
  if(focusProject!==activeNovelId){setFocusProject(activeNovelId);setFocusMode(false);}
  useEffect(()=>{
    if(!focusMode)return;
    const exit=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('[role="dialog"]'))setFocusMode(false);};
    document.addEventListener('keydown',exit);return()=>document.removeEventListener('keydown',exit);
  },[focusMode]);
  const enterFocus=()=>{
    const editor=activeWritingEditor();
    const selection=window.getSelection(),range=selection?.rangeCount?selection.getRangeAt(0).cloneRange():null;
    setFocusMode(true);
    if(editor){editor.focus({preventScroll:true});if(range&&editor.contains(range.startContainer)&&editor.contains(range.endContainer)){selection?.removeAllRanges();selection?.addRange(range);}}
  };

  const novel = novels.find((n) => n.id === activeNovelId);
  const pageView = useKachamak(s=>s.view);
  const boardOpen = useKachamak(s => isPlanningBoard(selectedPlanningNote(s)));
  const galleryOpen = activeTab==='gallery' && pageView!=='homepage';
  const trashOpen = activeTab==='trash' && pageView!=='homepage';

  const openTab = useOpenWorkspaceTab(novel);
  const folder = novel && activeTab.startsWith('note:') ? findNodeInNovel(novel,activeTab.slice(5)) : null;
  const formatTab = pageView==='homepage'?'homepage':activeTab;
  const formatLabel = formatTab==='homepage'?'Canvas':folder?.node.title??TABS.find(tab=>tab.key===activeTab)?.label??'Untitled tab';
  useEffect(() => { if(activeTab.startsWith('note:') && !folder) setTab('binder'); }, [activeTab,folder,setTab]);
  if (!novel) return null;

  return (
    <div data-workspace data-demo-workspace={demo || undefined} data-focus-mode={focusMode} onBlur={event=>{
      if(event.target instanceof HTMLInputElement && event.target.hasAttribute('data-project-search'))setSearchShortcut(false);
    }} className="flex h-dvh flex-col bg-[#0d0d0d] text-foreground">
      {focusMode&&<button type="button" aria-label="Exit focus" title="Exit focus (Esc)" onMouseDown={event=>event.preventDefault()} onClick={()=>setFocusMode(false)} className="absolute right-4 top-4 z-40 flex min-h-11 items-center gap-2 rounded-md border border-border bg-background/90 px-3 py-2 text-xs text-muted-foreground shadow transition-opacity md:fixed md:min-h-0 md:opacity-30 md:hover:opacity-100 md:focus:opacity-100"><Minimize2 className="h-4 w-4"/>Exit focus <span className="hidden md:inline">· Esc</span></button>}
      {/* top bar — ONE strip, identical on every tab: home + search over the left
          panel, then the section tabs (all in one row), then the shared actions
          aligned with the right edge. Together with the strip below it (panel
          headers + editor toolbar) the top of the app has TWO tracks. The vertical
          dividers line up with the panel edges below and run to the very top
          (the +1 covers the 1px resizer column so the lines are never bent) */}
      <header className="flex min-w-0 shrink-0 flex-wrap items-stretch border-b border-white/10 max-md:min-h-12 max-md:flex-nowrap xl:h-16 xl:flex-nowrap">
        {/* Static program branding above the navigation row. */}
        <div
          className={`workspace-brand-zone @container flex shrink-0 items-center gap-1 sm:gap-1.5 overflow-hidden md:max-xl:h-10 md:max-xl:max-w-[min(50%,calc(100%_-_11.5rem))] border-r border-white/10 bg-black/20 ${leftPanelOpen?"px-1 sm:pl-3":"px-0"}`}
          style={{ "--workspace-brand-width": `${leftPanelOpen ? leftPanelWidth + 1 : 28}px` } as CSSProperties}
        >
          {demo ? <a aria-label="My Account" className="grid size-full place-items-center text-xs font-medium" href="/account"><UserRound className="size-5 md:hidden" aria-hidden="true"/><span className="hidden md:inline">My Account</span></a> : <WorkspaceBrand compact={!leftPanelOpen} />}
          {leftPanelOpen&&<button type="button" aria-label="Hide left panel" title="Hide panel" onClick={toggleLeftPanel} className="ml-auto hidden shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground md:block"><ChevronLeft className="h-4 w-4"/></button>}
        </div>

        {/* tabs start at the left edge of the workspace, always in a single line */}
        <WorkspaceTabs novel={novel} openTab={openTab} />

        <div role="group" aria-label="Workspace actions"
          className="workspace-actions ml-auto shrink-0 border-l border-white/10 bg-black/20 md:max-xl:max-w-[max(50%,11.5rem)]"
          style={{ "--workspace-actions-width": rightPanelOpen ? `calc(var(--inspector-drag-width, ${rightPanelWidth}px) + 1px)` : "216px" } as CSSProperties}>
          <button type="button" aria-label="Focus" title="Focus" disabled={trashOpen}
            onMouseDown={event=>event.preventDefault()} onClick={enterFocus} className="workspace-action text-sky-300">
            <EyeOff aria-hidden="true"/>
          </button>
          {demo ? <span className="col-span-3 flex items-center gap-1.5 whitespace-nowrap px-2 text-xs text-amber-200"><LockKeyhole aria-hidden="true" className="h-3.5 w-3.5 shrink-0"/><span className="max-md:sr-only">Read-only demo</span></span> : <>
          {!boardOpen && <PageFormatMenu key={novel.id+':'+formatTab} projectId={novel.id} tab={formatTab==='trash'||formatTab==='gallery'||formatTab==='maps'||folder?.section==='maps'||formatTab==='publish'||folder?.section==='publish'?null:formatTab} label={formatLabel}/>}
          <button type="button" aria-label="Trash" title="Trash" aria-current={trashOpen?'page':undefined}
            onClick={()=>openTab('trash')} className="workspace-action workspace-desktop-trash col-start-3">
            <WorkspaceTabIcon tab={{key:'trash'}}/>
          </button>
          <AccountMenu workspace/>
          </>}
        </div>
      </header>

      <NotesSection section={folder?.section ?? (activeTab==="trash" || activeTab==="gallery" || activeTab.startsWith("note:") ? "binder" : activeTab as SectionKey)}
        rootId={folder?.node.id} revealSearch={searchShortcut} focusMode={focusMode} trash={trashOpen} gallery={galleryOpen}/>

      {!demo && <><AutoLinkReview /><NoteLinkDialog /></>}
    </div>
  );
}


