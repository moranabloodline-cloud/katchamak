'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { initializeWebLibrary, useWebLibrary, saveWebLibrary, reloadWebLibrary, refreshWebLibrary, projectAttachments, addProjectAttachment, downloadAttachment, keepLibraryConflictDraft } from '@/lib/kachamak/cloud-library';
import { ProjectCloudPanel } from './ProjectCloudPanel';
import { useKachamak } from '@/lib/kachamak/store';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { DraftopusLoading } from './DraftopusLoading';
import { LocalRecovery, LocalRecoveryNotice } from './LocalRecovery';
import { useLocalRecovery } from '@/lib/kachamak/local-recovery';
import { checkpointLocalDraft, exportPendingBackups } from '@/lib/kachamak/cloud-library';
export function LibrarySaveStatus() {
  const state = useWebLibrary();
  return <>{state.retrying ? 'Retrying save…' : state.error ? 'Save failed' : state.busy || state.pending ? 'Saving…' : state.onDevice ? 'Saved on this device' : 'Saved to your account'}</>;
}

export function WebLibraryStorage({ children }: { children: ReactNode }) {
  const state = useWebLibrary();
  const [reviewOpen,setReviewOpen] = useState(false);
  const [reviewing,setReviewing] = useState(false);
  const [reviewError,setReviewError] = useState('');
  const hasRecoveryIssue = useLocalRecovery(s => !!s.owner && (s.drafts.length > 0 || !!s.error));
  async function keepDraft() {
    if (reviewing) return;
    setReviewing(true);
    setReviewError('');
    try { await keepLibraryConflictDraft(); setReviewOpen(false); }
    catch (error) { setReviewError(error instanceof Error ? error.message : String(error)); }
    finally { setReviewing(false); }
  }
  useEffect(() => { void initializeWebLibrary().catch(() => {}); }, []);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') void refreshWebLibrary().catch(() => {}); };
    const interval = setInterval(refresh, 4000);
    window.addEventListener('focus', refresh); document.addEventListener('visibilitychange', refresh);
    const closing = (event: BeforeUnloadEvent) => { const s = useWebLibrary.getState(); if (s.pending || s.busy) { void checkpointLocalDraft(); event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', closing);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); window.removeEventListener('beforeunload', closing); };
  }, []);
  if (!state.ready && (state.busy || !state.error)) return <DraftopusLoading />;
  if (!state.ready) return <main className="grid min-h-dvh place-items-center bg-[#0d0d0d] px-6 py-10 text-stone-100">
    <section className="w-full max-w-md space-y-4 rounded-xl border border-white/10 bg-[#151515] p-6 sm:p-8">
      <img src="/draftopus-logo.png" alt="" width={36} height={36} className="size-9 object-contain" />
      <h1 className="font-serif text-xl font-semibold">Could not open your library</h1>
      <p role="alert" className="break-words text-sm text-stone-300">{state.error}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void initializeWebLibrary().catch(() => {})} className="rounded-md bg-amber-400 px-4 py-2 text-sm font-medium text-black hover:bg-amber-300">Retry</button>
        <a href="/" target="_top" className="rounded-md px-3 py-2 text-sm text-stone-200 hover:bg-white/10">Sign in</a>
      </div>
      {hasRecoveryIssue && <details className="text-sm">
        <summary className="cursor-pointer text-amber-200">Local draft options</summary>
        <div className="mt-3"><LocalRecovery /></div>
      </details>}
    </section>
  </main>;
  return <>
    <LocalRecoveryNotice />
    {children}
    {state.error && <div role={state.retrying ? "status" : "alert"} className={`fixed inset-x-0 bottom-8 z-[100] flex max-h-[50dvh] flex-wrap items-center gap-3 overflow-auto p-3 text-sm ${state.retrying ? "bg-amber-950 text-amber-100" : "bg-red-950 text-red-100"}`}>
      <span className="min-w-0 flex-[1_1_18rem] break-words">{state.retrying ? "Save interrupted. Retrying automatically..." : state.error}</span>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {state.needsReview
          ? <button onClick={() => {setReviewError('');setReviewOpen(true);}} className="underline">Review save conflict</button>
          : <button onClick={() => void saveWebLibrary().catch(e => toast.error(String(e)))} className="underline">Retry save</button>}
        <button onClick={() => void exportPendingBackups().catch(e => toast.error(String(e)))} className="underline">Export backups</button>
      </div>
    </div>}
    <Dialog open={reviewOpen && state.needsReview} onOpenChange={open => {if(!reviewing)setReviewOpen(open);}}>
      <DialogContent aria-busy={reviewing}>
        <DialogHeader>
          <DialogTitle>Review save conflict</DialogTitle>
          <DialogDescription>Keep a copy of your current edits in Local recovery on this browser. Continue with the saved library and apply changes that can be combined safely.</DialogDescription>
        </DialogHeader>
        {reviewError && <p role="alert" className="break-words text-sm text-destructive">{reviewError}</p>}
        <DialogFooter className="flex-wrap">
          <button type="button" disabled={reviewing} className="rounded-md border border-border px-3 py-2 text-sm disabled:opacity-50"
            onClick={() => void exportPendingBackups().catch(e => setReviewError(String(e)))}>Export backups</button>
          <button type="button" disabled={reviewing} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50"
            onClick={() => void keepDraft()}>{reviewing ? 'Keeping draft…' : 'Keep draft and continue'}</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
export function CloudStorageControls({accountId}:{accountId:string}) {
  const email = useWebLibrary(s => s.email), active = useKachamak(s => s.activeNovelId);
  const owner=useLocalRecovery(s=>s.owner);
  return <StorageActions key={JSON.stringify([owner, active])} accountId={accountId} email={email} active={active} />;
}

function StorageActions({ accountId, email, active }: { accountId:string; email: string; active: string | null }) {
  const device=useWebLibrary(s=>s.onDevice);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<Awaited<ReturnType<typeof projectAttachments>>>([]);
  const [action, setAction] = useState('');
  const running = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const run = async (label: string, fn: () => Promise<unknown>) => {
    if (running.current) return;
    running.current = true;
    setAction(label);
    try { await fn(); }
    catch (error) { toast.error(String(error)); }
    finally {
      running.current = false;
      setAction('');
    }
  };
  const busy = action !== '';
  const buttonClass = 'rounded-full border border-border bg-card px-3 py-1.5 hover:bg-muted disabled:opacity-50';
  return <>
    <p className="break-words text-sm text-muted-foreground">Signed in as {email}</p>
    <p className="text-sm">{device?'Your projects are saved in this browser. Export backups before clearing browser data or changing devices.':'Your existing account library keeps its projects and attachments.'}</p>
    <div className="flex flex-wrap gap-2 text-xs">
      <button disabled={busy} className={buttonClass} onClick={() => void run('Saving…', async () => { await saveWebLibrary(); toast.success(device?'Saved on this device.':'Saved to your account.'); })}>Save now</button>
      <button disabled={busy} className={buttonClass} onClick={() => void run('Reloading library…', async () => { await saveWebLibrary(); await reloadWebLibrary(); toast.success('Library reloaded.'); })}>Reload library</button>
      <button disabled={busy} className={buttonClass} onClick={()=>void run('Exporting projects…',exportPendingBackups)}>Export project JSON</button>
      {active && <button disabled={busy} className={buttonClass} onClick={() => void run('Opening project files…', async () => { await saveWebLibrary(); setFiles(await projectAttachments(active)); setOpen(true); })}>Project files</button>}
    </div>
    {!open && <p role="status" className={action ? 'text-xs text-muted-foreground' : 'sr-only'}>{action}</p>}
    <Dialog open={open} onOpenChange={(next) => { if (!busy || next) setOpen(next); }}>
      <DialogContent className="border-white/10 bg-[#1b1b1b]" aria-busy={busy}>
        <DialogHeader><DialogTitle>Project files</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{device?'Project files are stored on this device. Download attachments separately when exporting project JSON.':'Attachments are stored privately in your existing account library.'}</p>
        <input ref={input} disabled={busy} type="file" className="sr-only" aria-label="Add project file" onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void run('Adding file…', async () => {
            await addProjectAttachment(file, active);
            setFiles(await projectAttachments(active));
          });
        }} />
        <button disabled={busy} onClick={() => input.current?.click()} className="rounded bg-amber-400 px-3 py-2 text-black disabled:opacity-50">{busy ? action : 'Add file'}</button>
        <ul className="max-h-80 overflow-auto">{files.map(file => <li key={file.id}><button disabled={busy} className="block break-words py-2 text-amber-200 underline" onClick={()=>active&&void run('Downloading…',()=>downloadAttachment(file.id,file.name,active))}>{file.name}</button></li>)}</ul>
        {!files.length && <p>No files yet.</p>}
      </DialogContent>
    </Dialog>
    <ProjectCloudPanel accountId={accountId}/>
  </>;
}
