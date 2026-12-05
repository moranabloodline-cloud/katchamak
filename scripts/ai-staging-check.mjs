import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';

const projectId='draftopus-ai-agent-demo';
const result=document.querySelector('#results');
const connect=document.querySelector('#connect'),run=document.querySelector('#run'),revoke=document.querySelector('#revoke');
const storageKey='draftopus-staging-check-pkce';
let client,tokens,registration;
const show=text=>{result.textContent+='\n'+text;};
const ensure=(value,message)=>{if(!value)throw new Error(message);};
const encoded=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=()=>encoded(crypto.getRandomValues(new Uint8Array(48)));
async function form(path,body){const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)});ensure(response.ok,'Authorization failed. Start a new connection check.');return response.json();}
async function discover(){
  const response=await fetch('/.well-known/oauth-protected-resource/api/mcp');ensure(response.ok,'Resource discovery failed.');
  const data=await response.json();ensure(data.resource===location.origin+'/api/mcp','Resource points outside staging.');
  const authorization=await (await fetch('/.well-known/oauth-authorization-server')).json();
  for(const name of ['issuer','authorization_endpoint','token_endpoint','registration_endpoint','revocation_endpoint'])ensure(new URL(authorization[name]).origin===location.origin,'Authorization URL points outside staging.');
  return authorization;
}
connect.onclick=async()=>{
  connect.disabled=true;result.textContent='Checking staging URLs…';
  try{
    const metadata=await discover(),verifier=random(),state=random(),redirect=location.origin+'/_stage/check/callback';
    const response=await fetch(metadata.registration_endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'Draftopus hosted HTTPS verifier',redirect_uris:[redirect],token_endpoint_auth_method:'none'})});
    ensure(response.ok,'Could not register the test client. Try again later.');const registered=await response.json();
    const challenge=encoded(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
    sessionStorage.setItem(storageKey,JSON.stringify({verifier,state,redirect,clientId:registered.client_id,expires:Date.now()+300000}));
    const authorization=new URL(metadata.authorization_endpoint);authorization.search=new URLSearchParams({client_id:registered.client_id,response_type:'code',redirect_uri:redirect,resource:location.origin+'/api/mcp',scope:'projects:read projects:write',code_challenge:challenge,code_challenge_method:'S256',state});
    location.assign(authorization.href);
  }catch(error){show(error.message);connect.disabled=false;}
};
async function call(name,args){const value=await client.callTool({name,arguments:args});ensure(!value.isError,value.structuredContent?.message??'The tool could not complete the check.');return value.structuredContent??JSON.parse(value.content[0].text);}
run.onclick=async()=>{
  run.disabled=true;
  try{
    const p={projectId},projects=await call('list_projects',{});ensure(projects.items.length===1&&projects.items[0].id===projectId,'Unexpected project access.');show('PASS: only the synthetic project is visible.');
    const initial=await call('read_note',{...p,noteId:'chapter-1'});ensure(initial.text.includes('silver compass'),'Synthetic manuscript read failed.');show('PASS: manuscript read over hosted HTTPS.');
    let revision=(await call('get_project',p)).revision;
    const requestId=crypto.randomUUID();
    const created=await call('create_note',{...p,section:'codex',title:'Hosted verification note',text:'Created by the isolated HTTPS connection check.',baseRevision:revision,requestId});revision=created.revision;
    await call('update_note',{...p,noteId:created.noteId,appendText:'Read and write verified.',baseRevision:revision,requestId:crypto.randomUUID()});
    ensure((await call('read_note',{...p,noteId:created.noteId})).text.includes('Read and write verified.'),'Saved update was not readable.');show('PASS: note creation, update and persisted read.');
    const account=await (await fetch('/api/account')).json();
    const previous=await fetch('/api/ai-connections?recovery='+requestId,{headers:{'X-Draftopus-Account':account.id}});ensure(previous.ok,'Recovery download failed.');
    const snapshot=await previous.json();ensure(snapshot.novels.length===1&&snapshot.novels[0].id===projectId&&!snapshot.novels[0].sections.codex.some(n=>n.id===created.noteId),'Recovery copy is not the pre-edit project.');show('PASS: authenticated recovery copy contains the pre-edit project.');
    const links=await call('get_links',{...p,noteId:'chapter-1'});ensure(Array.isArray(links.items),'Structured link discovery failed.');show('PASS: structured tool responses.');
    show('Read/write/recovery checks complete. The new note is visible in your demo Codex.');
  }catch(error){show('FAILED: '+error.message);}finally{run.disabled=false;}
};
revoke.onclick=async()=>{
  revoke.disabled=true;
  try{
    await form('/oauth/revoke',{token:tokens.refresh_token,client_id:registration.clientId});
    const response=await fetch('/api/mcp',{method:'POST',headers:{Authorization:'Bearer '+tokens.access_token,'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'server/discover'})});
    ensure(response.status===401,'Revoked access was not rejected.');show('PASS: revocation rejected the previous token with HTTP 401.');
    tokens=null;await client.close();run.disabled=true;
  }catch(error){show('FAILED: '+error.message);revoke.disabled=false;}
};
async function callback(){
  if(location.pathname!=='/_stage/check/callback')return;
  const query=new URLSearchParams(location.search),pending=JSON.parse(sessionStorage.getItem(storageKey)??'null');
  sessionStorage.removeItem(storageKey);
  history.replaceState(null,'','/_stage/check');
  try{
    ensure(pending&&pending.expires>Date.now()&&pending.state===query.get('state')&&query.get('iss')===location.origin&&query.has('code'),'Authorization expired or state/issuer did not match. Start again.');
    registration=pending;
    tokens=await form('/oauth/token',{grant_type:'authorization_code',client_id:pending.clientId,redirect_uri:pending.redirect,resource:location.origin+'/api/mcp',code:query.get('code'),code_verifier:pending.verifier});
    client=new Client({name:'draftopus-hosted-verifier',version:'1.0.0'});
    await client.connect(new StreamableHTTPClientTransport(new URL('/api/mcp',location.origin),{requestInit:{headers:{Authorization:'Bearer '+tokens.access_token}}}));
    const tools=await client.listTools();ensure(tools.tools.length===17,'Editing was not authorized or the expected tool set changed.');
    result.textContent='PASS: hosted OAuth PKCE, state and issuer.\nPASS: official MCP SDK connected and discovered 17 tools.\nAccess tokens are kept only in this page’s memory. Reloading requires reconnecting.';
    run.disabled=false;revoke.disabled=false;
  }catch(error){result.textContent='FAILED: '+error.message;}
}
void callback();
