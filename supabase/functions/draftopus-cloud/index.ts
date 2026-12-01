// The Sites worker receives a Cloud-only token. The project-wide backend key stays inside Supabase.
const folder = '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const objectName = new RegExp('^' + folder + '/' + folder + '$');
const objectRoot = '/storage/v1/object/draftopus-project-cloud';
const readRoot = '/storage/v1/object/authenticated/draftopus-project-cloud/';
const rpcPaths = new Set(['draftopus_cloud_op', 'draftopus_cloud_maintenance', 'draftopus_cloud_capacity', 'draftopus_cloud_metric', 'draftopus_erase_account'].map(name=>'/rest/v1/rpc/'+name));
const chunkSize = 4 * 1024 * 1024;
const reject = (status:number) => new Response(null, {status, headers:{'Cache-Control':'no-store'}});

async function bytesWithin(req:Request, limit:number) {
  if (Number(req.headers.get('content-length')) > limit) return null;
  const reader=req.body?.getReader();
  if (!reader) return new Uint8Array();
  const parts:Uint8Array[]=[]; let length=0;
  try {
    for (;;) {
      const part=await reader.read();
      if (part.done) break;
      length+=part.value.length;
      if(length>limit) {await reader.cancel();return null;}
      parts.push(part.value);
    }
  } finally {reader.releaseLock();}
  const bytes=new Uint8Array(length);let pos=0;
  for(const part of parts) {bytes.set(part,pos);pos+=part.length;}
  return bytes;
}

Deno.serve(async(req:Request)=>{
  const url=new URL(req.url);
  const match=url.pathname.match(/^(?:\/functions\/v1)?\/draftopus-cloud(\/.*)$/);
  if(!match || url.search) return reject(404);
  const path=match[1], method=req.method;
  const authDelete = method==='DELETE' && new RegExp('^/auth/v1/admin/users/'+folder+'$').test(path);
  const authHealth = method==='HEAD' && path==='/account-deletion';
  const authOperation = authDelete || authHealth;
  if (authOperation) {
    const proof=req.headers.get('X-Draftopus-Account-Delete-Key')||'';
    if (!/^dad_[a-f0-9]{64}$/.test(proof)) return reject(401);
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(proof))), b=>b.toString(16).padStart(2,'0')).join('');
    if (digest!==Deno.env.get('DRAFTOPUS_ACCOUNT_DELETE_KEY_DIGEST')) return reject(401);
  }
  const token=req.headers.get('X-Draftopus-Cloud-Key') || '';
  if (!/^dcw_[0-9a-f]{64}$/.test(token)) return reject(401);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))), b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==Deno.env.get('DRAFTOPUS_CLOUD_KEY_DIGEST')) return reject(401);
  const rpc=method==='POST'&&rpcPaths.has(path);
  const upload=method==='POST'&&path.startsWith(objectRoot+'/')&&objectName.test(path.slice(objectRoot.length+1));
  const download=method==='GET'&&path.startsWith(readRoot)&&objectName.test(path.slice(readRoot.length));
  const cleanup=method==='DELETE'&&path===objectRoot;
  if (!authOperation&&!rpc&&!upload&&!download&&!cleanup) return reject(404);
  const project=Deno.env.get('SUPABASE_URL');
  const service:string|undefined=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default
    || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!project||!service) return reject(503);
  if(authHealth) return reject(204);
  const headers=new Headers({apikey:service});
  if(!service.startsWith('sb_secret_')) headers.set('Authorization','Bearer '+service);
  let body;
  if (!download && !authDelete) {
    body=await bytesWithin(req,rpc?6*1024*1024:upload?chunkSize:16*1024);
    if(!body) return reject(413);
    if(cleanup) {
      try {
        const names=JSON.parse(new TextDecoder().decode(body))?.prefixes;
        if(!Array.isArray(names)||!names.length||names.length>100||names.some(s=>typeof s!=='string'||!objectName.test(s))) return reject(400);
      } catch {return reject(400);}
    }
    headers.set('Content-Type',upload?'application/octet-stream':'application/json');
    if(upload) headers.set('x-upsert','false');
  }
  try {
    const response=await fetch(project+path,{method,headers,body,redirect:'manual',signal:AbortSignal.timeout(35000)});
    if(authDelete){
      const error=response.ok?null:await response.json().catch(()=>null);
      return reject(response.ok || (response.status===404 && error?.error_code==='user_not_found') ? 204 : 502);
    }
    if(response.status>=300 && response.status<400) return reject(502);
    let output:BodyInit|null=response.body;
    if (download && response.ok) {
      const bytes=await response.arrayBuffer();
      if(bytes.byteLength>chunkSize) return reject(502);
      output=bytes;
      const metricHeaders=new Headers(headers);metricHeaders.set('Content-Type','application/json');
      EdgeRuntime.waitUntil(fetch(project+'/rest/v1/rpc/draftopus_cloud_metric',{
        method:'POST',headers:metricHeaders,body:JSON.stringify({downloaded:bytes.byteLength}),redirect:'manual'
      }).then(r=>{if(!r.ok)console.error('Cloud transfer measurement unavailable');}).catch(()=>console.error('Cloud transfer measurement unavailable')));
    }
    return new Response(output,{status:response.status,headers:{
      'Content-Type':download?'application/octet-stream':'application/json','Cache-Control':'private, no-store'
    }});
  } catch {return reject(503);}
});
