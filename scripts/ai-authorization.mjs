import {cloudDigest} from '../src/lib/kachamak/project-pack.ts';
import {AgentFault, fault, availableProjects, projectAccess} from './ai-project-storage.mjs';
import {openStoredLibrary} from './library-storage.mjs';

export const aiEnabled=env=>env.DRAFTOPUS_AI_CONNECTIONS==='preview';
export const aiOrigin=request=>['https://app.draftopus.com','https://nikola-novel-studio.morana-bloodline.chatgpt.site'].includes(new URL(request.url).origin)?'https://app.draftopus.com':new URL(request.url).origin;
export const aiResource=request=>aiOrigin(request)+'/api/mcp';
export const aiJson=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
export const hash=value=>cloudDigest(new Blob([value]));
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const scopeValid=s=>typeof s==='string'&&s.split(' ').includes('projects:read')&&s.split(' ').every(v=>['projects:read','projects:write'].includes(v));
const redirectValid=value=>{
  try {const u=new URL(value);return !u.username&&!u.password&&!u.hash&&u.href.length<=2048&&
    (u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','[::1]','localhost'].includes(u.hostname));}catch{return false;}
};
export async function aiBody(request,limit=16384){
  const reader=request.body?.getReader();if(!reader)fault('invalid_request','Request body required.');
  const chunks=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();fault('invalid_request','Request is too large.',413);}chunks.push(value);}}
  finally{reader.releaseLock();}
  return new TextDecoder('utf-8',{fatal:true}).decode(await new Blob(chunks).arrayBuffer());
}
export async function aiRate(env,bucket,max=60,period=60000){
  const window=Math.floor(Date.now()/period);
  const row=await env.DB.prepare('INSERT INTO ai_rate_limits(bucket,window,count) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET window=excluded.window,count=CASE WHEN window=excluded.window THEN count+1 ELSE 1 END RETURNING count').bind(bucket,window).first();
  if(row.count>max)fault('rate_limited','Please try again later.',429);
}
function page(title,body,status=200){
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} · Draftopus</title><style>body{font:16px/1.6 system-ui;background:#0d1117;color:#e6edf3;margin:0;padding:24px}main{max-width:600px;margin:5vh auto}h1{font-size:1.7rem}label{display:block;padding:12px 0}input{margin-right:10px}button{font:inherit;padding:12px 20px;border:0;border-radius:8px;background:#f0883e;color:#0d1117;cursor:pointer}a{color:#f0883e}.muted{color:#9da7b3}fieldset{border:1px solid #30363d;border-radius:8px;margin:24px 0;padding:16px}code{overflow-wrap:anywhere}</style></head><body><main>${body}</main></body></html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}
async function issueTokens(env,connection,resource){
  const access='da_'+random(),refresh='dr_'+random(),now=Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO ai_tokens(digest,connection_id,kind,resource,expires) VALUES(?,?,?,?,?)').bind(await hash(access),connection.id,'access',resource,Math.min(now+3600000,connection.expires)),
    env.DB.prepare('INSERT INTO ai_tokens(digest,connection_id,kind,resource,expires) VALUES(?,?,?,?,?)').bind(await hash(refresh),connection.id,'refresh',resource,connection.expires),
  ]);
  return aiJson({access_token:access,token_type:'Bearer',expires_in:Math.max(0,Math.floor((Math.min(now+3600000,connection.expires)-now)/1000)),refresh_token:refresh,scope:connection.scope});
}
export async function authenticateAI(request,env,resolveOwner){
  const secret=/^Bearer (da_[a-f0-9]{64})$/.exec(request.headers.get('Authorization')??'')?.[1];
  if(!secret)fault('invalid_token','Connect your assistant and authorize Draftopus access.',401);
  const row=await env.DB.prepare("SELECT c.*,t.expires AS token_expires,t.resource FROM ai_tokens t JOIN ai_connections c ON c.id=t.connection_id WHERE t.digest=? AND t.kind='access'").bind(await hash(secret)).first();
  if(!row||row.revoked_at||row.expires<=Date.now()||row.token_expires<=Date.now()||row.resource!==aiResource(request))fault('invalid_token','This connection expired or was revoked. Reconnect your assistant.',401);
  const projects=JSON.parse(row.projects);
  const access=await resolveOwner(row.account_id,projects.some(p=>p.source==='cloud')?'cloud':'legacy',row.owner_kind);
  if(!access||access.accountId!==row.account_id||!access.applicationAccess)fault('invalid_token','This account no longer has access.',401);
  await aiRate(env,'connection:'+row.id,60);
  const checked=await env.DB.prepare('UPDATE ai_connections SET last_used=? WHERE id=? AND revoked_at IS NULL AND expires>?').bind(Date.now(),row.id,Date.now()).run();
  if(!checked.meta.changes)fault('invalid_token','This connection no longer has access.',401);
  return {connection:row,projects,access};
}
export async function aiOAuthPublic(request,env){
  const url=new URL(request.url),origin=aiOrigin(request),path=url.pathname;
  const publicHeaders={'Access-Control-Allow-Origin':'*'};
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...publicHeaders,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}});
  if(path.startsWith('/.well-known/oauth-protected-resource'))return request.method==='GET'?aiJson({resource:aiResource(request),authorization_servers:[origin],scopes_supported:['projects:read','projects:write'],bearer_methods_supported:['header']},200,publicHeaders):aiJson({error:'invalid_request'},405);
  if(path==='/.well-known/oauth-authorization-server')return request.method==='GET'?aiJson({issuer:origin,authorization_endpoint:origin+'/oauth/authorize',token_endpoint:origin+'/oauth/token',registration_endpoint:origin+'/oauth/register',revocation_endpoint:origin+'/oauth/revoke',response_types_supported:['code'],grant_types_supported:['authorization_code','refresh_token'],code_challenge_methods_supported:['S256'],token_endpoint_auth_methods_supported:['none'],scopes_supported:['projects:read','projects:write'],authorization_response_iss_parameter_supported:true},200,publicHeaders):aiJson({error:'invalid_request'},405);
  if(request.method!=='POST')return aiJson({error:'invalid_request'},405,{Allow:'POST'});
  try{
    await aiRate(env,'oauth:'+path+':'+await hash(request.headers.get('CF-Connecting-IP')??'unknown'),path==='/oauth/register'?10:60);
    if(path==='/oauth/register'){
      if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')fault('invalid_client_metadata','Send JSON metadata.');
      const body=JSON.parse(await aiBody(request));
      if(body.client_name===undefined)body.client_name='AI assistant';
      if(typeof body.client_name!=='string'||!body.client_name.trim()||body.client_name.length>80||
        !Array.isArray(body.redirect_uris)||!body.redirect_uris.length||body.redirect_uris.length>10||!body.redirect_uris.every(redirectValid)||
        body.token_endpoint_auth_method&&body.token_endpoint_auth_method!=='none'||
        body.grant_types?.some(v=>!['authorization_code','refresh_token'].includes(v))||body.response_types?.some(v=>v!=='code'))fault('invalid_client_metadata','Use public-client authorization code flow with HTTPS or loopback redirects.');
      const count=await env.DB.prepare('SELECT count(*) AS total FROM ai_clients').first();
      if(count.total>=10000)fault('temporarily_unavailable','Client registration capacity reached.',503);
      const id=crypto.randomUUID();
      await env.DB.prepare('INSERT INTO ai_clients(id,name,redirects,created_at) VALUES(?,?,?,?)').bind(id,body.client_name.trim(),JSON.stringify([...new Set(body.redirect_uris)]),Date.now()).run();
      return aiJson({client_id:id,client_name:body.client_name.trim(),redirect_uris:body.redirect_uris,token_endpoint_auth_method:'none',grant_types:['authorization_code','refresh_token'],response_types:['code']},201,publicHeaders);
    }
    if(request.headers.get('Content-Type')?.split(';')[0]!=='application/x-www-form-urlencoded')fault('invalid_request','Use form encoding.');
    const body=new URLSearchParams(await aiBody(request));
    if([...new Set(body.keys())].some(key=>body.getAll(key).length!==1))fault('invalid_request','OAuth parameters must not be repeated.');
    if(path==='/oauth/revoke'){
      const token=await env.DB.prepare('SELECT t.connection_id FROM ai_tokens t JOIN ai_connections c ON c.id=t.connection_id WHERE t.digest=? AND c.client_id=?').bind(await hash(body.get('token')??''),body.get('client_id')).first();
      if(token)await env.DB.prepare('UPDATE ai_connections SET revoked_at=? WHERE id=?').bind(Date.now(),token.connection_id).run();
      return aiJson({},200,publicHeaders);
    }
    if(path!=='/oauth/token')return aiJson({error:'invalid_request'},404);
    if(body.get('resource')!==aiResource(request))fault('invalid_target','Request the exact Draftopus MCP resource.');
    if(body.get('grant_type')==='authorization_code'){
      const digest=await hash(body.get('code')??'');
      const code=await env.DB.prepare('SELECT k.*,c.client_id,c.expires AS grant_expires,c.revoked_at FROM ai_codes k JOIN ai_connections c ON c.id=k.connection_id WHERE k.digest=?').bind(digest).first();
      const verifier=body.get('code_verifier')??'';
      const challenge=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
      if(!code||code.expires<=Date.now()||code.grant_expires<=Date.now()||code.revoked_at||code.client_id!==body.get('client_id')||code.redirect_uri!==body.get('redirect_uri')||!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)||challenge!==code.challenge)fault('invalid_grant','The authorization code or PKCE verifier is invalid.');
      const consumed=await env.DB.prepare('DELETE FROM ai_codes WHERE digest=? AND expires>? RETURNING connection_id').bind(digest,Date.now()).first();
      if(!consumed)fault('invalid_grant','This authorization code has already been used.');
      return issueTokens(env,await env.DB.prepare('SELECT * FROM ai_connections WHERE id=?').bind(code.connection_id).first(),aiResource(request));
    }
    if(body.get('grant_type')==='refresh_token'){
      const digest=await hash(body.get('refresh_token')??'');
      const token=await env.DB.prepare("SELECT t.*,c.client_id,c.expires AS grant_expires,c.revoked_at FROM ai_tokens t JOIN ai_connections c ON c.id=t.connection_id WHERE t.digest=? AND t.kind='refresh'").bind(digest).first();
      if(!token||token.client_id!==body.get('client_id')||token.resource!==aiResource(request)||token.expires<=Date.now()||token.grant_expires<=Date.now()||token.revoked_at)fault('invalid_grant','Reconnect this assistant.');
      const consumed=await env.DB.prepare('UPDATE ai_tokens SET used_at=? WHERE digest=? AND used_at IS NULL RETURNING connection_id').bind(Date.now(),digest).first();
      if(!consumed){await env.DB.prepare('UPDATE ai_connections SET revoked_at=? WHERE id=?').bind(Date.now(),token.connection_id).run();fault('invalid_grant','Refresh token reuse detected. Reconnect this assistant.');}
      return issueTokens(env,await env.DB.prepare('SELECT * FROM ai_connections WHERE id=?').bind(token.connection_id).first(),aiResource(request));
    }
    fault('unsupported_grant_type','Use authorization_code or refresh_token.');
  }catch(error){return aiJson({error:error instanceof AgentFault?error.code:'invalid_request',error_description:error instanceof AgentFault?error.message:'The authorization request could not be processed.'},error instanceof AgentFault?error.status:400,{...publicHeaders,...(error?.status===429?{'Retry-After':'60'}:{})});}
}
export async function aiConsent(request,env,account,access){
  const url=new URL(request.url);
  if(!account||!access?.applicationAccess)return page('Sign in to connect',`<h1>Connect Your AI</h1><p>Sign in to Draftopus, then return to your assistant and start Connect again.</p><a href="/auth/sign-in">Sign in</a>`,401);
  try{
    if(request.method==='GET'&&url.pathname==='/oauth/authorize'){
      await aiRate(env,'consent:'+account.id,20);
      const p=url.searchParams,client=await env.DB.prepare('SELECT * FROM ai_clients WHERE id=?').bind(p.get('client_id')).first();
      if([...new Set(p.keys())].some(key=>p.getAll(key).length!==1))fault('invalid_request','OAuth parameters must not be repeated.');
      if(!p.has('scope'))p.set('scope','projects:read');
      if(!client||!JSON.parse(client.redirects).includes(p.get('redirect_uri'))||p.get('response_type')!=='code'||p.get('resource')!==aiResource(request)||p.get('code_challenge_method')!=='S256'||!/^[A-Za-z0-9_-]{43}$/.test(p.get('code_challenge')??'')||!scopeValid(p.get('scope')??'')||(p.get('state')?.length??0)>2048)fault('invalid_request','Return to your assistant and restart the connection.');
      const projects=await availableProjects(request,env,access);
      const id=random(),now=Date.now();
      await env.DB.prepare('INSERT INTO ai_requests(id,account_id,client_id,request,expires) VALUES(?,?,?,?,?)').bind(id,account.id,client.id,JSON.stringify(Object.fromEntries(p)),now+600000).run();
      return page('Authorize access',`<h1>Connect Your AI</h1><p><strong>${escape(client.name)}</strong> is requesting access. This client name is supplied by the assistant and is not a verified identity.</p><p class="muted">Sign-in will return to <code>${escape(new URL(p.get('redirect_uri')).origin)}</code>.</p><form method="post" action="/oauth/consent"><input type="hidden" name="request" value="${id}"><fieldset><legend>Choose projects</legend>${projects.map(p=>`<label><input type="checkbox" name="project" value="${escape(p.id)}">${escape(p.title??p.id)}</label>`).join('')||'<p>No online projects are available. Sync a project first.</p>'}</fieldset><p>Read access includes notes and project metadata in the projects you choose.</p>${p.get('scope').includes('projects:write')?'<label><input type="checkbox" name="write" value="yes">Allow this assistant to create, edit and organize content. Permanent deletion and bulk replacement are unavailable.</label>':''}<p class="muted">Access expires after 30 days. Revoke it at any time in Connect Your AI.</p><button name="decision" value="allow">Authorize selected projects</button> <button name="decision" value="deny">Cancel</button></form>`);
    }
    if(request.method!=='POST'||url.pathname!=='/oauth/consent')return page('Unavailable','<p>Method not allowed.</p>',405);
    if(request.headers.get('Origin')!==url.origin||request.headers.get('Content-Type')?.split(';')[0]!=='application/x-www-form-urlencoded')fault('invalid_request','Return to the authorization page.',403);
    const form=new URLSearchParams(await aiBody(request));
    const row=await env.DB.prepare('SELECT * FROM ai_requests WHERE id=? AND account_id=? AND expires>?').bind(form.get('request'),account.id,Date.now()).first();
    if(!row)fault('invalid_request','This authorization request expired or was already used.');
    const original=JSON.parse(row.request),redirect=new URL(original.redirect_uri);
    const ids=[...new Set(form.getAll('project'))];
    if(form.get('decision')!=='deny'&&(!ids.length||ids.length>20))fault('invalid_request','Choose between 1 and 20 projects.');
    const projects=[];
    if(form.get('decision')!=='deny')for(const id of ids){const {source,novel}=await projectAccess(request,env,access,id);projects.push({id,source,title:novel.title});}
    const consumed=await env.DB.prepare('DELETE FROM ai_requests WHERE id=? AND account_id=? AND expires>? RETURNING id').bind(row.id,account.id,Date.now()).first();
    if(!consumed)fault('invalid_request','This authorization request was already used.');
    if(form.get('decision')==='deny')redirect.searchParams.set('error','access_denied');
    else{
      const client=await env.DB.prepare('SELECT name FROM ai_clients WHERE id=?').bind(row.client_id).first();
      const id=crypto.randomUUID(),code=random(),now=Date.now(),scope='projects:read'+(original.scope.includes('projects:write')&&form.get('write')==='yes'?' projects:write':'');
      await env.DB.batch([
        env.DB.prepare('INSERT INTO ai_connections(id,account_id,client_id,name,owner_kind,projects,scope,created_at,expires) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,account.id,row.client_id,client.name,account.independent?'independent':'legacy',JSON.stringify(projects),scope,now,now+30*86400000),
        env.DB.prepare('INSERT INTO ai_codes(digest,connection_id,redirect_uri,challenge,expires) VALUES(?,?,?,?,?)').bind(await hash(code),id,original.redirect_uri,original.code_challenge,now+60000),
      ]);
      redirect.searchParams.set('code',code);
    }
    if(original.state)redirect.searchParams.set('state',original.state);
    redirect.searchParams.set('iss',aiOrigin(request));
    return new Response(null,{status:303,headers:{Location:redirect.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  }catch(error){return page('Connection needs attention',`<h1>Connection needs attention</h1><p>${escape(error instanceof AgentFault?error.message:'Please try connecting again.')}</p>`,error instanceof AgentFault?error.status:503);}
}
export async function aiConnectionSettings(request,env,account){
  if(!account)return aiJson({error:'Sign in required.'},401);
  const url=new URL(request.url);
  if(request.headers.get('X-Draftopus-Account')!==account.id)return aiJson({error:'Reopen settings for your current account.'},403);
  if(!aiEnabled(env))return aiJson({enabled:false,connections:[]});
  if(request.method==='GET'){
    if(url.searchParams.has('recovery')){
      const operation=await env.DB.prepare('SELECT o.*,c.projects FROM ai_operations o JOIN ai_connections c ON c.id=o.connection_id WHERE o.id=? AND c.account_id=?').bind(url.searchParams.get('recovery'),account.id).first();
      if(!operation?.recovery_pointer)return aiJson({error:'Use project Cloud history to restore this version.'},404);
      const prefix='accounts/'+await hash(account.id)+'/library/';
      const novel=await openStoredLibrary(env.BUCKET,prefix,operation.recovery_pointer).loadProject(operation.project_id);
      if(!novel)return aiJson({error:'Previous project version unavailable.'},404);
      return aiJson({novels:[novel],collections:[]},200,{'Content-Disposition':'attachment; filename="draftopus-before-ai-change.json"'});
    }
    const projectId=url.searchParams.get('project');
    const {results}=await env.DB.prepare('SELECT id,name,projects,scope,created_at AS createdAt,expires,revoked_at AS revokedAt,last_used AS lastUsed FROM ai_connections WHERE account_id=? ORDER BY created_at DESC LIMIT 100').bind(account.id).all();
    const activity=await env.DB.prepare('SELECT o.id,o.project_id AS projectId,o.tool,o.receipt,o.recovery_pointer,o.created_at AS createdAt FROM ai_operations o JOIN ai_connections c ON c.id=o.connection_id WHERE c.account_id=? AND (? IS NULL OR o.project_id=?) ORDER BY o.created_at DESC LIMIT 50').bind(account.id,projectId,projectId).all();
    return aiJson({enabled:true,endpoint:aiResource(request),connections:results.filter(row=>!projectId||JSON.parse(row.projects).some(p=>p.id===projectId)).map(({projects,...row})=>({...row,projectIds:JSON.parse(projects).map(p=>p.id)})),activity:activity.results.map(({receipt,recovery_pointer,...row})=>({...row,status:receipt?'Saved':'Outcome needs review',canDownloadPrevious:Boolean(recovery_pointer)}))});
  }
  if(request.method!=='DELETE'||request.headers.get('Origin')!==url.origin)return aiJson({error:'Invalid request.'},403);
  const id=url.searchParams.get('id');
  const result=await env.DB.prepare('UPDATE ai_connections SET revoked_at=? WHERE id=? AND account_id=?').bind(Date.now(),id,account.id).run();
  return result.meta.changes?aiJson({revoked:true}):aiJson({error:'Connection not found.'},404);
}

export async function maintainAIConnections(env){
  if(!aiEnabled(env))return;
  const now=Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM ai_requests WHERE expires<?').bind(now),
    env.DB.prepare('DELETE FROM ai_codes WHERE expires<?').bind(now),
    env.DB.prepare('DELETE FROM ai_tokens WHERE expires<?').bind(now),
    env.DB.prepare('DELETE FROM ai_rate_limits WHERE window<?').bind(Math.floor(now/60000)-1440),
    env.DB.prepare('DELETE FROM ai_operations WHERE created_at<?').bind(now-90*86400000),
    env.DB.prepare('DELETE FROM ai_clients WHERE created_at<? AND NOT EXISTS(SELECT 1 FROM ai_connections c WHERE c.client_id=ai_clients.id AND c.expires>? AND c.revoked_at IS NULL)').bind(now-90*86400000,now),
  ]);
}
