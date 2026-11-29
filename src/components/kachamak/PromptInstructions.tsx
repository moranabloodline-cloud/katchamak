"use client";

import { useState } from 'react';
import { ArrowUpRight, Clipboard, Plus, Puzzle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { openProjectNote } from '@/lib/kachamak/note-navigation';
import {
  groupPromptMessages, isPromptComponentLink, isPromptInput, MAX_PROMPT_DESCRIPTION, MAX_PROMPT_TEXT, PROMPT_MESSAGES,
  promptBlockLabel, promptBlockRole, readPromptComponentReference, type PromptBlock, type PromptLibraryEntry, type PromptRole,
} from '@/lib/kachamak/prompt-composition';
import { promptFieldClass } from './PromptChoices';

export function PromptInstructions({ blocks, components, component, readOnly, atLimit, selectedBlock, onInclude, onAddText, onText, onFocus, onInput, onCopy, onPaste, onIntroduction }: {
  blocks: PromptBlock[];
  components: ReadonlyMap<string, PromptLibraryEntry>;
  component: boolean;
  readOnly: boolean;
  atLimit: boolean;
  selectedBlock: string;
  onInclude: (role: PromptRole, afterId?: string) => void;
  onAddText: (role: PromptRole, afterId?: string) => void;
  onText: (id: string, text: string) => void;
  onFocus: (id: string) => void;
  onInput: (id: string) => void;
  onCopy: (text: string) => void;
  onPaste: (id: string, text: string, start: number, end: number) => boolean;
  onIntroduction: (id: string, text: string) => void;
}) {
  const messages = groupPromptMessages(blocks, promptBlockRole, component);
  return (
    <div aria-label="Prompt instructions" className="grid min-w-0 gap-4">
      {messages.map(({ role, items: message }) => {
        const title = component ? 'Component text' : PROMPT_MESSAGES[role];
        const afterId = message[message.length - 1]?.id;
        const includeAfter = message.some(block => block.id === selectedBlock) ? selectedBlock : afterId;
        return (
          <section key={message[0]?.id ?? role} aria-label={title + ' instructions'} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
            <header className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
              <h2 className="text-sm font-semibold">{title}</h2>
              {!readOnly && <div className="flex flex-wrap items-center gap-1.5">
                <Button type="button" variant="ghost" size="sm" disabled={atLimit}
                  aria-label={'Add text to ' + title} onClick={() => onAddText(role, afterId)}>
                  <Plus aria-hidden="true"/>Add text
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={atLimit}
                  aria-label={'Insert component in ' + title} onClick={() => onInclude(role, includeAfter)}>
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
                  const introduction = block.kind === 'context' ? block.context?.introduction : block.instructionIntroduction;
                  return (
                    <div key={block.id} className="grid min-w-0 gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-sm">
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                        <span className="break-words">{label}</span>
                        {!readOnly && <Button type="button" variant="ghost" size="sm" aria-label={'Configure ' + label}
                          onClick={() => onInput(block.id)}>Configure input</Button>}
                      </div>
                      {introduction !== undefined && (readOnly ? <p className="whitespace-pre-wrap break-words">{introduction}</p> :
                        <div className="grid gap-1 border-t border-border pt-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-muted-foreground">
                              {block.kind === 'context' ? 'Introduction when context is present' : 'Introduction when instructions are present'}
                            </span>
                            <Button type="button" size="sm" variant="ghost" disabled={!introduction.trim()}
                              aria-label={'Copy ' + label + ' introduction'} onClick={() => onCopy(introduction)}>
                              <Clipboard aria-hidden="true"/>Copy
                            </Button>
                          </div>
                          <textarea aria-label={label + ' introduction'} className={promptFieldClass + ' min-h-16 resize-y'}
                            value={introduction} maxLength={MAX_PROMPT_DESCRIPTION} onFocus={() => onFocus(block.id)}
                            onChange={event => onIntroduction(block.id, event.target.value)} />
                        </div>)}
                    </div>
                  );
                }
                if (readOnly) return block.text && <p key={block.id} className="whitespace-pre-wrap break-words text-sm">{block.text}</p>;
                return (
                  <div key={block.id} className="grid gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">{block.showLabel !== false ? label : ''}</span>
                      <Button type="button" size="sm" variant="ghost" disabled={!block.text.trim()} aria-label={'Copy ' + label + ' instructions'}
                        onClick={() => onCopy(block.text)}><Clipboard aria-hidden="true"/>Copy</Button>
                    </div>
                    <textarea aria-label={label} className={promptFieldClass + ' min-h-28 resize-y leading-relaxed'}
                      maxLength={MAX_PROMPT_TEXT} value={block.text} onFocus={() => onFocus(block.id)}
                      onPaste={event => {
                        const { selectionStart, selectionEnd } = event.currentTarget;
                        if (onPaste(block.id, event.clipboardData.getData('text/plain'), selectionStart, selectionEnd)) event.preventDefault();
                      }}
                      onChange={event => onText(block.id, event.target.value)} />
                  </div>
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
  const copiedReference = readPromptComponentReference(query);
  const matches = entries.filter(entry => copiedReference ? entry.node.id === copiedReference :
    entry.path.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Insert component</DialogTitle>
          <DialogDescription>Choose a saved component for {title}.</DialogDescription>
        </DialogHeader>
        <input className={promptFieldClass} type="search" aria-label="Find prompt components" placeholder="Search or paste a component reference"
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
