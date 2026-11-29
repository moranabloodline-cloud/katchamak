"use client";

import { Button } from '@/components/ui/button';
import { MAX_PROMPT_TEXT, type PromptSceneBeat } from '@/lib/kachamak/prompt-composition';
import { ProjectNotePicker, type NotePickerSource } from './ProjectNotePicker';
import { promptFieldClass as fieldClass } from './PromptChoices';

export function PromptSceneBeatFields({ value, onChange, binder, scenePath, previousTitle, hasPersonas, inputRef }: {
  value: PromptSceneBeat;
  onChange: (patch: PromptSceneBeat) => void;
  binder: NotePickerSource;
  scenePath?: string;
  previousTitle?: string;
  hasPersonas: boolean;
  inputRef: (element: HTMLElement | null) => void;
}) {
  return (
    <section ref={inputRef} tabIndex={-1} aria-label="Scene beat"
      className="grid min-w-0 gap-3 rounded-md border border-border bg-background/70 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">Scene beat</h3>
        <ProjectNotePicker sources={[binder]} excluded={value.sceneId ? [value.sceneId] : []}
          buttonLabel="Choose scene from Binder" buttonText="Binder scene" label="Choose scene from Binder" searchPath
          onPick={sceneId => onChange({ sceneId, usePreviousScene: undefined })} />
        {scenePath && <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ sceneId: undefined, usePreviousScene: undefined })}>
          Clear scene
        </Button>}
      </div>
      {scenePath && <p className="break-words text-xs text-muted-foreground">{scenePath}</p>}
      <div className="grid min-w-0 gap-2 @sm:grid-cols-2">
        <label className="grid min-w-0 gap-1 text-xs">
          Point of view
          <input className={fieldClass} maxLength={150} value={value.pointOfView ?? ''}
            onChange={event => onChange({ pointOfView: event.target.value })} />
        </label>
        <label className="grid min-w-0 gap-1 text-xs">
          Tense
          <select className={fieldClass} value={value.tense ?? ''}
            onChange={event => {
              const tense = event.target.value;
              onChange({ tense: tense === 'past tense' || tense === 'present tense' ? tense : undefined });
            }}>
            <option value="">Select tense</option>
            <option value="past tense">Past tense</option>
            <option value="present tense">Present tense</option>
          </select>
        </label>
      </div>
      <label className="grid min-w-0 gap-1 text-xs">
        Beat
        <textarea className={fieldClass + ' min-h-20 resize-y'} value={value.beat ?? ''} maxLength={MAX_PROMPT_TEXT}
          onChange={event => onChange({ beat: event.target.value })} />
      </label>
      {hasPersonas && <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" className="accent-primary" checked={value.includePersonas ?? false}
          onChange={event => onChange({ includePersonas: event.target.checked })} />
        Include saved Personas
      </label>}
      <details className="min-w-0">
        <summary className="cursor-pointer text-xs font-medium">Text before the beat</summary>
        <div className="mt-2 grid gap-2">
          <textarea className={fieldClass + ' min-h-16 resize-y'} aria-label="Text before the beat"
            placeholder="Paste an excerpt to use as the preceding prose." value={value.textBefore ?? ''} maxLength={MAX_PROMPT_TEXT}
            onChange={event => onChange({ textBefore: event.target.value })} />
          {previousTitle && <label className="flex items-start gap-2 text-xs">
            <input type="checkbox" className="accent-primary" checked={value.usePreviousScene ?? false}
              onChange={event => onChange({ usePreviousScene: event.target.checked })} />
            <span>Use {previousTitle} as preceding prose when it has the same point of view</span>
          </label>}
        </div>
      </details>
    </section>
  );
}
