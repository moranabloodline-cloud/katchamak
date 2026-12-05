"use client";
import {useKachamak} from '@/lib/kachamak/store';
export function WorkspaceBrand({compact}: {compact: boolean}) {
  const closeNovel=useKachamak(s=>s.closeNovel);
  return (
    <button type="button" aria-label="Back to dashboard" title="Dashboard" onClick={closeNovel}
      className="flex min-w-0 flex-1 items-center gap-0.5 rounded text-left hover:opacity-80 focus-visible:outline-2 focus-visible:outline-amber-400 @[205px]:gap-2">
      <img src="/draftopus-logo.png" alt="" width={48} height={48}
        className={`shrink-0 object-contain ${compact ? 'size-[26px]' : 'size-7 @max-[145px]:size-6 @[205px]:size-10 xl:@[220px]:size-12'}`}/>
      {!compact && <span className="hidden min-w-0 truncate text-[clamp(1rem,11cqi,1.625rem)] @max-[145px]:text-[13px] font-bold leading-none text-foreground md:inline">Draftopus</span>}
    </button>
  );
}
