"use client";

import { useState } from 'react';
import { ArrowUpRight, Plus, Puzzle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { openProjectNote } from '@/lib/kachamak/note-navigation';
import {
  isPromptComponentLink, isPromptInput, MAX_PROMPT_TEXT, PROMPT_MESSAGES,
  promptBlockLabel, promptBlockRole, type PromptBlock, type PromptLibraryEntry, type PromptRole,
} from '@/lib/kachamak/prompt-composition';
import { promptFieldClass } from './PromptChoices';

export function PromptInstructions({ blocks, components, component, readOnly, atLimit, onInclude, onAddText, onText, onFocus, onInput }: {
  blocks: PromptBlock[];
  components: ReadonlyMap<string, PromptLibraryEntry>;
  component: boolean;
  readOnly: boolean;
  atLimit: boolean;
  onInclude: (role: PromptRole) => void;
  onAddText: (role: PromptRole) => void;
  onText: (id: string, text: string) => void;
  onFocus: (id: string) => void;
  onInput: (id: string) => void;
}) {
  const roles: PromptRole[] = component ? ['user'] : ['system', 'user'];
  return (
    <div aria-label="Prompt instructions" className="grid min-w-0 gap-4">
      {roles.map(role => {
        const title = component ? 'Component text' : PROMPT_MESSAGES[role];
        const message = component ? blocks : blocks.filter(block => promptBlockRole(block) === role);
        return (
          <section key={role} aria-label={title + ' instructions'} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
            <header className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
              <h2 className="text-sm font-semibold">{title}</h2>
              {!readOnly && <div className="flex flex-wrap items-center gap-1.5">
                <Button type="button" variant="ghost" size="sm" disabled={atLimit}
                  aria-label={'Add text to ' + title} onClick={() => onAddText(role)}>
                  <Plus aria-hidden="true"/>Add text
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={atLimit}
                  aria-label={'Insert component in ' + title} onClick={() => onInclude(role)}>
                  <Puzzle aria-hidden="true"/>Insert component
                </Button>
              </div>}
            </header>
            <div className="grid gap-3 p-4">
              {message.map(block => {
                if (isPromptComponentLink(block)) {
                  const source = block.componentId ? components.get(block.componentId) : undefined;
                  return (
                    <div key={block.id} className="flex min-w-0 items-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
                      <Puzzle aria-hidden="true" className="size-4 shrink-0 text-muted-foreground"/>
                      {source ? <button type="button" data-demo-view-action onClick={() => openProjectNote(source.node.id)}
                        className="min-w-0 break-words text-left underline-offset-4 hover:underline">
                        {source.node.title}<ArrowUpRight aria-hidden="true" className="ml-1 inline size-3"/>
                      </button> : <span className="break-words text-destructive">{promptBlockLabel(block)} · Component unavailable</span>}
                    </div>
                  );
                }
                const label = block.showLabel === false ? title : promptBlockLabel(block);
                if (isPromptInput(block)) {
                  return (
                    <div key={block.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-sm">
                      <span className="break-words">{label}</span>
                      {!readOnly && <Button type="button" variant="ghost" size="sm" aria-label={'Configure ' + label}
                        onClick={() => onInput(block.id)}>Configure input</Button>}
                    </div>
                  );
                }
                if (readOnly) return block.text && <p key={block.id} className="whitespace-pre-wrap break-words text-sm">{block.text}</p>;
                return (
                  <label key={block.id} className="grid gap-1">
                    {block.showLabel !== false && <span className="text-xs text-muted-foreground">{label}</span>}
                    <textarea aria-label={label} className={promptFieldClass + ' min-h-28 resize-y leading-relaxed'}
                      maxLength={MAX_PROMPT_TEXT} value={block.text} onFocus={() => onFocus(block.id)}
                      onChange={event => onText(block.id, event.target.value)} />
                  </label>
                );
              })}
              {!message.length && <p className="text-sm text-muted-foreground">No blocks in this message.</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function PromptComponentPicker({ entries, title, onPick, onClose }: {
  entries: PromptLibraryEntry[];
  title: string;
  onPick: (entry: PromptLibraryEntry) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const matches = entries.filter(entry => entry.path.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Insert component</DialogTitle>
          <DialogDescription>Choose a saved component for {title}.</DialogDescription>
        </DialogHeader>
        <input className={promptFieldClass} type="search" aria-label="Find prompt components" placeholder="Find a component"
          value={query} onChange={event => setQuery(event.target.value)}/>
        <div className="grid max-h-72 gap-1 overflow-y-auto kachamak-scroll">
          {matches.map(entry => (
            <button type="button" key={entry.node.id} className="flex min-w-0 items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
              onClick={() => onPick(entry)}><Puzzle aria-hidden="true" className="size-4 shrink-0"/><span className="break-words">{entry.path}</span></button>
          ))}
          {!matches.length && <p className="px-3 py-2 text-sm text-muted-foreground">
            {entries.length ? 'No matching components.' : 'Create a prompt component from the Prompts tree.'}
          </p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
