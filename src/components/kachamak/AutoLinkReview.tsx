'use client';
import {useEffect,useMemo,useRef,useState,type KeyboardEvent} from 'react';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import {useKachamak} from '@/lib/kachamak/store';
import {saveWebLibrary,useWebLibrary} from '@/lib/kachamak/cloud-library';
import {contentText,flattenNotes,type NoteMatch} from '@/lib/kachamak/note-links';
import {TABS} from '@/lib/kachamak/types';
import {findNodeInNovel} from '@/lib/kachamak/utils';
import {mergePageLinkChoices,mergeReviewChoice,pendingLinkReview,prepareLinkReview} from '@/lib/kachamak/link-review';
import {toast} from 'sonner';
import {BookText,Folder,Landmark,CalendarRange,Diamond} from 'lucide-react';
import {iconForNote} from '@/lib/kachamak/icons';
import {eventType} from '@/lib/kachamak/story-calendar';
import {selectedPlanningNote} from '@/lib/kachamak/planning-kanban';
import {isPlanningBoard} from '@/lib/kachamak/planning-story-boards';

export const requestLinkReview=()=>{document.dispatchEvent(new Event('katchamak-save-review'));};
const SAVE_TOAST='kachamak-manual-save';
const afterPaint=()=>new Promise<void>(resolve=>{
  if(document.visibilityState==='hidden')setTimeout(resolve,0);
  else requestAnimationFrame(()=>setTimeout(resolve,0));
});
type Session={projectId:string;noteId:string;html:string;title:string;matches:NoteMatch[];unavailable:number};
type Decision = {targetId:string|null} | {allOnPage:true};
const action='w-full rounded-md border border-white/15 px-3 py-2 text-left text-xs hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:opacity-40';

export function AutoLinkReview() {
  const [session,setSession]=useState<Session|null>(null),[selected,setSelected]=useState(''),[working,setWorking]=useState(false);
  const sessionRef=useRef<Session|null>(null),busy=useRef(false);
  const dialog=useRef<HTMLDivElement>(null);
  const reviewDetails=useRef<HTMLDivElement>(null);
  const saveAttempt=useRef(0);
  const manualAttempt=useRef(0),preparing=useRef<number|null>(null);
  const manualContext=useRef<{projectId:string|null;noteId:string|null}|null>(null);
  const saveError=useWebLibrary(state=>state.error),savePending=useWebLibrary(state=>state.pending);
  const activeProject=useKachamak(state=>state.activeNovelId);
  const activeNote=useKachamak(state=>state.selectedNodeId);
  const novels=useKachamak(state=>state.novels);
  const put=(value:Session|null)=>{sessionRef.current=value;setSession(value);};
  useEffect(()=>{
    let disposed=false;
    const save=async()=>{
      const before=useKachamak.getState(),projectId=before.activeNovelId,noteId=before.selectedNodeId;
      if(preparing.current||manualContext.current?.projectId===projectId&&manualContext.current?.noteId===noteId)return;
      const attempt=++manualAttempt.current;
      manualContext.current={projectId,noteId};preparing.current=attempt;
      toast.loading('Saving…',{id:SAVE_TOAST});
      const canReview=before.activeTab!=='trash'&&before.activeTab!=='gallery'&&!isPlanningBoard(selectedPlanningNote(before))&&!sessionRef.current&&!document.querySelector('[role=dialog]');
      let failed=false,found=false,reviewed=false,unavailable=0;
      // Paint acknowledgement before serialization/detection. Local review then
      // runs independently of autosave, refresh and the durable network write.
      const painted=afterPaint();
      const persisted=painted.then(()=>{
        const state=useKachamak.getState();
        if(!disposed&&attempt===manualAttempt.current&&canReview&&state.activeNovelId===projectId&&state.selectedNodeId===noteId&&state.activeTab!=='trash'&&state.activeTab!=='gallery'&&!sessionRef.current&&!document.querySelector('[role=dialog]')){
          const novel=state.novels.find(n=>n.id===projectId),hit=novel&&noteId?findNodeInNovel(novel,noteId):null;
          if(novel&&hit){
            const prepared=prepareLinkReview(novel,hit.node);unavailable=prepared.unavailable;
            if(prepared.content!==hit.node.content||JSON.stringify(prepared.linkChoices)!==JSON.stringify(hit.node.linkChoices??[]))state.updateNode(hit.section,hit.node.id,{content:prepared.content,linkChoices:prepared.linkChoices});
          }
        }
        return saveWebLibrary();
      }).then(()=>({ok:true as const}),error=>{failed=true;return {ok:false as const,error};});
      try {
        await painted;
        const state=useKachamak.getState();
        if(!disposed&&attempt===manualAttempt.current&&!failed&&canReview&&state.activeNovelId===projectId&&state.selectedNodeId===noteId&&state.activeTab!=='trash'&&state.activeTab!=='gallery'&&!sessionRef.current&&!document.querySelector('[role=dialog]')){
          const novel=state.novels.find(novel=>novel.id===projectId),hit=novel&&noteId?findNodeInNovel(novel,noteId):null;
          const matches=novel&&hit?pendingLinkReview(novel,hit.node):[];
          reviewed=true;found=matches.length>0;
          if(novel&&hit&&found){put({projectId:novel.id,noteId:hit.node.id,html:hit.node.content,title:hit.node.title,matches,unavailable});toast.dismiss(SAVE_TOAST);}
        }
        if(preparing.current===attempt)preparing.current=null;
        const outcome=await persisted;
        if(!outcome.ok)throw outcome.error;
        const latest=useKachamak.getState(),sameNote=latest.activeNovelId===projectId&&latest.selectedNodeId===noteId;
        if(!disposed&&attempt===manualAttempt.current&&!found)toast.success(unavailable?`Saved. Removed ${unavailable} unavailable links; their text is unchanged.`:reviewed&&sameNote?'Saved. No new note links to review.':'Project saved.',{id:SAVE_TOAST});
      }catch(error){if(!disposed&&attempt===manualAttempt.current)toast.error(error instanceof Error?error.message:String(error),{id:SAVE_TOAST});}
      finally{if(preparing.current===attempt)preparing.current=null;if(!disposed&&attempt===manualAttempt.current)manualContext.current=null;}
    };
    document.addEventListener('katchamak-save-review',save);
    return()=>{disposed=true;manualAttempt.current++;manualContext.current=null;preparing.current=null;toast.dismiss(SAVE_TOAST);document.removeEventListener('katchamak-save-review',save);};
  },[]);
  useEffect(()=>{if(session&&(session.projectId!==activeProject||session.noteId!==activeNote))put(null);},[activeProject,activeNote,session]);
  const match=session?.matches[0];
  const canLink=session?.matches.filter(entry=>entry.targetId!==null).length??0;
  useEffect(()=>{setSelected(match?.candidates.length===1?match.candidates[0].id:'');},[session?.noteId,match?.start,match?.text]);
  useEffect(()=>{
    if(!match)return;
    const active=document.activeElement;
    const frame=requestAnimationFrame(()=>{
      const root=dialog.current;if(!root)return;
      if(reviewDetails.current)reviewDetails.current.scrollTop=0;
      if(active instanceof HTMLButtonElement&&root.contains(active)&&active.closest('[data-link-review-actions]')&&!active.disabled){active.focus({preventScroll:true});return;}
      const selector=match.candidates.length>1?'input[name="automatic-link-target"]':'[data-link-review-actions] button:not(:disabled)';
      root.querySelector<HTMLElement>(selector)?.focus({preventScroll:true});
    });
    return()=>cancelAnimationFrame(frame);
  },[session?.noteId,match?.start,match?.text]);
  const novel=novels.find(novel=>novel.id===session?.projectId);
  const paths=useMemo(()=>new Map(novel?flattenNotes(novel,'codex').map(row=>[row.node.id,[TABS.find(tab=>tab.key===row.section)?.label??row.section,...row.path].join(' / ')]):[]),[novel]);
  const close=()=>{if(!busy.current)put(null);};
  const decide=(decision:Decision)=>{
    if(!session||sessionRef.current!==session||!match||busy.current)return;
    busy.current=true;setWorking(true);
    try {
      const state=useKachamak.getState();
      if(state.activeNovelId!==session.projectId||state.selectedNodeId!==session.noteId)throw new Error('Return to the original note before reviewing links.');
      const current=state.novels.find(novel=>novel.id===session.projectId),hit=current?findNodeInNovel(current,session.noteId):null;
      if(!current||!hit)throw new Error('The original note is no longer available.');
      const choices='allOnPage' in decision
        ? mergePageLinkChoices(current,hit.node,session.html,session.matches)
        : mergeReviewChoice(current,hit.node,session.html,match,decision.targetId);
      if(!choices)throw new Error('The available link targets changed. Review the updated suggestions.');
      state.updateNode(hit.section,hit.node.id,{linkChoices:choices});
      const latest=useKachamak.getState().novels.find(novel=>novel.id===session.projectId);
      const source=latest?findNodeInNovel(latest,session.noteId):null;
      const remaining=latest&&source?pendingLinkReview(latest,source.node):[];
      if(useKachamak.getState().activeNovelId!==session.projectId){put(null);return;}
      if(remaining.length)put({...session,matches:remaining});
      else put(null);
      // Advance locally first. The cloud save loop drains newer decisions while
      // an earlier request is in flight; network latency must not lock the review.
      const attempt=++saveAttempt.current;
      void saveWebLibrary().then(()=>{
        if(attempt===saveAttempt.current&&!sessionRef.current&&useKachamak.getState().activeNovelId===session.projectId)toast.success('Link choices saved.');
      }).catch(error=>{
        if(attempt===saveAttempt.current)toast.error((error instanceof Error?error.message:String(error))+' Your link choices remain in this window. Retry Save.');
      });
    }catch(error){
      toast.error(error instanceof Error?error.message:String(error));
      const state=useKachamak.getState(),current=state.novels.find(novel=>novel.id===session.projectId);
      const source=current?findNodeInNovel(current,session.noteId):null;
      const remaining=current&&source&&source.node.content===session.html?pendingLinkReview(current,source.node):[];
      put(state.activeNovelId===session.projectId&&state.selectedNodeId===session.noteId&&remaining.length?{...session,matches:remaining}:null);
    }
    finally{busy.current=false;setWorking(false);}
  };
  const text=useMemo(()=>session?contentText(session.html):'',[session?.html]);
  const keyboard=(event:KeyboardEvent<HTMLDivElement>)=>{
    if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.nativeEvent.isComposing)return;
    const root=event.currentTarget,focused=event.target as HTMLElement;
    if(event.key==='Enter'){
      if(event.repeat){event.preventDefault();return;}
      if(focused instanceof HTMLInputElement&&focused.name==='automatic-link-target'){
        event.preventDefault();if(!working)decide({targetId:focused.value});
      }
      return;
    }
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    const targets=Array.from(root.querySelectorAll<HTMLInputElement>('input[name="automatic-link-target"]:not(:disabled)'));
    const actions=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-link-review-actions] button:not(:disabled)'));
    const inTargets=focused instanceof HTMLInputElement&&targets.includes(focused);
    if(event.key==='ArrowLeft'){
      const target=targets.find(input=>input.checked)??targets[0];target?.focus();return;
    }
    if(event.key==='ArrowRight'){actions[0]?.focus();return;}
    const controls:HTMLElement[]=inTargets?targets:actions;
    const current=controls.indexOf(focused),step=event.key==='ArrowDown'?1:-1;
    const next=controls[current<0?(step>0?0:controls.length-1):(current+step+controls.length)%controls.length];
    if(next instanceof HTMLInputElement)setSelected(next.value);
    next?.focus();
  };
  const start=match?Math.max(0,match.start-280):0,end=match?Math.min(text.length,match.end+360):0;
  return <Dialog open={!!session} onOpenChange={open=>{if(!open)close();}}>
    <DialogContent ref={dialog} onKeyDown={keyboard} onOpenAutoFocus={event=>event.preventDefault()}
      className="[--review-top:clamp(0.75rem,12dvh,10rem)] top-[var(--review-top)] flex max-h-[calc(100dvh-var(--review-top)-0.75rem)] w-[calc(100%-2rem)] translate-y-0 flex-col overflow-clip border-white/15 bg-[#161618] font-sans text-foreground sm:max-w-4xl">
      <DialogHeader className="shrink-0 pr-5">
        <DialogTitle>Automatic link detection</DialogTitle>
        <DialogDescription className="break-words">{session?.title} · Matches Codex titles and aliases in this book.</DialogDescription>
      </DialogHeader>
      {session&&match&&<div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_208px] md:grid-rows-[minmax(0,1fr)]">
      <div ref={reviewDetails} className="row-start-2 min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain p-0.5 [scrollbar-gutter:stable] md:col-start-1 md:row-start-1">
        <p role="status" className="text-xs text-muted-foreground">
          {session.matches.length} remaining. {saveError?'Choices remain in this window. Saving failed; retry Save.':savePending?'Saving link choices…':'Link choices saved.'}
          {canLink>0&&canLink<session.matches.length&&' Matches with multiple targets still need your choice.'}
        </p>
        {session.unavailable>0&&<p className="text-xs text-amber-300">Removed {session.unavailable} unavailable links; their text is unchanged. Choose any replacement targets below.</p>}
        <div aria-label="Link context" className="min-h-48 whitespace-pre-wrap break-words rounded-lg border border-white/10 bg-black/20 p-5 text-sm leading-7">{start>0?'…':''}{text.slice(start,match.start)}<mark className="rounded bg-amber-400 px-1 py-0.5 font-semibold text-black">{match.text}</mark>{text.slice(match.end,end)}{end<text.length?'…':''}</div>
        <fieldset className="space-y-2"><legend className="mb-2 text-xs font-semibold">{match.candidates.length>1?'Choose the correct note — this name has multiple targets':'Link target'}</legend>{match.candidates.map(candidate=>{const path=paths.get(candidate.id),Icon=iconForNote(candidate)??(candidate.event?(eventType(candidate.event)==='period'?CalendarRange:Diamond):candidate.kind==='act'?Landmark:candidate.kind==='folder'||candidate.kind==='chapter'?Folder:BookText);return <label key={candidate.id} className={`relative flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-white/5 focus-within:ring-2 focus-within:ring-amber-400 ${selected===candidate.id?'border-amber-400/50':'border-white/15'}`}><input type="radio" name="automatic-link-target" value={candidate.id} checked={selected===candidate.id} onChange={()=>setSelected(candidate.id)} disabled={working} className="sr-only"/><Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" style={{color:candidate.color||'#a1a1aa'}}/><span className="min-w-0"><span className="block text-sm" style={{color:candidate.color||'#e7d6a8'}}>{candidate.title}</span><span className="mt-1 block break-words text-xs text-muted-foreground">{path??'Unavailable note'}</span></span></label>;})}</fieldset>
      </div>
      <div data-link-review-actions className="row-start-1 grid grid-cols-2 content-start gap-2 md:col-start-2 md:flex md:flex-col">
        <button type="button" className={action+' border-amber-400/50 bg-amber-400 text-black hover:bg-amber-300'} disabled={working||!selected} onClick={()=>decide({targetId:selected})}>Create link</button>
        <button type="button" className={action} disabled={working||!canLink} onClick={()=>decide({allOnPage:true})}>Create all links on this page</button>
        <button type="button" className={action} disabled={working} onClick={()=>decide({targetId:null})}>Ignore link</button>
        <button type="button" className={action} disabled={working} onClick={close}>Decide later</button>
      </div>
      </div>}
    </DialogContent>
  </Dialog>;
}
