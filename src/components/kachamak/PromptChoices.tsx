"use client";

import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  MAX_PROMPT_CHOICES, MAX_PROMPT_CHOICE_TEXT, MAX_PROMPT_LABEL,
  makePromptOption, promptWordMultiplier, selectedPromptChoices, togglePromptChoice,
  type PromptChoices, type PromptOption, type PromptTextBlock, type PromptWordMultiplier,
} from '@/lib/kachamak/prompt-composition';

export const promptFieldClass = 'w-full min-w-0 rounded-md border border-border bg-background px-2.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';

const optionLabel = (option: PromptOption) => option.label.trim() || 'Untitled choice';

export function PromptChoiceControl({ label, choices, selected, onSelect, onClear }: {
  label: string;
  choices: PromptChoices;
  selected: string[];
  onSelect: (id: string) => void;
  onClear: () => void;
}) {
  if (choices.presentation === 'select' && !choices.multiple) {
    return <select className={promptFieldClass} aria-label={label} value={selected[0] ?? ''}
      onChange={event => {
        const id = event.currentTarget.value;
        if (id) onSelect(id);
        else onClear();
      }}>
      <option value="">Select a choice</option>
      {choices.options.map(option => <option key={option.id} value={option.id}>{optionLabel(option)}</option>)}
    </select>;
  }
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {choices.options.map(option => (
        <Button key={option.id} type="button" size="sm" variant="outline"
          className="h-auto min-h-8 max-w-full whitespace-normal text-left aria-pressed:border-amber-600/80 aria-pressed:bg-amber-500/20 aria-pressed:text-amber-950 dark:aria-pressed:border-amber-400/60 dark:aria-pressed:bg-amber-400/15 dark:aria-pressed:text-amber-200"
          aria-pressed={selected.includes(option.id)} onClick={() => onSelect(option.id)}>
          {optionLabel(option)}
        </Button>
      ))}
      <Button type="button" size="sm" variant="ghost" onClick={onClear}>Clear</Button>
    </div>
  );
}

const emptyChoices: PromptChoices = { options: [], defaults: [], multiple: false, combineWithText: true };

export function PromptChoiceSettings({ block, onChange }: {
  block: PromptTextBlock;
  onChange: (change: Partial<Pick<PromptTextBlock, 'choices' | 'text'>>) => void;
}) {
  const choices = block.choices ?? emptyChoices;
  const selected = selectedPromptChoices(choices, block.text).map(option => option.id);
  const save = (change: Partial<PromptChoices>) => onChange({ choices: { ...choices, ...change } });
  const updateOption = (id: string, change: Partial<PromptOption>) =>
    save({ options: choices.options.map(option => option.id === id ? { ...option, ...change } : option) });

  return (
    <fieldset className="grid min-w-0 gap-2 rounded-lg border border-border p-2.5">
      <legend className="px-1 text-xs font-medium text-muted-foreground">
        {choices.presentation === 'select' && !choices.multiple ? 'Dropdown choices' : 'Choice buttons'}
      </legend>
      {choices.options.length > 0 && <>
        <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" className="mt-0.5 accent-primary" checked={choices.multiple} onChange={event => {
            const multiple = event.target.checked;
            save({ multiple, defaults: multiple ? selected : selected.slice(0, 1) });
          }} />
          Allow multiple choices
        </label>
        {block.format !== 'workshop-feedback' && <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" className="mt-0.5 accent-primary" checked={choices.combineWithText} onChange={event => {
            const combineWithText = event.target.checked;
            save({ combineWithText, defaults: !combineWithText && block.text.trim() ? [] : choices.defaults });
          }} />
          Combine choices with custom text
        </label>}
        <div className="grid gap-1 border-y border-border py-2">
          <span className="text-xs text-muted-foreground">Default choices</span>
          <PromptChoiceControl label="Default choices" choices={choices} selected={selected}
            onSelect={id => onChange({
              choices: { ...choices, defaults: togglePromptChoice(choices, selected, id) },
              ...(choices.combineWithText ? {} : { text: '' }),
            })}
            onClear={() => save({ defaults: [] })} />
        </div>
      </>}
      {choices.options.map(option => (
        <details key={option.id} className="rounded-md border border-border bg-background/60">
          <summary className="cursor-pointer break-words px-2.5 py-1.5 text-xs">{optionLabel(option)}</summary>
          <div className="grid gap-2 border-t border-border p-2">
            <label className="grid gap-1">
              <span className="text-xs text-muted-foreground">Button label</span>
              <input className={promptFieldClass} maxLength={MAX_PROMPT_LABEL} value={option.label}
                onChange={event => updateOption(option.id, { label: event.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-muted-foreground">Text to insert</span>
              <textarea className={promptFieldClass + ' min-h-16 resize-y'} maxLength={MAX_PROMPT_CHOICE_TEXT} value={option.text}
                placeholder="Optional. Uses the button label if empty."
                onChange={event => updateOption(option.id, { text: event.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-muted-foreground">Target from source length</span>
              <select className={promptFieldClass} value={promptWordMultiplier(option)}
                onChange={event => updateOption(option.id, { wordMultiplier: Number(event.target.value) as PromptWordMultiplier })}>
                <option value={0}>No word target</option>
                <option value={0.25}>¼ source words</option>
                <option value={0.5}>½ source words</option>
                <option value={2}>2× source words</option>
                <option value={3}>3× source words</option>
              </select>
            </label>
            <Button type="button" size="sm" variant="ghost" className="justify-self-start text-destructive"
              aria-label={'Remove choice ' + optionLabel(option)} onClick={() => save({
                options: choices.options.filter(item => item.id !== option.id),
                defaults: choices.defaults.filter(id => id !== option.id),
              })}><X aria-hidden="true" />Remove choice</Button>
          </div>
        </details>
      ))}
      <Button type="button" size="sm" variant="outline" className="justify-self-start" disabled={choices.options.length >= MAX_PROMPT_CHOICES}
        onClick={() => save({ options: [...choices.options, makePromptOption()] })}><Plus aria-hidden="true" />Add choice</Button>
    </fieldset>
  );
}
