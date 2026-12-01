'use client';
import { requestJson } from '@/lib/kachamak/request-json';
import {useRef,useState} from 'react';
export function SendAccessLink({email,disabled=false,onSent}:{email:string;disabled?:boolean;onSent?:()=>void}) {
  const [busy,setBusy]=useState(false),[result,setResult]=useState<{ok:boolean;text:string}|null>(null);
  const request=useRef<string|null>(null);
  const send=async()=>{if(busy)return;setBusy(true);setResult(null);request.current??=crypto.randomUUID();try{const {response,data}=await requestJson('/api/admin/send-access-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,requestId:request.current})});if(data.resetRequest)request.current=null;if(!response.ok||!data.ok)throw new Error(data.error||'Email could not be sent.');setResult({ok:true,text:'Email accepted for sending to '+data.email+'.'});request.current=null;onSent?.();}catch(e){setResult({ok:false,text:e instanceof Error?e.message:String(e)});}finally{setBusy(false);}};
  return <div className="max-w-full"><button type="button" className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted disabled:opacity-40" disabled={disabled||busy} onClick={()=>void send()}>{busy?'Sending…':'Send link'}</button>{result&&<p role={result.ok?'status':'alert'} className={'mt-2 text-xs '+(result.ok?'text-emerald-700 dark:text-emerald-300':'text-red-700 dark:text-red-300')}>{result.text}</p>}</div>;
}
