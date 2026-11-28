'use client';

import {BookOpen, Users} from 'lucide-react';
import type {NoteNode, SectionKey} from '@/lib/kachamak/types';
import {openProjectNote} from '@/lib/kachamak/note-navigation';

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
          className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-left text-xs text-foreground/85 hover:border-amber-500/50 hover:text-amber-200">
          <Icon className="size-3.5 shrink-0 text-amber-400" aria-hidden="true"/><span className="break-words">{node.title}</span>
        </button>
      </li>;
    })}
  </ul>;
}
