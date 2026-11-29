"use client";

import { useRef, useState } from 'react';
import { BookOpen, FileText, Plus, Tag } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { iconForNote } from '@/lib/kachamak/icons';
import type { NoteNode } from '@/lib/kachamak/types';

type SourceName = 'Binder' | 'Codex';
type Entry = { node: NoteNode; path: string; depth: number };
export type NotePickerSource = {
  name: SourceName;
  groups: { id: string; title: string; color?: string; entries: Entry[] }[];
};

export function notePickerSource(name: SourceName, roots: NoteNode[], available?: (id: string) => boolean): NotePickerSource {
  const groups = roots.map(root => {
    const entries: Entry[] = [];
    const visit = (node: NoteNode, parent: string, depth: number) => {
      const path = parent + ' / ' + node.title;
      if (!available || available(node.id)) entries.push({ node, path, depth });
      node.children.forEach(child => visit(child, path, depth + 1));
    };
    visit(root, name, 0);
    return { id: root.id, color: root.color, title: root.children.length ? root.title : '', entries };
  });
  return { name, groups };
}

const searchable = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();

export type NotePickerAction = { id: string; text: string; icon: 'book' | 'label' };

export function ProjectNotePicker({ sources, preferred, excluded, buttonLabel, buttonText, label, onPick, actions = [], onAction, searchPath }: {
  sources: NotePickerSource[];
  preferred?: SourceName;
  excluded: readonly string[];
  buttonLabel: string;
  buttonText?: string;
  label: string;
  onPick: (id: string) => void;
  actions?: NotePickerAction[];
  onAction?: (id: string) => void;
  searchPath?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<SourceName>();
  const searchRef = useRef<HTMLInputElement>(null);
  const current = sources.find(source => source.name === (active ?? preferred)) ?? sources[0];
  const multi = sources.length > 1;
  const skipped = new Set(excluded);
  const nameQuery = query.trim().normalize('NFC').toLocaleLowerCase();
  const terms = searchable(nameQuery).split(/\s+/);
  const groups = open ? current.groups.flatMap(group => {
    const entries = group.entries.filter(({ node, path }) => {
      if (skipped.has(node.id)) return false;
      if (!nameQuery) return true;
      if (!multi && !searchPath) return node.title.normalize('NFC').toLocaleLowerCase().startsWith(nameQuery);
      const haystack = searchable([path, ...(node.aliases ?? [])].join(' '));
      return terms.every(term => haystack.includes(term));
    });
    return entries.length ? [{ ...group, entries }] : [];
  }) : [];
  const visibleActions = open && current.name === 'Binder' ? actions.filter(action =>
    !skipped.has(action.id) && (!nameQuery || terms.every(term => searchable(action.text).includes(term)))) : [];
  const changeOpen = (value: boolean) => {
    setOpen(value);
    if (!value) setQuery('');
  };

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={buttonLabel} title={buttonLabel}
          className={'inline-flex h-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-white/5 hover:text-foreground ' +
            (buttonText ? 'gap-1 border border-border px-2 text-xs' : 'w-6')}>
          <Plus className="h-3.5 w-3.5" />
          {buttonText}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={5} aria-label={label}
        className={'flex max-h-[min(32rem,var(--radix-popover-content-available-height))] max-w-[calc(100vw-24px)] flex-col gap-2 overflow-hidden border-border bg-popover p-2 ' + (multi ? 'w-72' : 'w-64')}>
        {multi && <div role="group" aria-label="Context source" className="grid shrink-0 grid-cols-2 gap-1 rounded-md border border-border p-0.5">
          {sources.map(source => <button type="button" key={source.name} aria-pressed={source === current}
            onClick={() => { setActive(source.name); searchRef.current?.focus(); }}
            className="rounded px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent aria-pressed:bg-primary/15 aria-pressed:text-foreground">
            {source.name}
          </button>)}
        </div>}
        <input ref={searchRef} autoFocus aria-label={'Search ' + current.name} placeholder="Search" value={query}
          onChange={event => setQuery(event.target.value)}
          className="h-8 w-full shrink-0 rounded border border-border bg-background/40 px-2 text-xs outline-none focus:border-amber-500/60" />
        <div className="min-h-0 overflow-y-auto kachamak-scroll" key={current.name}>
          {visibleActions.length > 0 && <section className="border-b border-border py-1">
            {visibleActions.map(action => {
              const Icon = action.icon === 'book' ? BookOpen : Tag;
              return <button key={action.id} type="button" className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
                onClick={() => { onAction?.(action.id); changeOpen(false); }}>
                <Icon className="h-4 w-4 shrink-0" />{action.text}
              </button>;
            })}
          </section>}
          {groups.map(group => <section key={group.id} className="border-b border-border py-1 last:border-0">
            {group.title && <h3 className="px-2 pb-1 pt-2 text-xs font-semibold text-muted-foreground"
              style={{ color: group.color || undefined }}>{group.title}</h3>}
            {group.entries.map(({ node, path, depth }) => {
              const Icon = iconForNote(node) ?? FileText;
              return <button type="button" key={node.id} title={path}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                style={current.name === 'Binder' && !nameQuery && depth > 0 ? { paddingInlineStart: 8 + Math.min(depth, 3) * 8 } : undefined}
                onClick={() => { onPick(node.id); changeOpen(false); }}>
                <Icon className="h-4 w-4 shrink-0" style={{ color: node.color || undefined }} />
                <span className="min-w-0 truncate" style={{ color: node.color || undefined }}>{node.title || 'Untitled note'}</span>
              </button>;
            })}
          </section>)}
          {!groups.length && !visibleActions.length && <p className="px-2 py-3 text-xs text-muted-foreground">
            {nameQuery ? 'No matching ' + current.name + ' notes.' : 'No ' + current.name + ' notes available to add.'}
          </p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}
