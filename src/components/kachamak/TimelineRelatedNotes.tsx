'use client';

import {BookOpen, CalendarDays, Users} from 'lucide-react';
import {useMemo} from 'react';
import type {NoteNode, SectionKey} from '@/lib/kachamak/types';
import {openProjectNote} from '@/lib/kachamak/note-navigation';
import {useKachamak} from '@/lib/kachamak/store';
import {eventType} from '@/lib/kachamak/story-calendar';

const linkClass = 'inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-left text-xs text-foreground/85 hover:border-amber-500/50 hover:text-amber-200';

export function TimelineRelatedNotes({notes}:{notes:{node:NoteNode;section:SectionKey}[]}) {
  if (!notes.length) return null;
  return <ul aria-label="Linked chapters and characters" className="flex flex-wrap gap-1.5">
    {notes.map(({node,section})=>{
      const binder = section === 'binder';
      const Icon = binder ? BookOpen : Users;
      const area = binder ? 'Binder' : 'Codex';
      return <li key={node.id} className="min-w-0 max-w-full">
        <button type="button" data-demo-view-action aria-label={`Open in ${area}: ${node.title}`}
          onClick={()=>openProjectNote(node.id)}
          className={linkClass}>
          <Icon className="size-3.5 shrink-0 text-amber-400" aria-hidden="true"/><span className="break-words">{node.title}</span>
        </button>
      </li>;
    })}
  </ul>;
}

export function TimelineEventBacklinks({noteId}:{noteId:string}) {
  const roots = useKachamak(state=>state.novels.find(book=>book.id===state.activeNovelId)?.sections.timeline);
  const events = useMemo(()=>{
    const matches: {id:string; title:string; start:number}[] = [];
    function visit(nodes: NoteNode[]) {
      for (const node of nodes) {
        if (node.hidden) continue;
        if (node.event && eventType(node.event)==='event' && node.links?.includes(noteId)) {
          matches.push({id:node.id,title:node.title,start:node.event.start});
        }
        visit(node.children);
      }
    }
    if (roots) visit(roots);
    return matches.sort((a,b)=>a.start-b.start);
  },[roots,noteId]);

  if (!events.length) return null;
  return <section data-workspace-chrome aria-label="Related Timeline events" className="mb-5 grid gap-2 rounded-lg border border-border bg-background/60 p-3 font-sans">
    <h2 className="text-xs font-semibold text-muted-foreground">Related Timeline events</h2>
    <ul className="flex flex-wrap gap-1.5">
      {events.map(node=><li key={node.id} className="min-w-0 max-w-full">
        <button type="button" data-demo-view-action aria-label={`Open in Timeline: ${node.title}`}
          onClick={()=>openProjectNote(node.id)} className={linkClass}>
          <CalendarDays className="size-3.5 shrink-0 text-amber-400" aria-hidden="true"/><span className="break-words">{node.title}</span>
        </button>
      </li>)}
    </ul>
  </section>;
}
