'use client';

import {useState, type ReactNode} from 'react';
import {CalendarCog} from 'lucide-react';
import {dateToMinute, formatDate, minutesPerDay, minuteToDate, TIMELINE_LIMIT, type StoryCalendar} from '@/lib/kachamak/story-calendar';
import {DateFields} from './TimelineEventEditor';
import {timeButton} from './CalendarSettings';
import type {NoteNode} from '@/lib/kachamak/types';
import type {TimelineDisplay} from '@/lib/kachamak/story-calendar';

export const timelineDisplays = [['axis', 'Timeline'], ['calendar', 'Calendar'], ['chronicle', 'Cards']] as const;
export type DisplayRange = {start: number; end: number};
function RangeFields({calendar, initial, onApply, onClear}: {
  calendar: StoryCalendar; initial: DisplayRange; onApply: (range: DisplayRange) => void; onClear?: () => void;
}) {
  const [from, setFrom] = useState(() => minuteToDate(calendar, initial.start));
  const [to, setTo] = useState(() => minuteToDate(calendar, initial.end));
  const [error, setError] = useState('');
  return <form data-demo-view-action className="space-y-3" onSubmit={e => {
    e.preventDefault();
    try {
      const start = dateToMinute(calendar, {...from, hour: 0, minute: 0});
      const end = Math.min(TIMELINE_LIMIT, dateToMinute(calendar, {...to, hour: 0, minute: 0}) + minutesPerDay(calendar) - 1);
      if (end < start) throw new Error('The end date must be on or after the start date.');
      onApply({start, end});
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Choose valid dates.'); }
  }}>
    <DateFields label="From" calendar={calendar} value={from} onChange={value=>{setFrom(value);setError('');}}/>
    <DateFields label="Through" calendar={calendar} value={to} onChange={value=>{setTo(value);setError('');}}/>
    {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
    <div className="flex items-center justify-between">
      <button type="button" disabled={!onClear} className={timeButton} onClick={onClear}>Clear range</button>
      <button type="submit" className={timeButton}>Apply range</button>
    </div>
  </form>;
}

type Display = typeof timelineDisplays[number][0];

export function TimelineTools({calendar, roots, root, range, initialRange, readOnly, mode, onDisplay, noteActions, dateNavigation, displayOptions, links, onCalendar, onPickRoot, onRange}: {
  calendar: StoryCalendar; roots: NoteNode[]; root: NoteNode | null; range: DisplayRange | null; initialRange: DisplayRange;
  readOnly: boolean; mode: Display; onDisplay: (display: Display) => void;
  noteActions: ReactNode; dateNavigation: ReactNode; displayOptions: Record<Display, ReactNode>; links?: ReactNode;
  onCalendar: () => void; onPickRoot: (id: string | null) => void;
  onRange: (value: DisplayRange | null) => void;
}) {
  // Keep the hierarchy keyboard accessible with a native select.
  const nestedOptions=(nodes:NoteNode[],depth=0):ReactNode=>nodes.flatMap(node=>[
    <option key={node.id} value={node.id}>{' '.repeat(Math.min(depth, 8))}{node.title}</option>,
    nestedOptions(node.children,depth+1),
  ]);
  return <div aria-label="Timeline tools" className="space-y-4 text-sm">
    {links}
    <section aria-label="Timeline scope" className="grid gap-2">
      <label className="grid gap-1 font-medium">Timeline root
        <select data-demo-view-action aria-label="Select timeline root" className="min-w-0 rounded border border-border bg-background px-2 py-1.5 text-xs" value={root?.id??''}
          onChange={event=>onPickRoot(event.target.value||null)}>
          <option value="">Follow tree selection</option>
          {nestedOptions(roots)}
        </select>
      </label>
      {noteActions}
      <details className="rounded-md border border-border bg-card/30 p-2.5">
        <summary className="cursor-pointer select-none font-medium">Date range{range ? ' · filtered' : ''}</summary>
        <div className="mt-3"><RangeFields key={initialRange.start+':'+initialRange.end} calendar={calendar} initial={range??initialRange} onApply={onRange} onClear={range?()=>onRange(null):undefined}/></div>
      </details>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarCog className="size-4 shrink-0"/>
        {readOnly ? calendar.name : <button type="button" className="text-left hover:text-foreground hover:underline" onClick={onCalendar}>{calendar.name}</button>}
      </div>
    </section>
    {timelineDisplays.map(([key,label])=><section key={key} aria-label={label+' options'}
      className={`grid gap-2 rounded-lg border px-3 py-2.5 ${mode===key?'border-amber-500/45 bg-amber-400/[.05]':'border-border'}`}>
      <button type="button" data-demo-view-action aria-pressed={mode===key} onClick={()=>onDisplay(key)}
        className="text-left font-semibold hover:text-amber-300 aria-pressed:text-amber-300">{label}</button>
      {displayOptions[key]}
      {mode===key&&dateNavigation}
    </section>)}
  </div>;
}
