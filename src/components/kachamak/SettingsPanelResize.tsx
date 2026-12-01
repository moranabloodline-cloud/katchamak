'use client';

import {useLayoutEffect,useRef} from 'react';

const storageKey='draftopus:settings-width';
const widthProperty='--settings-width';

export function SettingsPanelResize() {
  const handle=useRef<HTMLDivElement>(null);
  const drag=useRef<{pointer:number; startX:number; startWidth:number; scale:number; changed:boolean}|null>(null);

  useLayoutEffect(()=>{
    const separator=handle.current!;
    const panel=separator.parentElement!;
    try {
      const width=Number(localStorage.getItem(storageKey));
      if(Number.isFinite(width)&&width>0)panel.style.setProperty(widthProperty,width+'px');
    } catch { /* The drawer still works when browser storage is unavailable. */ }
    const observer=new ResizeObserver(()=>{
      const percent=Math.min(100,Math.round(panel.getBoundingClientRect().width/window.innerWidth*100));
      separator.setAttribute('aria-valuenow',String(percent));
      separator.setAttribute('aria-valuetext',panel.offsetWidth+' pixels');
    });
    observer.observe(panel);
    return ()=>observer.disconnect();
  },[]);

  function saveWidth(panel:HTMLElement) {
    const width=panel.offsetWidth;
    panel.style.setProperty(widthProperty,width+'px');
    try { localStorage.setItem(storageKey,String(width)); }
    catch { /* Keep the selected width for the current drawer. */ }
  }

  return <div ref={handle} role="separator" aria-orientation="vertical" aria-label="Resize Settings panel"
    aria-valuemin={0} aria-valuemax={100} tabIndex={0} className="settings-resize"
    onPointerDown={event=>{
      if(!event.isPrimary||event.button!==0)return;
      const separator=event.currentTarget,panel=separator.parentElement!;
      drag.current={pointer:event.pointerId,startX:event.clientX,startWidth:panel.offsetWidth,
        scale:panel.getBoundingClientRect().width/panel.offsetWidth,changed:false};
      separator.setPointerCapture(event.pointerId);
      separator.dataset.resizing='';
      event.preventDefault();
    }}
    onPointerMove={event=>{
      const active=drag.current;
      if(!active||active.pointer!==event.pointerId)return;
      const dx=event.clientX-active.startX;
      if(!dx&&!active.changed)return;
      active.changed=true;
      event.currentTarget.parentElement!.style.setProperty(widthProperty,Math.max(0,active.startWidth-dx/active.scale)+'px');
    }}
    onLostPointerCapture={event=>{
      const active=drag.current;
      if(!active||active.pointer!==event.pointerId)return;
      drag.current=null;
      delete event.currentTarget.dataset.resizing;
      if(active.changed)saveWidth(event.currentTarget.parentElement!);
    }}
    onKeyDown={event=>{
      const panel=event.currentTarget.parentElement!;
      const widths:Record<string,string>={ArrowLeft:panel.offsetWidth+24+'px',ArrowRight:panel.offsetWidth-24+'px',Home:'0px',End:'100vw'};
      if(!Object.hasOwn(widths,event.key))return;
      event.preventDefault();
      panel.style.setProperty(widthProperty,widths[event.key]);
      saveWidth(panel);
    }}/>;
}
