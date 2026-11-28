'use client';

import {useEffect, useRef, useState} from 'react';
import {Check, Copy, ExternalLink, KeyRound, Plus} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {requestJson} from '@/lib/kachamak/request-json';

type KeyInfo = {id:string; name:string; prefix:string; createdAt:number};
type KeyList = {keys:KeyInfo[]; canCreate:boolean; reason?:string};
type Props = {
  accountId:string;
  projectId:string;
  projectTitle:string;
  onBusyChange:(busy:boolean)=>void;
};

const field = 'w-full min-w-0 rounded-md border border-input bg-background px-2.5 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring';

export function ProjectApiKeys({accountId,projectId,projectTitle,onBusyChange}:Props) {
  const path = '/api/projects/' + encodeURIComponent(projectId) + '/api-keys';
  const [list,setList] = useState<KeyList|null>(null);
  const [attempt,setAttempt] = useState(0);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [creating,setCreating] = useState(false);
  const [name,setName] = useState('');
  const [revoking,setRevoking] = useState<KeyInfo|null>(null);
  const [secret,setSecret] = useState('');
  const [copied,setCopied] = useState<'key'|'endpoint'|null>(null);
  const [copyFailed,setCopyFailed] = useState<'key'|'endpoint'|null>(null);
  const mutation = useRef<AbortController|null>(null);
  const secretField = useRef<HTMLInputElement>(null);
  const endpointField = useRef<HTMLInputElement>(null);
  const createButton = useRef<HTMLButtonElement>(null);

  useEffect(()=>{
    const controller = new AbortController();
    setError('');
    setList(null);
    async function load() {
      try {
        const {response,data} = await requestJson(path, {
          headers:{'X-Draftopus-Account':accountId}, signal:controller.signal,
        });
        if (!response.ok || !Array.isArray(data.keys) || typeof data.canCreate !== 'boolean') {
          throw new Error(data.error || 'Could not load API keys.');
        }
        if (!controller.signal.aborted) setList(data as KeyList);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not load API keys.');
      }
    }
    void load();
    return ()=>controller.abort();
  },[path,accountId,attempt]);

  useEffect(()=>()=>{
    if (mutation.current) {
      mutation.current.abort();
      onBusyChange(false);
    }
  },[onBusyChange]);

  async function submit(keyToRevoke?:KeyInfo) {
    if (mutation.current || !list || (!keyToRevoke && (!name.trim() || !list.canCreate))) return;
    const controller = new AbortController();
    mutation.current = controller;
    setBusy(true);
    onBusyChange(true);
    setError('');
    try {
      const url = keyToRevoke ? path+'/'+encodeURIComponent(keyToRevoke.id) : path;
      const {response,data} = await requestJson(url, {
        method:keyToRevoke?'DELETE':'POST',
        headers:{'Content-Type':'application/json','X-Draftopus-Account':accountId},
        body:keyToRevoke ? undefined : JSON.stringify({name:name.trim()}),
        signal:controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(data.error || 'Could not update API keys.');
      if (keyToRevoke) {
        if (data.revoked !== true) throw new Error('Revocation could not be confirmed.');
        setRevoking(null);
      } else {
        if (!data.key?.id || !data.secret) throw new Error('The new key could not be displayed.');
        setCopied(null);
        setCopyFailed(null);
        setSecret(data.secret);
        setName('');
        setCreating(false);
      }
      setList(null);
      setAttempt(n=>n+1);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setCreating(false);
        setRevoking(null);
        setList(null);
        setError(cause instanceof Error ? cause.message : 'Could not update API keys.');
      }
    } finally {
      if (!controller.signal.aborted) {
        mutation.current = null;
        setBusy(false);
        onBusyChange(false);
      }
    }
  }

  async function copy(kind:'key'|'endpoint') {
    const input = kind==='key' ? secretField.current : endpointField.current;
    if (!input) return;
    try {
      await navigator.clipboard.writeText(input.value);
      setCopied(kind);
      setCopyFailed(null);
    } catch {
      input.focus();
      input.select();
      setCopyFailed(kind);
    }
  }

  function closeForm() {
    setName('');
    setCreating(false);
    setSecret('');
    setCopyFailed(null);
    requestAnimationFrame(()=>createButton.current?.focus());
  }

  return <section aria-labelledby="project-api-keys-title" className="mx-auto max-w-[28rem] space-y-4">
    <header>
      <p className="mb-1 break-words text-xs text-muted-foreground">Developers · {projectTitle}</p>
      <h2 id="project-api-keys-title" className="text-base font-semibold">API Keys</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Give an integration read-only access to this project’s Binder and Codex notes.{' '}
        <a href="/docs/project-api" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-2">
          View documentation <ExternalLink aria-hidden="true" className="size-3"/>
        </a>
      </p>
    </header>
    {error && <div className="space-y-2">
      <p role="alert" className="text-xs text-destructive">{error}</p>
      <Button type="button" size="sm" variant="outline" onClick={()=>setAttempt(n=>n+1)}>Refresh keys</Button>
    </div>}
    {!list && !error && <p role="status" className="text-xs text-muted-foreground">Loading API keys…</p>}
    {list && <>
      {list.canCreate &&
        <Button ref={createButton} type="button" size="sm" variant="outline" disabled={busy || creating || !!secret || !!revoking}
          onClick={()=>{setName('');setCreating(true);}}>
          <Plus aria-hidden="true" className="size-3.5"/>Create API Key
        </Button>}
      {!list.canCreate && list.reason && <p className="rounded-lg border border-border bg-card/60 p-3 text-xs leading-relaxed">{list.reason}</p>}
      {creating && <form className="space-y-3 rounded-lg border border-border bg-card/60 p-3" onSubmit={event=>{event.preventDefault();void submit();}}>
        <label className="block space-y-1.5 text-xs font-medium">
          <span>Key name</span>
          <input autoFocus className={field} value={name} maxLength={80} required disabled={busy} placeholder="e.g. Manuscript reader" onChange={e=>setName(e.target.value)}/>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={busy || !name.trim()}>{busy?'Creating…':'Create key'}</Button>
          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={closeForm}>Cancel</Button>
        </div>
      </form>}
    </>}
      {secret && <div className="space-y-2 rounded-lg border border-border bg-card/60 p-3">
        <label className="block space-y-1.5 text-xs font-medium">
          <span>Your new API key</span>
          <input autoFocus ref={secretField} type="text" readOnly value={secret} spellCheck={false} autoComplete="off"
            className={field+' font-mono text-xs'} onFocus={event=>event.currentTarget.select()}/>
        </label>
        <p className="text-xs text-muted-foreground">Save this key somewhere private. You can only view it once.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={()=>void copy('key')}>{copied==='key'?<Check aria-hidden="true"/>:<Copy aria-hidden="true"/>}{copied==='key'?'Copied':'Copy key'}</Button>
          <Button type="button" size="sm" variant="ghost" onClick={closeForm}>Done</Button>
        </div>
        {copyFailed==='key' && <p role="status" className="text-xs">Use your device’s Copy command to copy the selected key.</p>}
      </div>}
    {list && <>
      {(list.canCreate || list.keys.length>0) && <div className="space-y-1.5 text-xs">
        <label htmlFor="project-api-endpoint" className="font-medium">Project API endpoint</label>
        <div className="flex items-center gap-1.5">
          <input id="project-api-endpoint" ref={endpointField} readOnly value={new URL('/api/v1/projects/'+encodeURIComponent(projectId),window.location.origin).href}
            onFocus={event=>event.currentTarget.select()} className={field+' font-mono text-xs'}/>
          <Button type="button" size="sm" variant="outline" aria-label="Copy project API endpoint" title="Copy endpoint" onClick={()=>void copy('endpoint')}>
            {copied==='endpoint'?<Check aria-hidden="true"/>:<Copy aria-hidden="true"/>}
          </Button>
        </div>
        {copied==='endpoint' && <p role="status" className="text-muted-foreground">Endpoint copied.</p>}
        {copyFailed==='endpoint' && <p role="status" className="text-muted-foreground">Use your device’s Copy command to copy the selected URL.</p>}
      </div>}
      {list.keys.length===0 ? list.canCreate && <div className="border-t border-border px-3 py-8 text-center">
        <KeyRound aria-hidden="true" className="mx-auto mb-2 size-7 text-muted-foreground"/>
        <p className="text-sm font-medium">No API keys yet</p>
      </div> : <ul aria-label="Project API keys" className="divide-y divide-border border-y border-border">
        {list.keys.map(key=><li key={key.id} className="py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium">{key.name}</p>
              <p className="mt-1 text-xs text-muted-foreground"><code>{key.prefix}…</code> · Created {new Date(key.createdAt).toLocaleDateString()}</p>
            </div>
            {revoking?.id!==key.id && <Button type="button" size="sm" variant="outline" aria-label={'Revoke '+key.name} disabled={busy || !!secret || creating || !!revoking} onClick={()=>setRevoking(key)}>Revoke</Button>}
          </div>
          {revoking?.id===key.id && <div className="mt-2 space-y-2 rounded-md border border-border bg-card/60 p-2.5">
            <p className="break-words text-xs">Revoke “{key.name}”? Integrations using this key will immediately lose access.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={()=>void submit(key)}>{busy?'Revoking…':'Revoke key'}</Button>
              <Button type="button" size="sm" variant="ghost" autoFocus disabled={busy} onClick={()=>setRevoking(null)}>Keep key</Button>
            </div>
          </div>}
        </li>)}
      </ul>}
    </>}
  </section>;
}
