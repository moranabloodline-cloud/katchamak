'use client';

import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {requestJson} from '@/lib/kachamak/request-json';
import {ProjectApiKeys} from './ProjectApiKeys';

type Props=Parameters<typeof ProjectApiKeys>[0];
type Connection={id:string;name:string;scope:string;expires:number;revokedAt:number|null;lastUsed:number|null};
type Activity={id:string;tool:string;createdAt:number;status:string;canDownloadPrevious:boolean};
type Connections={enabled:boolean;endpoint?:string;connections:Connection[];activity?:Activity[];staging?:boolean};
const providers=[
  {id:'grokbot',name:'Grok Bot',status:'Setup preview · real app verification required',url:'https://docs.grok.com/grok-bot/computer-and-apps',description:'Authorize selected projects, then ask your bot to read, edit and organize them.'},
  {id:'chatgpt',name:'ChatGPT',status:'Compatibility verification required',url:'https://help.openai.com/en/articles/11487775-connectors-in-chatgpt',description:'Custom connections depend on your ChatGPT plan and workspace settings.'},
  {id:'claude',name:'Claude',status:'Compatibility verification required',url:'https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp',description:'Add a custom connector in Claude and authorize your selected projects.'},
  {id:'other',name:'Other compatible assistants',status:'Protocol tested · verify your client',url:'https://modelcontextprotocol.io',description:'For assistants that support remote connections and browser authorization.'},
] as const;

export function AIConnections(props:Props){
  const [data,setData]=useState<Connections|null>(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
  const [setup,setSetup]=useState<string|null>(null),[copied,setCopied]=useState(false),[revoking,setRevoking]=useState<string|null>(null),[busy,setBusy]=useState(false);
  const setupPanel=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(setup){setupPanel.current?.focus({preventScroll:true});setupPanel.current?.scrollIntoView({block:'start',behavior:'smooth'});}},[setup]);
  const path='/api/ai-connections?project='+encodeURIComponent(props.projectId);
  useEffect(()=>{
    const controller=new AbortController();setError('');
    void requestJson(path,{headers:{'X-Draftopus-Account':props.accountId},signal:controller.signal}).then(({response,data})=>{
      if(!response.ok||typeof data.enabled!=='boolean'||!Array.isArray(data.connections))throw new Error(data.error||'Could not read AI access.');
      if(!controller.signal.aborted)setData(data as Connections);
    }).catch(cause=>{if(!controller.signal.aborted)setError(cause instanceof Error?cause.message:'Could not read AI access.');});
    return ()=>controller.abort();
  },[props.accountId,path,attempt]);
  const message=data?.endpoint?`Add Draftopus as a custom remote HTTPS MCP connector at ${data.endpoint}. Use its OAuth browser authorization. Ask me to sign in and choose projects. Never ask me to paste a key or password in chat. Discover the available tools, list my authorized projects, and read project metadata to verify access. Do not edit anything until I give you a task.`:'';
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setCopied(true);}catch{setError('Copy is unavailable on this device. Select and copy the text below.');}}
  async function revoke(id:string){
    if(busy)return;setBusy(true);props.onBusyChange(true);setError('');
    try{const {response,data}=await requestJson('/api/ai-connections?id='+encodeURIComponent(id),{method:'DELETE',headers:{'X-Draftopus-Account':props.accountId}});
      if(!response.ok||data.revoked!==true)throw new Error(data.error||'Access revocation could not be confirmed.');
      setRevoking(null);setAttempt(n=>n+1);
    }catch(cause){setError(cause instanceof Error?cause.message:'Could not revoke access.');}
    finally{setBusy(false);props.onBusyChange(false);}
  }
  async function recovery(id:string){
    try{const {response,data}=await requestJson('/api/ai-connections?recovery='+encodeURIComponent(id),{headers:{'X-Draftopus-Account':props.accountId}});
      if(!response.ok)throw new Error(data.error||'The previous version could not be downloaded.');
      const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='draftopus-before-ai-change.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(cause){setError(cause instanceof Error?cause.message:'Could not download recovery copy.');}
  }
  return <section className="space-y-5" aria-labelledby="ai-connections-title">
    <header className="space-y-2">
      <p className="text-sm text-muted-foreground break-words">{props.projectTitle}</p>
      <h2 id="ai-connections-title" className="text-lg font-semibold">Connect Your AI</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">Connect your favorite AI assistant to your Draftopus projects. Let it help you organize information, research, analyze manuscripts, and perform authorized tasks.</p>
    </header>
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    {!data&&!error&&<p role="status" className="text-sm text-muted-foreground">Checking available connections…</p>}
    {data&&!data.enabled&&<p className="rounded-lg border border-border p-3 text-sm text-muted-foreground">AI connection setup is being verified. Existing project keys remain available in Advanced Settings.</p>}
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      {providers.map(provider=><article key={provider.id} className="min-w-0 rounded-lg border border-border bg-card/60 p-4 space-y-3">
        <div><h3 className="font-medium">{provider.name}</h3><p className="mt-1 text-sm text-muted-foreground">{provider.status}</p></div>
        <p className="text-sm leading-relaxed text-muted-foreground">{provider.description}</p>
        <div className="flex flex-wrap gap-2">
          {data?.enabled&&(provider.id==='grokbot'||provider.id==='other')&&<Button type="button" size="sm" variant="outline" onClick={()=>{setSetup(provider.id);setCopied(false);}}>Set up connection</Button>}
          <a href={provider.url} target="_blank" rel="noopener noreferrer" className="text-sm underline underline-offset-4 self-center">Provider guide</a>
        </div>
      </article>)}
      <article className="rounded-lg border border-border bg-card/60 p-4 space-y-2"><h3 className="font-medium">Grok</h3><p className="text-sm text-muted-foreground">Connection unavailable</p><p className="text-sm leading-relaxed text-muted-foreground">Grok chat and Grok Bot are separate products. The marketplace lists Grok plugin support as coming soon.</p></article>
    </div>
    {setup&&data?.enabled&&<div ref={setupPanel} tabIndex={-1} className="space-y-3 rounded-lg border border-border p-4" role="region" aria-label="Connection setup">
      <h3 className="font-medium">Authorize your assistant</h3>
      {setup==='grokbot'?<>
        <ol className="list-decimal pl-5 space-y-2 text-sm"><li>Open Grok Bot with the setup message below, then send it. A primary bot must already be selected in Grok Bot.</li><li>Follow its authorization card. Sign in to Draftopus, choose your projects, and decide whether to allow editing.</li><li>Ask it to list your projects. Refresh access below to check for verified activity.</li></ol>
        <a href={'grokbot://app/v1/prompt?text='+encodeURIComponent(message)} className="inline-block rounded-md border border-input px-3 py-2 text-sm font-medium">Open Grok Bot with setup message</a>
        <p className="text-sm text-muted-foreground">If the app does not open, copy the message into your Grok Bot chat. This opens a draft message; you still need to send it and authorize access.</p>
        <textarea aria-label="Grok Bot setup message" readOnly value={message} rows={6} className="w-full rounded-md border border-input bg-background p-3 text-sm"/>
        <Button type="button" size="sm" variant="outline" onClick={()=>void copy(message)}>{copied?'Copied':'Copy setup message'}</Button>
      </>:<><p className="text-sm">In your assistant, add a custom connection with this address. Choose browser authorization, sign in to Draftopus, and select the projects it may access.</p><input aria-label="AI connection address" readOnly value={data.endpoint} className="w-full min-w-0 rounded-md border border-input bg-background p-3 text-sm"/><Button type="button" size="sm" variant="outline" onClick={()=>void copy(data.endpoint??'')}>{copied?'Copied':'Copy connection address'}</Button></>}
      <p className="text-sm text-muted-foreground">Your assistant controls its own tool approval settings. Draftopus does not show a new approval for every ordinary edit after you allow editing.</p>
      <Button type="button" size="sm" variant="ghost" onClick={()=>setSetup(null)}>Close setup</Button>
    </div>}
    <section className="space-y-3" aria-label="Manage AI access">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Manage access</h3><Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>setAttempt(n=>n+1)}>Refresh access</Button></div>
      {data?.enabled&&data.connections.length===0&&<p className="text-sm text-muted-foreground">No assistants have access to this project yet.</p>}
      {data?.connections.map(connection=><div key={connection.id} className="rounded-lg border border-border p-3 space-y-2">
        <p className="font-medium break-words">{connection.name}</p>
        <p className="text-sm text-muted-foreground">{connection.revokedAt?'Access revoked':connection.expires<=Date.now()?'Access expired':connection.lastUsed?'Access verified '+new Date(connection.lastUsed).toLocaleString():'Access granted · no verified activity yet'}</p>
        <p className="text-sm text-muted-foreground">{connection.scope.includes('projects:write')?'Read and edit':'Read only'} · Expires {new Date(connection.expires).toLocaleDateString()}</p>
        {!connection.revokedAt&&connection.expires>Date.now()&&(revoking===connection.id?<div className="space-y-2"><p className="text-sm">Revoke this connection for every project you authorized through it?</p><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="destructive" disabled={busy} onClick={()=>void revoke(connection.id)}>Revoke access</Button><Button type="button" size="sm" variant="ghost" disabled={busy} onClick={()=>setRevoking(null)}>Keep access</Button></div></div>:<Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>setRevoking(connection.id)}>Disconnect</Button>)}
      </div>)}
    </section>
    {!!data?.activity?.length&&<details className="rounded-lg border border-border p-4"><summary className="cursor-pointer text-sm font-medium">Recent AI changes</summary><ul className="mt-3 space-y-3">{data.activity.map(activity=><li key={activity.id} className="space-y-1 text-sm"><p>{activity.tool.replaceAll('_',' ')} · {activity.status}</p><p className="text-muted-foreground">{new Date(activity.createdAt).toLocaleString()}</p>{activity.canDownloadPrevious&&<Button type="button" size="sm" variant="outline" onClick={()=>void recovery(activity.id)}>Download previous project</Button>}</li>)}</ul><p className="mt-3 text-sm text-muted-foreground">Review a recovery copy before importing it. Cloud projects also have version history in Storage.</p></details>}
    <details className="rounded-lg border border-border p-4"><summary className="cursor-pointer text-sm font-medium">Advanced Settings</summary><div className="mt-4">{data?.staging?<p className="text-sm text-muted-foreground">This isolated test uses the new AI connection. Legacy project keys and production connections are unavailable here.</p>:data?<ProjectApiKeys {...props}/>:<p className="text-sm text-muted-foreground">Loading access settings…</p>}</div></details>
  </section>;
}
