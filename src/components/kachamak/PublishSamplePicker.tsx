'use client';

import {useRef,useState} from 'react';
import {BookOpen,Check,ChevronDown,ChevronRight,FileText,Search} from 'lucide-react';
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover';
import {iconForNote} from '@/lib/kachamak/icons';
import type {BinderChapterChoice} from '@/lib/kachamak/publication';
import type {NoteNode} from '@/lib/kachamak/types';

const searchText=(value:string)=>value.toLocaleLowerCase().normalize('NFKD').replace(/\p{Diacritic}/gu,'');
const maxSearchResults=60;
const row='flex min-h-8 min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent focus-visible:bg-accent aria-pressed:bg-primary/15';

export function PublishSamplePicker({roots,choices,selected,choose,triggerClass}:{
  roots:NoteNode[];
  choices:BinderChapterChoice[];
  selected?:BinderChapterChoice;
  choose:(id:string|null)=>void;
  triggerClass:string;
}){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [expanded,setExpanded]=useState<Set<string>>(()=>new Set());
  const search=useRef<HTMLInputElement>(null);
  const terms=searchText(query.trim()).split(/\s+/).filter(Boolean);
  const matches=open&&terms.length?choices.filter(choice=>{
    const path=searchText(choice.path);
    return terms.every(term=>path.includes(term));
  }):[];

  function changeOpen(next:boolean){
    setOpen(next);
    if(!next)setQuery('');
    else if(selected?.ancestors.length)setExpanded(current=>new Set([...current,...selected.ancestors.map(node=>node.id)]));
  }
  function pick(id:string|null){
    choose(id);
    changeOpen(false);
  }
  function toggle(id:string){
    setExpanded(current=>{
      const next=new Set(current);
      if(next.has(id))next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function pickRow(node:NoteNode,parent?:string,path?:string){
    const Icon=iconForNote(node)??FileText;
    return <button type="button" title={path??node.title} aria-pressed={node.id===selected?.node.id} className={row+' w-full flex-1'}
      onClick={()=>pick(node.id)}>
      <Icon className="size-4 shrink-0 text-muted-foreground"/>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{node.title}</span>
        {parent&&<span className="block truncate text-[11px] text-muted-foreground">{parent}</span>}
      </span>
      {node.id===selected?.node.id&&<Check className="size-3.5 shrink-0 text-primary"/>}
    </button>;
  }
  function branches(nodes:NoteNode[]){
    return nodes.filter(node=>!node.hidden).map(node=>{
      const branch=node.children.some(child=>!child.hidden);
      const show=branch&&expanded.has(node.id);
      if(node.kind==='act'&&!branch)return null;
      return <li key={node.id}>
        <div className="flex items-center">
          {node.kind==='act'?<button type="button" className={row+' w-full'} aria-expanded={show} onClick={()=>toggle(node.id)}>
            {show?<ChevronDown className="size-3.5 shrink-0"/>:<ChevronRight className="size-3.5 shrink-0"/>}
            <span className="truncate font-semibold">{node.title}</span>
          </button>:<>
            {branch?<button type="button" className="grid size-7 shrink-0 place-items-center rounded text-muted-foreground hover:bg-accent"
              aria-label={(show?'Collapse ':'Expand ')+node.title} aria-expanded={show} onClick={()=>toggle(node.id)}>
              {show?<ChevronDown className="size-3.5"/>:<ChevronRight className="size-3.5"/>}
            </button>:<span aria-hidden="true" className="w-7 shrink-0"/>}
            {pickRow(node)}
          </>}
        </div>
        {show&&<ul className="ms-3 border-s border-border ps-1">{branches(node.children)}</ul>}
      </li>;
    });
  }

  return <Popover open={open} onOpenChange={changeOpen}>
    <PopoverTrigger asChild>
      <button type="button" aria-label={selected?'Preview source: '+selected.node.title:'Preview source: Genre samples'}
        title={selected?.path} className={triggerClass+' min-w-0 max-w-full shrink sm:max-w-64'}>
        <span className="truncate">{selected?.node.title??'Genre samples'}</span><ChevronDown className="size-3.5 shrink-0 text-muted-foreground"/>
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" aria-label="Preview source"
      onOpenAutoFocus={event=>{event.preventDefault();search.current?.focus();}}
      className="flex max-h-[min(26rem,var(--radix-popover-content-available-height))] w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-1 overflow-hidden border-border p-1.5">
      <button type="button" aria-pressed={!selected} className={row+' shrink-0'} onClick={()=>pick(null)}>
        <BookOpen className="size-4 shrink-0 text-muted-foreground"/><span className="flex-1">Genre samples</span>
        {!selected&&<Check className="size-3.5 shrink-0 text-primary"/>}
      </button>
      <label className="mx-1 mt-0.5 flex h-8 shrink-0 items-center gap-2 rounded-md border border-border px-2 focus-within:border-primary">
        <Search className="size-3.5 shrink-0 text-muted-foreground"/>
        <input ref={search} aria-label="Search Binder" placeholder="Search Binder…" value={query}
          onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{
            if(event.key==='Enter'&&matches.length===1){event.preventDefault();pick(matches[0].node.id);}
          }} className="min-w-0 flex-1 bg-transparent text-xs outline-none"/>
      </label>
      <div className="min-h-0 overflow-y-auto overscroll-contain kachamak-scroll">
        {terms.length?<>
          {matches.length?<ul>{matches.slice(0,maxSearchResults).map(({node,path,ancestors})=>
            <li key={node.id}>{pickRow(node,ancestors.at(-1)?.title,path)}</li>)}</ul>:
            <p className="p-2 text-xs text-muted-foreground">No matching Binder items.</p>}
          {matches.length>maxSearchResults&&<p className="px-2 py-1 text-xs text-muted-foreground">Showing {maxSearchResults} of {matches.length}. Refine your search.</p>}
        </>:choices.length?<ul>{branches(roots)}</ul>:<p className="p-2 text-xs text-muted-foreground">No Binder chapters or notes yet.</p>}
      </div>
    </PopoverContent>
  </Popover>;
}
