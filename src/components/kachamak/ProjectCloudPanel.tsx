'use client';
import {useEffect,useState} from 'react';
import {useKachamak} from '@/lib/kachamak/store';
import {projectCloudView,readCloudHistory,removeCloudVersionHistory,restoreCloudCopy,selectCloudProject,keepBothCloudVersions,useWebLibrary,exportCloudVersion,acknowledgeCloudNotice} from '@/lib/kachamak/cloud-library';

const button='rounded-md border border-border px-2 py-1 text-xs hover:bg-muted disabled:opacity-50';
const gb=(bytes:number)=>new Intl.NumberFormat(undefined,{maximumFractionDigits:3}).format(bytes/1e9)+' GB';
type View=Awaited<ReturnType<typeof projectCloudView>>;
type Version=Awaited<ReturnType<typeof readCloudHistory>>[number];
export function ProjectCloudPanel(){
  const books=useKachamak(s=>s.novels);
  const onDevice=useWebLibrary(s=>s.onDevice);
  const [view,setView]=useState<View|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [history,setHistory]=useState<{id:string;versions:Version[]}|null>(null);
  useEffect(()=>{
    let active=true,pending=false;
    const refresh=async()=>{if(pending)return;pending=true;try{const next=await projectCloudView();if(active)setView(next);}catch(e){if(active)setError(String(e));}finally{pending=false;}};
    void refresh();const interval=setInterval(()=>{if(document.visibilityState==='visible')void refresh();},30000);
    return ()=>{active=false;clearInterval(interval);};
  },[]);
  async function run(task:()=>Promise<unknown>){
    if(busy)return;setBusy(true);setError('');
    try{await task();setView(await projectCloudView());}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}
  }
  const status=view?.status, heads=status?.projects.filter(h=>!h.deleted)??[];
  const ids=[...new Set([...books.map(b=>b.id),...heads.map(h=>h.projectId)])];
  return <section className="space-y-3 border-t border-border pt-3 text-sm" aria-busy={busy}>
    <h3 className="font-semibold">Draftopus Cloud</h3>
    <p className="text-xs text-muted-foreground">Draftopus Cloud includes 10 GB shared across the projects you choose.</p>
    {view?.error&&<p className="text-xs text-muted-foreground">{view.error}</p>}
    {status&&<>
      <p>{gb(status.usedBytes)} used · {gb(status.remainingBytes)} available</p>
      <p className="text-xs text-muted-foreground">Changes in selected projects sync about every {status.syncIntervalSeconds??30} seconds while Draftopus is open and online. We keep up to {status.historyVersions??10} synchronized versions per project, including the current version. Older versions may be removed sooner when the separate history allowance fills.</p>
      <p className="text-xs text-muted-foreground">Current content, trash and files count toward your allowance. Shared content counts once. Version history uses {gb(status.historyBytes??0)} of separate storage.</p>
      {status.quotaBytes>0&&status.usedBytes/status.quotaBytes*100>=(status.warningPercent??85)&&<p role="status" className="text-xs text-amber-600 dark:text-amber-300">{status.remainingBytes===0?'Cloud storage is full.':'Cloud storage is nearly full.'} You can keep writing locally, export a saved project or remove a Cloud copy to free space.</p>}
      {status.prospectivePolicy&&status.paidThrough&&(!status.canWrite||status.scheduledCancelAt)&&<div role="status" className="space-y-2 rounded-md border border-border p-3">
        <p>{status.canWrite?'Cloud remains active through ':'The paid Cloud period ended on '}{new Date(status.paidThrough).toLocaleString()}.</p>
        {status.recoveryUntil&&<p className="text-xs">Your download period runs through {new Date(status.recoveryUntil).toLocaleString()}. Export each Cloud project below to keep its content and files.</p>}
        <p className="text-xs">{status.deleteNotBefore?'Cloud copies can be reviewed for deletion from '+new Date(status.deleteNotBefore).toLocaleString()+'.':'Deletion can only be reviewed after the recovery period and at least seven days after confirmed notice.'} Your device copies and Lifetime license are kept.</p>
        {!status.canWrite&&status.policyOrderId&&!status.noticeDeliveredAt&&<button className={button} disabled={busy} onClick={()=>void run(()=>acknowledgeCloudNotice(status.policyOrderId!,status.paidThrough!))}>Acknowledge recovery notice</button>}
      </div>}
      <p className="text-xs text-muted-foreground">{status.canWrite?'Choose which projects to synchronize on this device.':'Cloud writes are unavailable for this account.'}</p>
      <ul className="divide-y divide-border">{ids.map(id=>{
        const local=books.find(b=>b.id===id),job=view.jobs.find(j=>j.projectId===id),head=heads.find(h=>h.projectId===id);
        const stamp=job?.updatedAt ? new Date(job.updatedAt).toLocaleString():null;
        return <li key={id} className="space-y-2 py-3"><p className="break-words font-medium">{local?.title||head?.title||id}</p>
          <p className="text-xs text-muted-foreground">{job?.error|| (job?.enabled ? job.writeId ? 'Changes waiting to synchronize' : stamp?'Last synchronized '+stamp:'Synchronization enabled' : head?'Saved in Cloud':'On this device')}</p>
          {head&&status.prospectivePolicy&&status.policyAcceptedAt&&!status.canWrite&&
            (!head.createdAt||!(Date.parse(head.createdAt)>=status.policyAcceptedAt))&&
            <p className="text-xs text-muted-foreground">This existing Cloud copy is protected from removal after subscription expiry.</p>}
          <div className="flex flex-wrap gap-2">
            {local&&job?.enabled&&<button className={button} disabled={busy} onClick={()=>void run(()=>selectCloudProject(id,false))}>Stop syncing on this device</button>}
            {local&&status.canWrite&&(!job?.enabled||job.paused)&&<button className={button} disabled={busy} onClick={()=>void run(()=>selectCloudProject(id,true))}>{job?.enabled?'Retry synchronization':'Sync project'}</button>}
            {onDevice&&local&&head&&job?.paused&&head.revision>job.revision&&<button className={button} disabled={busy} onClick={()=>{if(window.confirm('Keep device edits as a separate local project and open the Cloud version under the original title?'))void run(()=>keepBothCloudVersions(id));}}>Keep both versions</button>}
            {head&&!local&&<button className={button} disabled={busy} onClick={()=>void run(()=>restoreCloudCopy(id,head.revision,status.canWrite))}>Download to this device</button>}
            {head&&<button className={button} disabled={busy} onClick={()=>void run(async()=>setHistory({id,versions:await readCloudHistory(id)}))}>Version history</button>}
            {head&&<button className={button} disabled={busy} onClick={()=>void run(()=>exportCloudVersion(id,head.revision))}>Export project and files</button>}
            {head&&status.canDelete&&<button className={button} disabled={busy} onClick={()=>{if(window.confirm('Delete this Cloud project and its version history? Saved device copies are kept.'))void run(async()=>{await removeCloudVersionHistory(id,head.revision);setHistory(null);});}}>Delete Cloud copy</button>}
          </div></li>;
      })}</ul>
      {history&&<div className="space-y-2 rounded border border-border p-3"><h4 className="font-medium">Recover a project copy</h4>
        <p className="text-xs text-muted-foreground">Restoring a version creates a separate project with its files.</p>
        {history.versions.map(v=><div className="flex flex-wrap items-center justify-between gap-2 text-xs" key={v.revision}><span>Version {v.revision} · {new Date(v.updatedAt).toLocaleString()}</span><button className={button} disabled={busy} onClick={()=>void run(()=>restoreCloudCopy(history.id,v.revision))}>Restore a copy</button></div>)}
        <button className={button} disabled={busy} onClick={()=>setHistory(null)}>Close history</button>
      </div>}
    </>}
    {error&&<p role="alert" className="text-xs">{error}</p>}
  </section>;
}
