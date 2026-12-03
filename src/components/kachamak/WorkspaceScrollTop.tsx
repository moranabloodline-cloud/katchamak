'use client';

import {createContext,useCallback,useContext,useRef,useState,type ReactNode,type RefObject} from 'react';
import {ChevronsUp} from 'lucide-react';

type Pane='a'|'b';
const ScrollTargetContext=createContext<((area:HTMLElement)=>()=>void)|null>(null);
const scrollPane=(area:HTMLElement)=>area.closest('[data-pane]')?.getAttribute('data-pane');

export function BackToTopButton({onClick,className='bottom-14'}:{onClick:()=>void;className?:string}){
  return <button type="button" aria-label="Back to top" title="Back to top" onClick={onClick}
    className={'absolute right-4 z-20 grid size-10 place-items-center rounded-lg border border-border bg-muted text-foreground shadow-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring sm:size-11 '+className}>
    <ChevronsUp size={18} aria-hidden="true"/>
  </button>;
}

export function WorkspaceScrollTop({children,pane,workspace}:{children:ReactNode;pane?:Pane;workspace:RefObject<HTMLElement|null>}){
  const areas=useRef(new Set<HTMLElement>());
  const [scrolled,setScrolled]=useState({workspace:false,a:false,b:false});
  const update=useCallback(()=>{
    const next={workspace:false,a:false,b:false};
    for(const area of areas.current){
      if(area.scrollTop<=0)continue;
      const side=scrollPane(area);
      next[side==='a'||side==='b'?side:'workspace']=true;
    }
    setScrolled(previous=>previous.workspace===next.workspace&&previous.a===next.a&&previous.b===next.b?previous:next);
  },[]);
  const register=useCallback((area:HTMLElement)=>{
    areas.current.add(area);
    area.dataset.workspaceScrollArea='';
    area.addEventListener('scroll',update,{passive:true});
    update();
    return ()=>{
      area.removeEventListener('scroll',update);
      delete area.dataset.workspaceScrollArea;
      areas.current.delete(area);
      update();
    };
  },[update]);
  const visible=scrolled.workspace||(pane?scrolled[pane]:scrolled.a||scrolled.b);
  return <ScrollTargetContext.Provider value={register}>
    {children}
    {visible&&<BackToTopButton onClick={()=>{
      for(const area of areas.current){
        const side=scrollPane(area);
        if(area.scrollTop>0&&(!pane||!side||side===pane))area.scrollTo({top:0,behavior:'instant'});
      }
      workspace.current?.focus({preventScroll:true});
      update();
    }}/>}
  </ScrollTargetContext.Provider>;
}

export function useWorkspaceScrollTarget<T extends HTMLElement=HTMLDivElement>(ref?:RefObject<T|null>){
  const register=useContext(ScrollTargetContext);
  return useCallback((node:T|null)=>{
    if(ref)ref.current=node;
    if(!node)return;
    const unregister=register?.(node);
    return ()=>{
      unregister?.();
      if(ref?.current===node)ref.current=null;
    };
  },[ref,register]);
}

export function WorkspaceScrollArea({children,zoom}:{children:ReactNode;zoom?:number}){
  const scroll=useWorkspaceScrollTarget();
  return <div ref={scroll} style={{zoom}} className="min-h-0 flex-1 overflow-y-auto kachamak-scroll">{children}</div>;
}
