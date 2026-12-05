'use client';

import {useState, type Ref} from 'react';
import {BookOpen, Check, LayoutGrid, PanelRight, Save} from 'lucide-react';
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover';
import type {ViewMode} from '@/lib/kachamak/types';

export type WorkspacePhonePanel = 'browse' | 'details';
export type WorkspaceViewOption = {key: ViewMode; label: string};

const control = 'flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-xs text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-expanded:bg-amber-400/15 aria-expanded:text-foreground';

export function WorkspacePhoneNavigation({panel,browse,browseRef,details,detailsRef,modes,mode,onMode,onSave}: {
  panel: WorkspacePhonePanel | null;
  browse: {id: string; label: string; open: () => void};
  browseRef: Ref<HTMLButtonElement>;
  details?: {id: string; open: () => void};
  detailsRef: Ref<HTMLButtonElement>;
  modes: WorkspaceViewOption[];
  mode: ViewMode;
  onMode: (mode: ViewMode) => void;
  onSave?: () => void;
}) {
  const [viewOpen,setViewOpen]=useState(false);
  return <nav data-workspace-chrome aria-label="Workspace navigation"
    className="grid shrink-0 auto-cols-fr grid-flow-col gap-0.5 border-t border-border bg-background px-1 pt-0.5 pb-[max(.125rem,env(safe-area-inset-bottom))] md:hidden">
    <button ref={browseRef} type="button" className={control} onClick={browse.open}
      aria-label={browse.label} aria-expanded={panel==='browse'} aria-controls={panel==='browse'?browse.id:undefined}>
      <BookOpen className="size-5" aria-hidden="true"/>Browse
    </button>
    {modes.length>0&&<Popover open={viewOpen} onOpenChange={setViewOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={control} aria-label="View mode">
          <LayoutGrid className="size-5" aria-hidden="true"/><span className="max-w-full truncate">{modes.find(item=>item.key===mode)?.label??'View'}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-44 max-w-[calc(100vw-1rem)] p-1.5 md:hidden">
        <div role="group" aria-label="Workspace view modes">
          {modes.map(item=><button key={item.key} type="button" aria-pressed={item.key===mode}
            onClick={()=>{onMode(item.key);setViewOpen(false);}}
            className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-muted aria-pressed:bg-amber-400/15">
            {item.label}{item.key===mode&&<Check className="ml-auto size-4" aria-hidden="true"/>}
          </button>)}
        </div>
      </PopoverContent>
    </Popover>}
    {details&&<button ref={detailsRef} type="button" className={control} onClick={details.open}
      aria-expanded={panel==='details'} aria-controls={panel==='details'?details.id:undefined}>
      <PanelRight className="size-5" aria-hidden="true"/>Details
    </button>}
    {onSave&&<button type="button" className={control} onClick={onSave}><Save className="size-5" aria-hidden="true"/>Save</button>}
  </nav>;
}
