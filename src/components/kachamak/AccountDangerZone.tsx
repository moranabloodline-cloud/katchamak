'use client';
import {useEffect,useState} from 'react';
import {Trash2} from 'lucide-react';
import {AlertDialog,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,
  AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger} from '@/components/ui/alert-dialog';
import {Input} from '@/components/ui/input';
import {accountDeletionExports,deletionAccepted,deletionConsequences,requestAccountDeletion,type DeletionExport} from '@/lib/kachamak/account-deletion-client';
import {prepareDeviceProjectExport,saveWebLibrary} from '@/lib/kachamak/cloud-library';

const destructive='inline-flex items-center justify-center gap-1.5 rounded-md bg-[color-mix(in_oklab,var(--destructive),black_35%)] px-2.5 py-2 font-semibold text-white! hover:brightness-110 disabled:opacity-50';
const link='text-xs underline underline-offset-2 disabled:opacity-50';

function ProjectExports({accountId,source,busy,onExport}:{accountId:string;source:'device'|'cloud';busy:boolean;onExport:(project:DeletionExport)=>void}) {
  const [projects,setProjects]=useState<DeletionExport[]|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let current=true;
    void accountDeletionExports(accountId,source).then(value=>{if(current)setProjects(value);})
      .catch(()=>{if(current)setFailed(true);});
    return ()=>{current=false;};
  },[accountId,source]);
  const label=source==='device'?'On this device':'Cloud copies';
  return <div className="space-y-1">
    <p className="font-medium">{label}</p>
    {failed?<p>Could not list these projects. Reopen this dialog to retry.</p>:!projects?<p>Loading…</p>:projects.length
      ?<ul className="space-y-1">{projects.map(project=><li key={project.key}><button type="button" className={link} disabled={busy}
          onClick={()=>onExport(project)}>Export {project.label}</button></li>)}</ul>
      :<p>No projects available for export.</p>}
  </div>;
}

export function AccountDangerZone({accountId,email,available}:{accountId:string;email:string;available:boolean}) {
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[accepted,setAccepted]=useState(false);
  const [confirmation,setConfirmation]=useState(''),[challenge,setChallenge]=useState(''),[code,setCode]=useState('');
  const [error,setError]=useState(''),[notice,setNotice]=useState('');
  const run=async(task:()=>Promise<void>)=>{
    setBusy(true);setError('');setNotice('');
    try{await task();}catch(error){setError(error instanceof Error?error.message:'Try again shortly.');}
    finally{setBusy(false);}
  };
  const send=()=>run(async()=>{
    await saveWebLibrary();
    const data=await requestAccountDeletion(accountId,{action:'start',confirmation});
    if(data.accepted){setAccepted(true);return;}
    setChallenge(data.challenge??'');setCode('');setNotice('Verification code sent.');
  });
  const confirm=()=>run(async()=>{
    const data=await requestAccountDeletion(accountId,{action:'confirm',confirmation,challenge,code});
    if(data.accepted)setAccepted(true);
  });
  return <section aria-labelledby="account-danger-title" className="mt-4 space-y-1.5 text-xs">
    <h3 id="account-danger-title" className="text-sm font-semibold text-destructive">Danger Zone</h3>
    <p className="text-muted-foreground">Permanent actions that cannot be undone.</p>
    <div className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
      <h4 className="font-semibold">Delete account</h4>
      <p className="mt-1.5 text-muted-foreground">Permanently delete your Draftopus account and associated Cloud data.</p>
      <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
        {!available&&<a href="/support" className={link}>Contact support to request deletion</a>}
        {available?<AlertDialog open={open} onOpenChange={value=>{
          if(busy||accepted)return;
          setOpen(value);setConfirmation('');setChallenge('');setCode('');setError('');setNotice('');
        }}>
          <AlertDialogTrigger asChild><button className={destructive} type="button"><Trash2 aria-hidden size={13}/>Delete account</button></AlertDialogTrigger>
          <AlertDialogContent className="max-h-[85dvh] overflow-auto border-border bg-background font-sans text-foreground">
            <AlertDialogHeader>
              <AlertDialogTitle>{accepted?'Deletion requested':'Permanently delete your account?'}</AlertDialogTitle>
              <AlertDialogDescription>{accepted?deletionAccepted:'This action is permanent. Review what happens before you continue.'}</AlertDialogDescription>
            </AlertDialogHeader>
            {!accepted&&<>
              <ul className="list-disc space-y-1 pl-4 text-xs">{deletionConsequences.map(text=><li key={text}>{text}</li>)}</ul>
              <details className="rounded-lg border border-border p-2 text-xs">
                <summary className="cursor-pointer font-semibold">Export projects before deleting</summary>
                {open&&<div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <ProjectExports accountId={accountId} source="device" busy={busy} onExport={project=>void run(async()=>{
                    await saveWebLibrary();await prepareDeviceProjectExport(project.key);await project.download();setNotice('Download started.');
                  })}/>
                  <ProjectExports accountId={accountId} source="cloud" busy={busy} onExport={project=>void run(async()=>{
                    await project.download();setNotice('Download started.');
                  })}/>
                </div>}
              </details>
              <form id="account-delete-confirm" className="grid gap-2 text-xs" onSubmit={event=>{
                event.preventDefault();if(!busy&&confirmation==='DELETE'){
                  if(!challenge)void send();else if(/^\d{6,10}$/.test(code.trim()))void confirm();
                }
              }}>
                <label>Type <strong>DELETE</strong> to confirm.<Input className="mt-1" value={confirmation} onChange={e=>setConfirmation(e.target.value)}
                  autoComplete="off" spellCheck={false} disabled={busy||!!challenge}/></label>
                {challenge&&<label>One-time code sent to {email}<Input className="mt-1" value={code} onChange={e=>setCode(e.target.value)}
                  inputMode="numeric" autoComplete="one-time-code" maxLength={10} disabled={busy}/></label>}
                {challenge&&<button type="button" className={link+' justify-self-start'} disabled={busy} onClick={()=>void send()}>Send a new code</button>}
              </form>
              {notice&&<p role="status" className="text-xs">{notice}</p>}
              {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
            </>}
            <AlertDialogFooter>{accepted
              ?<a className={destructive} href="/auth/sign-in">Continue to sign in</a>
              :<><AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel><button type="submit" form="account-delete-confirm"
                className={destructive+' px-3 text-sm'} disabled={busy||confirmation!=='DELETE'||!!challenge&&!/^\d{6,10}$/.test(code.trim())}>
                {busy?'Please wait…':challenge?'Delete permanently':'Send verification code'}</button></>}</AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>:<button className={destructive} type="button" disabled><Trash2 aria-hidden size={13}/>Delete account</button>}
      </div>
    </div>
  </section>;
}
