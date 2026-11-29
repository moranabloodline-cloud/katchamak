"use client";

import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openProjectNote } from '@/lib/kachamak/note-navigation';
import { promptBlockLabel, type PromptLibraryEntry, type ResolvedPromptInput } from '@/lib/kachamak/prompt-composition';

function ReferenceList({ title, entries, empty }: { title: string; entries: PromptLibraryEntry[]; empty: string }) {
  return (
    <section aria-label={title} className="grid min-w-0 gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {entries.length ? <ul className="divide-y divide-border rounded-md border border-border">
        {entries.map(({ node, path }) => <li key={node.id}>
          <button type="button" data-demo-view-action onClick={() => openProjectNote(node.id)}
            className="flex w-full min-w-0 items-start justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted">
            <span className="break-words">{path}</span><ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true"/>
          </button>
        </li>)}
      </ul> : <p className="text-sm text-muted-foreground">{empty}</p>}
    </section>
  );
}

export function PromptAdvanced({ inputs, included, usages, readOnly, onConfigure }: {
  inputs: ResolvedPromptInput[];
  included: PromptLibraryEntry[];
  usages?: PromptLibraryEntry[];
  readOnly: boolean;
  onConfigure: (id: string) => void;
}) {
  return (
    <div className="grid min-w-0 content-start gap-5 rounded-lg border border-border bg-card p-4">
      <section aria-label="Input definitions" className="grid min-w-0 gap-2">
        <h2 className="text-sm font-semibold">Inputs</h2>
        {!inputs.length && <p className="text-sm text-muted-foreground">No inputs defined.</p>}
        {inputs.map(({ key, block, from }) => (
          <div key={key} className="grid gap-1.5 rounded-md border border-border bg-background/70 p-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <h3 className="min-w-0 break-words font-medium">{promptBlockLabel(block)}</h3>
              {!from && !readOnly && <Button type="button" variant="ghost" size="sm" className="h-auto px-1.5 py-0.5 text-xs"
                aria-label={'Edit input ' + promptBlockLabel(block)} onClick={() => onConfigure(block.id)}>Edit</Button>}
            </div>
            {block.description && <p className="break-words text-xs text-muted-foreground">{block.description}</p>}
            {from && <Button type="button" data-demo-view-action variant="ghost" size="sm"
              className="h-auto justify-self-start whitespace-normal px-1.5 py-0.5 text-left text-xs"
              onClick={() => openProjectNote(from.node.id)}>
              <ArrowUpRight aria-hidden="true"/>From {from.node.title}
            </Button>}
          </div>
        ))}
      </section>
      <ReferenceList title="Included Components" entries={included} empty="No components included yet."/>
      {usages && <ReferenceList title="Usages" entries={usages} empty="This component has no usages yet."/>}
    </div>
  );
}
