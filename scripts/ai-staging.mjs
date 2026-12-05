import demo from '../docs/ai-connectivity/demo-project.json' with {type:'json'};
import {hash} from './ai-authorization.mjs';

export const stagingOrigin='https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site';
export const stagingExpires=Date.parse('2026-12-19T23:59:59Z');
export const stagingProjectId=demo.novel.id;
const productionHosts=new Set(['app.draftopus.com','nikola-novel-studio.morana-bloodline.chatgpt.site']);
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
const json=(data,status=200)=>Response.json(data,{status,headers});
const redirect=path=>new Response(null,{status:303,headers:{...headers,Location:path}});
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function stagingPage(title,body,script=''){
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} · Draftopus AI Staging</title><style>body{font:16px/1.6 system-ui,sans-serif;background:#101014;color:#f4f4f5;margin:0;padding:20px}main{max-width:840px;margin:3vh auto}h1{line-height:1.2;font-size:2rem}h2{font-size:1.2rem}.badge{color:#ffae59;font-weight:700}.card{padding:20px;border:1px solid #3f3f46;border-radius:12px;margin:20px 0}a{color:#ffae59;overflow-wrap:anywhere}button,.button{font:inherit;display:inline-block;border:1px solid #f09038;border-radius:8px;background:#f09038;color:#151515;padding:12px 18px;text-decoration:none;cursor:pointer;margin:6px 8px 6px 0}button:disabled{opacity:.5;cursor:wait}code,pre{white-space:pre-wrap;overflow-wrap:anywhere}li{margin:12px 0}.muted{color:#b7b7c0}#results{min-height:2em}nav{display:flex;gap:16px;flex-wrap:wrap}</style></head><body><main><p class="badge">ISOLATED TEST WORKSPACE · SYNTHETIC DATA ONLY</p><h1>${escape(title)}</h1>${body}</main>${script?'<script type="module" src="'+script+'"></script>':''}</body></html>`,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
}
function signIn(returnTo){return redirect('/signin-with-chatgpt?return_to='+encodeURIComponent(returnTo));}
async function seed(env,account){
  const now=Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO accounts(id,email,created_at,last_seen) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(account.id,account.email,now,now),
    env.DB.prepare("INSERT INTO licenses(email,plan,expires_at,updated_at,updated_by) VALUES(?,'timed',?,?,?) ON CONFLICT(email) DO NOTHING").bind(account.email,stagingExpires,now,'isolated-synthetic-staging'),
  ]);
  const previous=await env.DB.prepare('SELECT revision FROM cloud_libraries WHERE account_id=?').bind(account.id).first();
  if(previous)return;
  const key='accounts/'+await hash(account.id)+'/library/ai-staging-seed.json';
  await env.BUCKET.put(key,JSON.stringify({novels:[demo.novel],collections:[]}));
  await env.DB.prepare('INSERT INTO cloud_libraries(account_id,snapshot_key,revision,updated_at) VALUES(?,?,1,?) ON CONFLICT(account_id) DO NOTHING').bind(account.id,key,now).run();
}
async function demoOnlyWrite(request){
  if(request.method!=='POST'||new URL(request.url).pathname!=='/api/library')return true;
  const type=request.headers.get('Content-Type')?.split(';')[0];
  let body;
  try{
    let bytes=request.clone().body;
    if(type==='application/vnd.katchamak.snapshot+gzip')bytes=bytes.pipeThrough(new DecompressionStream('gzip'));
    const reader=bytes.getReader(),chunks=[];let size=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1024*1024){await reader.cancel();return false;}chunks.push(value);}}finally{reader.releaseLock();}
    body=JSON.parse(await new Blob(chunks).text());
  }catch{return false;}
  if(type==='application/vnd.katchamak.snapshot+gzip')body={snapshot:body};
  if(!body||typeof body!=='object'||Array.isArray(body))return false;
  if(body.snapshot)return body.snapshot.novels?.length===1&&body.snapshot.novels[0].id===stagingProjectId;
  if(body.upsert)return Array.isArray(body.upsert)&&body.upsert.every(p=>p?.id===stagingProjectId)&&Array.isArray(body.remove)&&!body.remove.length;
  if(body.notePatch)return Array.isArray(body.notePatch.notes)&&body.notePatch.notes.every(n=>n?.projectId===stagingProjectId);
  return false;
}
export function createAIStagingWorker(original,assets={}){
  return {async fetch(request,env={},ctx){
    const url=new URL(request.url);
    if(productionHosts.has(url.hostname)||url.origin!==stagingOrigin||env.DRAFTOPUS_AI_STAGING!=='synthetic-v1'||env.DRAFTOPUS_STAGE_ORIGIN!==stagingOrigin)
      return json({error:'This build can run only on the isolated staging origin.'},503);
    if(Date.now()>stagingExpires)return json({error:'This test environment has expired. No data was changed.'},410);
    if(!env.DB||!env.BUCKET)return json({error:'Staging storage is unavailable.'},503);
    // Deliberate allowlist: production service/auth/payment secrets are never forwarded.
    const safeEnv={DB:env.DB,BUCKET:env.BUCKET,DRAFTOPUS_AI_CONNECTIONS:'preview'};
    const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');
    const account=id&&id.length<=256&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email??'')?{id,email:email.trim().toLowerCase()}:null;
    const path=url.pathname;
    if(path==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n',{headers:{...headers,'Content-Type':'text/plain'}});
    if(path==='/_stage/health')return json({environment:'isolated-synthetic-staging',origin:stagingOrigin,resource:stagingOrigin+'/api/mcp',projectId:stagingProjectId,expiresAt:new Date(stagingExpires).toISOString(),productionBindings:false,source:assets.sourceVersion??null});
    if(path==='/_stage/check.js')return new Response(assets.checkJs??'',{headers:{...headers,'Content-Type':'text/javascript'}});
    if(path==='/'&&!url.searchParams.has('project'))return stagingPage('Try Draftopus with your AI assistant',`<p>This separate test site contains only a fictional manuscript. Your regular Draftopus account, Lifetime license, purchases and projects stay unchanged.</p><div class="card"><h2>Start your own demo</h2><p>Sign in with a free ChatGPT account. Each tester receives a private copy of <strong>Draftopus — AI Agent Integration Demo</strong>. No Draftopus purchase, Cloud subscription or developer API account is required here.</p><a class="button" href="/_stage/start">Open my test workspace</a><a class="button" href="/_stage/connect">Connect my AI</a></div><ol><li>Open your test workspace and choose <strong>Connect Your AI</strong>.</li><li>Use Grok Bot setup, send its draft message, then authorize the demo project and editing.</li><li>Ask: “Read the chapters and identify continuity problems. Then create a Codex entry for June Vale.”</li><li>Check the saved result in Draftopus. Disconnect in Manage access when finished.</li></ol><p class="muted">Grok Bot compatibility is awaiting a real app test. This is not a one-click marketplace installation. Your assistant’s own plan applies. Do not upload private manuscripts. Test access expires December 19, 2026.</p><nav><a href="/_stage/check">Run the hosted connection check</a><a href="/_stage/health">Environment details</a></nav>`);
    if(path.startsWith('/api/admin')||path.startsWith('/api/project-cloud')||path.startsWith('/api/projects/')||path.startsWith('/api/paddle')||path.startsWith('/api/github-release')||path.startsWith('/api/operations')||path.startsWith('/api/account/billing')||path==='/checkout'||path==='/auth/email-hook'||path==='/support')return json({error:'This production feature is unavailable in the synthetic test environment.'},404);
    if(['/auth/sign-in','/_stage/start','/_stage/connect'].includes(path)){
      if(!account)return signIn(path);
      await seed(safeEnv,account);
      return redirect('/?project='+stagingProjectId+(path==='/_stage/connect'?'&settings=developers':'')+'#workspace?project='+stagingProjectId+'&tab=binder&view=split&note=chapter-1&a=chapter-1&pane=a');
    }
    if(path==='/_stage/check'||path==='/_stage/check/callback')return stagingPage('Hosted connection check',`<p>This verifier uses the official MCP client over the real HTTPS endpoint. It is independent of Grok Bot and does not certify a provider.</p><p>Only your fictional demo is authorized. The test creates one synthetic Codex note and a recovery record.</p><button id="connect">Authorize the connection check</button><button id="run" disabled>Run read, write and recovery checks</button><button id="revoke" disabled>Revoke and verify denial</button><pre id="results" role="status">Ready.</pre><a href="/_stage/connect">Open Connect Your AI</a>`,'/_stage/check.js');
    const publicProtocol=path==='/api/mcp'||path.startsWith('/.well-known/oauth-')||['/oauth/register','/oauth/token','/oauth/revoke'].includes(path);
    const asset=path.startsWith('/_next/')||/\.(?:css|js|png|webp|ico|ttf|woff2?)$/.test(path);
    if(!publicProtocol&&!asset){
      if(!account){if(request.method==='GET'&&!path.startsWith('/api/'))return signIn(path+url.search);return json({error:'Sign in to the test workspace.'},401);}
      await seed(safeEnv,account);
    }
    if(path==='/_stage/mobile')return stagingPage('Mobile layout verification',`<p>390 × 844 CSS-pixel viewport. This checks the hosted interface; it is not a physical phone test.</p><iframe title="Mobile AI connections" style="display:block;width:390px;max-width:100%;height:844px;border:1px solid #3f3f46" src="/?project=${stagingProjectId}&settings=developers#workspace?project=${stagingProjectId}&tab=binder&view=split&note=chapter-1&a=chapter-1&pane=a"></iframe>`);
    if(path.startsWith('/api/library/')&&!['/api/library/project-copies','/api/library/project'].includes(path)&&!path.startsWith('/api/library/covers/'))return json({error:'Uploads and sharing are disabled in this synthetic environment.'},404);
    if(!await demoOnlyWrite(request))return json({error:'Only the synthetic demo project can be saved here; imports and project deletion are disabled.'},403);
    const response=await original.fetch(request,safeEnv,ctx);
    const nextHeaders=new Headers(response.headers);for(const [key,value] of Object.entries(headers))if(key!=='Referrer-Policy'||!nextHeaders.has(key))nextHeaders.set(key,value);
    if(path==='/api/ai-connections'&&request.method==='GET'&&response.ok&&!url.searchParams.has('recovery'))return json({...await response.json(),staging:true});
    if(response.headers.get('Content-Type')?.includes('text/html')&&path==='/'){
      const banner='<div style="position:fixed;pointer-events:none;z-index:99999;right:12px;bottom:70px;max-width:min(300px,75vw);padding:6px 10px;background:#151515;color:#ffae59;border:1px solid #b66d24;border-radius:8px;font:12px/1.4 system-ui">Synthetic staging · your private demo only</div>';
      return new Response((await response.text()).replace('</body>',banner+'</body>'),{status:response.status,headers:nextHeaders});
    }
    return new Response(response.body,{status:response.status,headers:nextHeaders});
  }};
}
