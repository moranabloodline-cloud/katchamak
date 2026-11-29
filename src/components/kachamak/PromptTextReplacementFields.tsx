"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { MAX_PROMPT_TEXT, type PromptTextReplacement } from '@/lib/kachamak/prompt-composition';
import { ProjectNotePicker, type NotePickerSource } from './ProjectNotePicker';
import { promptFieldClass as fieldClass } from './PromptChoices';

export function PromptTextReplacementFields({ label, value, onChange, binder, binderPath, binderText, hasPersonas, inputRef }: {
  label: string;
  value: PromptTextReplacement;
  onChange: (patch: PromptTextReplacement) => void;
  binder: NotePickerSource;
  binderPath?: string;
  binderText: string;
  hasPersonas: boolean;
  inputRef: (element: HTMLElement | null) => void;
}) {
  const [mark, setMark] = useState<{ source: string; start: number; end: number }>();
  const selected = mark?.source === binderText ? binderText.slice(mark.start, mark.end).trim() : '';
  const changeSource = (noteId?: string) => {
    setMark(undefined);
    onChange({ noteId, text: undefined, textBefore: undefined, textAfter: undefined, pointOfView: undefined });
  };
  const useSelection = () => {
    if (!mark || !selected) return;
    onChange({
      text: selected,
      textBefore: binderText.slice(0, mark.start),
      textAfter: binderText.slice(mark.end),
    });
  };

  return (
    <section ref={inputRef} tabIndex={-1} aria-label={label}
      className="grid min-w-0 gap-3 rounded-md border border-border bg-background/70 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">{label}</h3>
        <ProjectNotePicker sources={[binder]} excluded={value.noteId ? [value.noteId] : []}
          buttonLabel="Choose text from Binder" buttonText="Binder text" label="Choose text from Binder" searchPath
          onPick={changeSource} />
        {(binderPath || value.text) && <Button type="button" size="sm" variant="ghost" onClick={() => changeSource()}>
          Clear passage
        </Button>}
      </div>
      {binderPath && <div className="grid min-w-0 gap-2">
        <p className="break-words text-xs text-muted-foreground">{binderPath}</p>
        {binderText ? <>
          <label className="grid min-w-0 gap-1 text-xs">
            Mark text in the Binder passage
            <textarea key={value.noteId} readOnly className={fieldClass + ' min-h-28 resize-y'} value={binderText}
              onSelect={event => {
                const { selectionStart, selectionEnd } = event.currentTarget;
                setMark({ source: binderText, start: selectionStart, end: selectionEnd });
              }} />
          </label>
          <Button type="button" size="sm" variant="outline" className="justify-self-start"
            disabled={!selected} onClick={useSelection}>Use selection</Button>
        </> : <p className="text-xs text-muted-foreground">This Binder note has no text.</p>}
      </div>}
      <label className="grid min-w-0 gap-1 text-xs">
        Selected text
        <textarea className={fieldClass + ' min-h-16 resize-y'} placeholder="Paste selected text here."
          value={value.text ?? ''} maxLength={MAX_PROMPT_TEXT} onChange={event => onChange({
            text: event.target.value, textBefore: undefined, textAfter: undefined,
            ...(event.target.value.trim() ? {} : { pointOfView: undefined }),
          })} />
      </label>
      {!!value.text?.trim() && <label className="grid min-w-0 gap-1 text-xs">
        Point of view (optional)
        <input className={fieldClass} maxLength={150} value={value.pointOfView ?? ''}
          onChange={event => onChange({ pointOfView: event.target.value })} />
      </label>}
      {hasPersonas && <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" className="accent-primary" checked={value.includePersonas ?? false}
          onChange={event => onChange({ includePersonas: event.target.checked })} />
        Include saved Personas
      </label>}
    </section>
  );
}
