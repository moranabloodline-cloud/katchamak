'use client';
import {useWorkspaceScrollTarget} from './WorkspaceScrollTop';
import {Plus} from 'lucide-react';
import type {ReactNode} from 'react';
import {eventType,eventDuration,formatDate,type StoryCalendar,type StoryEvent,type TimelineGroup} from '@/lib/kachamak/story-calendar';
import {groupFor,type EventRow} from '@/lib/kachamak/timeline-data';
import {projectImageSrc} from '@/lib/kachamak/project-image';
import type {Novel} from '@/lib/kachamak/types';
import {stripHtml} from '@/lib/kachamak/utils';
import {TimelineCardMenu} from './TimelineCardMenu';

export function TimelineCards({gallery,rows,calendar,groups,compact,synopsis,selectedId,onEdit,onAdd,showBanners=true,content,links,readOnly=false}:{showBanners?:boolean;content?:StoryEvent['cardDetail'];links?:(row: EventRow)=>ReactNode;readOnly?:boolean;gallery?:Novel['gallery'];rows:EventRow[];calendar:StoryCalendar;groups:TimelineGroup[];compact:boolean;synopsis:boolean;selectedId?:string;onEdit:(row:EventRow)=>void;onAdd:()=>void}) {
  const cardCalendar=calendar.dateFormat ? calendar : {...calendar,dateFormat:'MMMM D^, YYYY E'};
  const workspaceScroll=useWorkspaceScrollTarget();
  return <div ref={workspaceScroll} className="min-h-0 flex-1 overflow-auto px-3 py-6 sm:px-5 kachamak-scroll"><div className="mx-auto max-w-[54rem]">
    {rows.map(row=>{const period=eventType(row.event)==='period',group=groups.find(g=>g.id===groupFor(row.event,groups)),banner=showBanners&&row.event.cardStyle!=='color'?projectImageSrc(gallery,row.event.banner):undefined;
      const color=row.event.cardColor??group?.color??row.node.color??'#45494a',opacity=row.event.cardOpacity??(banner ? .2 : .6),cardDetail=row.event.cardDetail??(synopsis?'synopsis':'title'),detail=content??cardDetail;
      const startDate=formatDate(cardCalendar,row.event.start,row.event.precision);
      const duration=eventDuration(row.event,calendar);
      const dates=period&&row.event.end!==undefined
        ? startDate+' → '+formatDate(cardCalendar,row.event.end,row.event.endPrecision??row.event.precision)+(duration?' ('+duration+')':'')
        : startDate;
      const rgb=[1,3,5].map(n=>parseInt(color.slice(n,n+2),16)),light=!banner&&opacity>.7&&(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)>180;
      const cardHeight=compact?'min-h-[84px]':banner?'min-h-[140px] sm:min-h-[172px]':'min-h-[108px]';
      const linked = links?.(row);
      const card = <button type="button" data-demo-view-action={readOnly || undefined} data-timeline-selection={selectedId===row.node.id||undefined} aria-label={readOnly ? `Open ${period?'time period':'event'} ${row.node.title}` : `Edit event ${row.node.title}`} onClick={()=>onEdit(row)} className={`relative mb-3 flex w-full min-w-0 flex-col overflow-hidden rounded-xl border text-left shadow-sm outline-offset-2 hover:brightness-110 focus-visible:outline-2 ${cardHeight} ${light?'text-black':'text-white'} ${selectedId===row.node.id?'ring-2 ring-amber-400 ring-offset-2 ring-offset-background':''}`} style={{borderColor:color,backgroundColor:'#25282a'}}>
        {banner&&<img src={banner} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover"/>}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{backgroundColor:color,opacity}}/>
        {banner&&<span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/5"/>}
        <span className={`relative z-10 mt-auto block w-full min-w-0 px-3 text-left ${compact?'py-2':banner?'p-4 sm:p-5':'py-3'}`}>
          <span className={`block break-words font-semibold leading-snug ${banner&&!compact?'text-base sm:text-lg':'text-xs'}`} style={!banner&&row.node.color ? {color:row.node.color,WebkitTextStroke:"2px var(--background)",paintOrder:"stroke fill"} : undefined}>{row.node.title}</span>
          {detail!=='title'&&<span className="mt-0.5 block break-words text-xs leading-snug tabular-nums opacity-95">{dates}</span>}
          {detail==='synopsis'&&stripHtml(row.node.synopsis)&&<span className={`mt-1 block leading-snug opacity-90 ${banner&&!compact?'text-xs sm:text-sm':'line-clamp-2 text-[11px]'}`}>{stripHtml(row.node.synopsis)}</span>}
        </span>
      </button>;
      return <article key={row.node.id} className="grid grid-cols-[16px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[minmax(90px,140px)_18px_minmax(0,1fr)]">
        <div className="hidden pt-1 text-right sm:block"><time className="block break-words text-xs font-semibold leading-snug">{formatDate(calendar,row.event.start,row.event.precision)}</time></div>
        <div className="relative flex justify-center"><div className="mb-3 mt-7 w-px bg-border"/><span className="absolute top-1.5 h-3.5 w-3.5 rotate-45 border bg-background" style={{borderColor:color,backgroundColor:group||row.event.cardColor?color+'77':undefined}}/></div>
        <div className="min-w-0">
          {readOnly ? card : <TimelineCardMenu row={row} opacity={opacity} detail={cardDetail} onEdit={()=>onEdit(row)}>{card}</TimelineCardMenu>}
          {linked && <div className="-mt-1 mb-3">{linked}</div>}
        </div>
      </article>;
    })}
    <div className="grid grid-cols-[16px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[minmax(90px,140px)_18px_minmax(0,1fr)]"><div className="hidden sm:block"/><div className="flex justify-center"><div className="h-full w-px bg-border"/></div><button type="button" onClick={onAdd} className="flex min-h-12 items-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 p-4 text-left text-xs text-muted-foreground hover:border-amber-500/50 hover:bg-muted/40 hover:text-foreground"><Plus className="h-3.5 w-3.5"/>Add Event</button></div>
  </div></div>;
}
