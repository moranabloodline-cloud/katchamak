'use client';

import {useState, type ReactNode} from 'react';
import {CalendarCog} from 'lucide-react';
import {dateToMinute, formatDate, minutesPerDay, minuteToDate, TIMELINE_LIMIT, type StoryCalendar} from '@/lib/kachamak/story-calendar';
import {DateFields} from './TimelineEventEditor';
import {timeButton} from './CalendarSettings';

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

export function TimelineTools({calendar, range, initialRange, readOnly, mode, onDisplay, noteActions, dateNavigation, displayOptions, links, onCalendar, onRange}: {
  calendar: StoryCalendar; range: DisplayRange | null; initialRange: DisplayRange;
  readOnly: boolean; mode: Display; onDisplay: (display: Display) => void;
  noteActions: ReactNode; dateNavigation: ReactNode; displayOptions: Record<Display, ReactNode>; links?: ReactNode;
  onCalendar: () => void;
  onRange: (value: DisplayRange | null) => void;
}) {
  return <div aria-label="Timeline tools" className="space-y-4 text-sm">
    {links}
    <section aria-label="Timeline scope" className="grid gap-2">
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
