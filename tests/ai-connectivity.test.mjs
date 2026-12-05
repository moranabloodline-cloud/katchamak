import assert from 'node:assert/strict';
import test from 'node:test';
import {spawn} from 'node:child_process';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import sourceApp from '../scripts/sites-runtime.mjs';
const app=process.env.DRAFTOPUS_TEST_PACKAGED_AI==='1'?(await import('../dist/server/index.js')).default:sourceApp;
import {aiEnvironment} from './fixtures/ai-environment.mjs';
import {openStoredLibrary} from '../scripts/library-storage.mjs';
import {cloudLibraryApi} from '../scripts/cloud-library-runtime.mjs';

async function fixture(t){
  const state=aiEnvironment(t);
  const server=Bun.serve({hostname:'127.0.0.1',port:0,fetch:req=>app.fetch(req,state.env)});
  t.after(()=>server.stop(true));
  const origin=server.url.origin;
  const ownerHeaders=(who=state.owners[0])=>({Origin:origin,'oai-authenticated-user-id':who.id,'oai-authenticated-user-email':who.email,'X-Draftopus-Account':who.id});
  const post=(path,values)=>fetch(origin+path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(values)});
  async function authorize(write=true,who=state.owners[0]){
    const verifier=randomBytes(48).toString('base64url');
    const challenge=createHash('sha256').update(verifier).digest('base64url');
    const redirect=origin+'/callback';
    const registered=await fetch(origin+'/oauth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'Integration test assistant',redirect_uris:[redirect],token_endpoint_auth_method:'none'})});
    assert.equal(registered.status,201);const client=await registered.json();
    const params={client_id:client.client_id,response_type:'code',redirect_uri:redirect,resource:origin+'/api/mcp',scope:'projects:read projects:write',code_challenge:challenge,code_challenge_method:'S256',state:'fixture-state'};
    const consent=await fetch(origin+'/oauth/authorize?'+new URLSearchParams(params),{headers:ownerHeaders(who)});
    assert.equal(consent.status,200);assert.equal(consent.headers.get('Referrer-Policy'),'same-origin');const markup=await consent.text();assert.doesNotMatch(markup,/OTHER ACCOUNT PRIVATE TEXT/);
    const request=markup.match(/name="request" value="([a-f0-9]{64})"/)[1];
    const opaqueOrigin=await fetch(origin+'/oauth/consent',{method:'POST',headers:{...ownerHeaders(who),Origin:'null','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({request,project:'draftopus-ai-agent-demo',decision:'allow'}),redirect:'manual'});
    assert.equal(opaqueOrigin.status,403,'Opaque browser origins remain rejected without consuming the consent request');
    const response=await fetch(origin+'/oauth/consent',{method:'POST',headers:{...ownerHeaders(who),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({request,project:'draftopus-ai-agent-demo',decision:'allow',...(write?{write:'yes'}:{})}),redirect:'manual'});
    assert.equal(response.status,303);assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');const callback=new URL(response.headers.get('Location'));assert.equal(callback.searchParams.get('state'),'fixture-state');
    const code=callback.searchParams.get('code');
    const input={grant_type:'authorization_code',client_id:client.client_id,redirect_uri:redirect,resource:origin+'/api/mcp',code,code_verifier:verifier};
    const badVerifier=await post('/oauth/token',{...input,code_verifier:'a'.repeat(64)});assert.equal(badVerifier.status,400);
    const tokenResponse=await post('/oauth/token',input);assert.equal(tokenResponse.status,200);
    const tokens=await tokenResponse.json();
    return {tokens,input,client,request,headers:ownerHeaders(who),who};
  }
  async function connect(tokens){
    const client=new Client({name:'draftopus-test-client',version:'1.0.0'});
    await client.connect(new StreamableHTTPClientTransport(new URL(origin+'/api/mcp'),{requestInit:{headers:{Authorization:'Bearer '+tokens.access_token}}}));
    t.after(()=>client.close());return client;
  }
  const call=async(client,name,args={})=>{
    const result=await client.callTool({name,arguments:args});
    return {result,data:result.structuredContent??JSON.parse(result.content[0].text)};
  };
  return {...state,origin,ownerHeaders,post,authorize,connect,call};
}
test('real HTTP MCP connection discovers tools and performs scoped project workflows with revision protection',async t=>{
  const f=await fixture(t),grant=await f.authorize(),client=await f.connect(grant.tokens);
  const discovered=await client.listTools();assert.equal(discovered.tools.length,17);
  assert(discovered.tools.every(tool=>tool.inputSchema.additionalProperties===false));
  const projects=(await f.call(client,'list_projects')).data;assert.deepEqual(projects.items.map(p=>p.id),['draftopus-ai-agent-demo']);
  const p={projectId:'draftopus-ai-agent-demo'};
  let revision=(await f.call(client,'get_project',p)).data.revision;
  const search=(await f.call(client,'search_notes',{...p,query:'compass'})).data;assert(search.items.length>=3);
  const first=(await f.call(client,'read_note',{...p,noteId:'chapter-1',length:20})).data;assert.equal(first.text.length,20);assert.equal(first.nextOffset,20);
  const remaining=(await f.call(client,'read_note',{...p,noteId:'chapter-1',offset:20})).data;assert.match(remaining.text,/silver compass/);
  assert(!(JSON.stringify(first)+JSON.stringify(remaining)).includes('OTHER ACCOUNT PRIVATE TEXT'));
  async function change(name,args){const input={...p,baseRevision:revision,requestId:randomUUID(),...args};const {result,data}=await f.call(client,name,input);assert(!result.isError,JSON.stringify(data));revision=data.revision;return {input,data};}
  const folder=await change('create_note',{section:'research',title:'Harbour sources',kind:'folder'});
  const created=await change('create_note',{section:'codex',title:'June Vale',text:'The harbour archivist.',aliases:['Archivist June']});
  const recovery=await fetch(f.origin+'/api/ai-connections?recovery='+created.input.requestId,{headers:f.ownerHeaders()});assert.equal(recovery.status,200);
  assert(!(await recovery.json()).novels[0].sections.codex.some(n=>n.title==='June Vale'));
  assert.equal((await fetch(f.origin+'/api/ai-connections?recovery='+created.input.requestId,{headers:f.ownerHeaders(f.owners[1])})).status,404);
  const repeated=await f.call(client,'create_note',created.input);assert.deepEqual(repeated.data,created.data);
  const changedRequest=await f.call(client,'create_note',{...created.input,title:'Different'});assert.equal(changedRequest.data.code,'request_id_reused');
  await change('update_note',{noteId:'chapter-2',replaceText:{old:'brass compass',replacement:'silver compass'}});
  const literal=await f.call(client,'read_note',{...p,noteId:'chapter-2'});assert.match(literal.data.text,/silver compass/);
  await change('move_note',{noteId:'ferry-research',parentId:folder.data.noteId});
  await change('link_notes',{noteId:'chapter-2',targetId:created.data.noteId});
  const links=(await f.call(client,'get_links',{...p,noteId:created.data.noteId})).data;assert(links.items.some(n=>n.id==='chapter-2'&&n.backlink));
  await change('update_note',{noteId:'arrival-event',event:{start:0,precision:'day'}});
  const timeline=(await f.call(client,'get_timeline',p)).data;assert.equal(timeline.items.length,2);assert(timeline.calendar);
  const date={year:2000,month:0,day:1,hour:0,minute:0};
  const converted=(await f.call(client,'convert_timeline_date',{...p,date})).data;assert.deepEqual(converted.date,date);
  await change('upsert_planning_card',{boardId:'publishing-board',columnId:'todo',title:'Review metadata',description:'Check title and author.'});
  await change('upsert_planning_card',{boardId:'publishing-board',columnId:'done',cardId:'check-continuity',complete:true});
  // Reset the bounded write window after exercising its exact configured limit.
  f.sql.query("DELETE FROM ai_rate_limits WHERE bucket LIKE 'writes:%'").run();
  await change('add_relationship',{treeId:'family-tree',from:'mara',to:'elias',kind:'sibling'});
  await change('prepare_publishing',{included:['chapter-1','chapter-2','chapter-3']});
  const publishing=(await f.call(client,'get_publishing',p)).data;assert.equal(publishing.remoteFileGeneration,false);assert.equal(publishing.items.length,1);assert.equal(new URL(publishing.browserUrl).origin,f.origin);assert.match(new URL(publishing.browserUrl).hash,/tab=publish/);
  const assets=(await f.call(client,'list_assets',p)).data;assert.equal(assets.items[0].id,'demo-gallery-folder');
  const conflict=await f.call(client,'update_note',{...p,noteId:'chapter-1',baseRevision:1,requestId:randomUUID(),appendText:'Stale update'});assert.equal(conflict.data.code,'revision_conflict');
  const wrongProject=await f.call(client,'get_project',{projectId:'unapproved-project'});assert.equal(wrongProject.data.code,'project_forbidden');
  const invalid=await client.callTool({name:'create_note',arguments:{...p,section:'admin'}});assert(invalid.isError);
  await assert.rejects(client.callTool({name:'delete_project',arguments:p}),/not found/);
  const wipe=await f.call(client,'update_note',{...p,noteId:'chapter-1',text:'',baseRevision:revision,requestId:randomUUID()});assert.equal(wipe.data.code,'destructive_change');
  const browserResponse=await cloudLibraryApi(new Request(f.origin+'/api/library',{method:'POST',headers:{...grant.headers,'X-Katchamak-Account':grant.who.id,'Content-Type':'application/json'},body:JSON.stringify({revision:1,snapshot:{novels:[],collections:[]}})}),f.env,undefined,grant.who);
  assert.equal(browserResponse.status,409);
  const row=f.sql.query('SELECT snapshot_key FROM cloud_libraries WHERE account_id=?').get(grant.who.id);
  const prefix='accounts/'+createHash('sha256').update(grant.who.id).digest('hex')+'/library/';
  const saved=await openStoredLibrary(f.env.BUCKET,prefix,row.snapshot_key).loadProject(p.projectId);
  assert.match(saved.sections.binder[0].children[0].content,/<strong>silver compass<\/strong>/);
  assert.equal(saved.sections.codex.filter(n=>n.id===created.data.noteId).length,1);
  assert(f.sql.query('SELECT recovery_pointer FROM ai_operations WHERE id=?').get(created.input.requestId).recovery_pointer);
});
test('OAuth PKCE, audience, single-use codes, refresh rotation, expiry, revocation and account isolation',async t=>{
  const f=await fixture(t),a=await f.authorize(false),client=await f.connect(a.tokens);
  assert.equal((await client.listTools()).tools.length,10);
  const replay=await f.post('/oauth/token',a.input);assert.equal(replay.status,400);
  const invalid=await fetch(f.origin+'/api/mcp',{method:'POST',headers:{Authorization:'Bearer invalid','Content-Type':'application/json'},body:'{}'});assert.equal(invalid.status,401);assert.match(invalid.headers.get('WWW-Authenticate'),/oauth-protected-resource/);
  const noAuth=await fetch(f.origin+'/api/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(noAuth.status,401);
  const hostile=await fetch(f.origin+'/api/mcp',{method:'POST',headers:{Origin:'https://evil.invalid','Content-Type':'application/json'},body:'{}'});assert.equal(hostile.status,403);
  const forged=await fetch(f.origin+'/api/ai-connections',{headers:{...f.ownerHeaders(f.owners[1]),'X-Draftopus-Account':f.owners[0].id}});assert.equal(forged.status,403);
  const own=await fetch(f.origin+'/api/ai-connections',{headers:f.ownerHeaders()});const connection=(await own.json()).connections[0];assert(connection.lastUsed);
  assert(!JSON.stringify(f.sql.query('SELECT * FROM ai_tokens').all()).includes(a.tokens.access_token));
  const wrongAudience=await f.post('/oauth/token',{grant_type:'refresh_token',client_id:a.client.client_id,refresh_token:a.tokens.refresh_token,resource:'https://elsewhere.invalid/api/mcp'});assert.equal(wrongAudience.status,400);
  const refreshed=await f.post('/oauth/token',{grant_type:'refresh_token',client_id:a.client.client_id,refresh_token:a.tokens.refresh_token,resource:f.origin+'/api/mcp'});assert.equal(refreshed.status,200);const rotated=await refreshed.json();
  const reuse=await f.post('/oauth/token',{grant_type:'refresh_token',client_id:a.client.client_id,refresh_token:a.tokens.refresh_token,resource:f.origin+'/api/mcp'});assert.equal(reuse.status,400);
  const revoked=await fetch(f.origin+'/api/mcp',{method:'POST',headers:{Authorization:'Bearer '+rotated.access_token,'Content-Type':'application/json'},body:'{}'});assert.equal(revoked.status,401);
  const b=await f.authorize();const digest=createHash('sha256').update(b.tokens.access_token).digest('hex');f.sql.query('UPDATE ai_tokens SET expires=1 WHERE digest=?').run(digest);
  const expired=await fetch(f.origin+'/api/mcp',{method:'POST',headers:{Authorization:'Bearer '+b.tokens.access_token,'Content-Type':'application/json'},body:'{}'});assert.equal(expired.status,401);
  const c=await f.authorize(),other=await f.authorize(true,f.owners[1]),otherClient=await f.connect(other.tokens);
  const privateNote=(await f.call(otherClient,'read_note',{projectId:'draftopus-ai-agent-demo',noteId:'manuscript'})).data;assert.match(privateNote.text,/OTHER ACCOUNT PRIVATE TEXT/);
  const cClient=await f.connect(c.tokens);const ordinary=(await f.call(cClient,'read_note',{projectId:'draftopus-ai-agent-demo',noteId:'manuscript'})).data;assert.doesNotMatch(ordinary.text,/OTHER ACCOUNT/);
  const connections=await (await fetch(f.origin+'/api/ai-connections',{headers:f.ownerHeaders()})).json();
  const target=connections.connections.find(row=>!row.revokedAt&&row.expires>Date.now());
  const denied=await fetch(f.origin+'/api/ai-connections?id='+target.id,{method:'DELETE',headers:f.ownerHeaders(f.owners[1])});assert.equal(denied.status,404);
  const revoke=await fetch(f.origin+'/api/ai-connections?id='+target.id,{method:'DELETE',headers:f.ownerHeaders()});assert.equal(revoke.status,200);
});
test('pagination, network loss and storage failures never duplicate or erase manuscripts',async t=>{
  const f=await fixture(t),grant=await f.authorize(),client=await f.connect(grant.tokens),p={projectId:'draftopus-ai-agent-demo'};
  const first=(await f.call(client,'list_notes',{...p,limit:2})).data;assert.equal(first.items.length,2);assert(first.nextCursor);
  const second=(await f.call(client,'list_notes',{...p,limit:2,cursor:first.nextCursor})).data;assert(!first.items.some(n=>second.items.some(m=>m.id===n.id)));
  const get=await f.call(client,'get_project',p),input={...p,section:'codex',title:'Lost response character',text:'Synthetic.',baseRevision:get.data.revision,requestId:randomUUID()};
  // Execute a real HTTP request, deliberately discard its response, then retry the same operation.
  await client.callTool({name:'create_note',arguments:input});
  const retry=(await f.call(client,'create_note',input)).data;assert.equal(retry.noteId,input.requestId);
  const results=(await f.call(client,'search_notes',{...p,query:'Lost response character'})).data;assert.equal(results.total,1);
  const stale=(await f.call(client,'list_notes',{...p,limit:2,cursor:first.nextCursor})).data;assert.equal(stale.code,'stale_cursor');
  const put=f.env.BUCKET.put;f.env.BUCKET.put=async()=>{throw new Error('Simulated network interruption');};
  const failedInput={...p,section:'research',title:'Interrupted',baseRevision:retry.revision,requestId:randomUUID()};
  const failed=await f.call(client,'create_note',failedInput);assert(failed.result.isError);
  f.env.BUCKET.put=put;
  const recovered=await f.call(client,'create_note',failedInput);assert.equal(recovered.data.noteId,failedInput.requestId);
  const preserved=(await f.call(client,'read_note',{...p,noteId:'chapter-1'})).data;assert.match(preserved.text,/silver compass/);
  const recoveredNote=(await f.call(client,'search_notes',{...p,query:'Interrupted'})).data;assert.equal(recoveredNote.total,1);
});

test('official MCP Inspector discovers the real HTTP server and calls a read tool',async t=>{
  const f=await fixture(t),grant=await f.authorize(false);
  async function inspector(extra){
    // Ephemeral synthetic credential is passed directly to the child, never printed or persisted.
    const child=spawn('node',['node_modules/@modelcontextprotocol/inspector/clients/launcher/build/index.js','--cli',f.origin+'/api/mcp','--transport','http','--header','Authorization: Bearer '+grant.tokens.access_token,'--format','json','--quiet',...extra],{
      env:{...process.env,HTTP_PROXY:'',HTTPS_PROXY:'',http_proxy:'',https_proxy:'',NO_PROXY:'127.0.0.1,localhost'},stdio:['ignore','pipe','pipe']});
    const timer=setTimeout(()=>child.kill(),30000);let stdout='',stderr='';child.stdout.on('data',chunk=>stdout+=chunk);child.stderr.on('data',chunk=>stderr+=chunk);
    const code=await new Promise(resolve=>child.on('exit',resolve));clearTimeout(timer);
    assert.equal(code,0,stderr.replaceAll(grant.tokens.access_token,'[redacted]'));
    return JSON.parse(stdout);
  }
  const tools=await inspector(['--method','tools/list','--strict']);
  assert(JSON.stringify(tools).includes('read_note'));
  const read=await inspector(['--method','tools/call','--tool-name','read_note','--tool-args-json',JSON.stringify({projectId:'draftopus-ai-agent-demo',noteId:'chapter-1'})]);
  assert(JSON.stringify(read).includes('silver compass'));
});
test('large projects page without omissions, duplicate IDs, or unbounded manuscript responses',async t=>{
  const f=await fixture(t),owner=f.owners[0];
  const pointer=f.sql.query('SELECT snapshot_key FROM cloud_libraries WHERE account_id=?').get(owner.id).snapshot_key;
  const snapshot=JSON.parse(new TextDecoder().decode(f.objects.get(pointer)));
  const sample=snapshot.novels[0].sections.research[0];
  snapshot.novels[0].sections.research=Array.from({length:2500},(_,i)=>({...sample,id:'research-'+i,title:'Synthetic research '+i}));
  f.objects.set(pointer,new TextEncoder().encode(JSON.stringify(snapshot)));
  const grant=await f.authorize(false),client=await f.connect(grant.tokens),seen=new Set();let cursor;
  do{const page=(await f.call(client,'list_notes',{projectId:'draftopus-ai-agent-demo',section:'research',limit:100,...(cursor?{cursor}:{})})).data;
    assert.equal(page.total,2500);for(const note of page.items){assert(!seen.has(note.id));assert(!('text' in note));seen.add(note.id);}cursor=page.nextCursor;
  }while(cursor);
  assert.equal(seen.size,2500);
});

test('legacy MCP versions and workspace launch stay compatible while new connectivity is disabled by default',async t=>{
  const f=await fixture(t),grant=await f.authorize(false);
  for(const version of ['2025-03-26','2025-06-18','2025-11-25']){
    const response=await fetch(f.origin+'/api/mcp',{method:'POST',headers:{Authorization:'Bearer '+grant.tokens.access_token,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:version,capabilities:{},clientInfo:{name:'legacy-test',version:'1'}}})});
    assert.equal(response.status,200);assert((await response.text()).includes(version));
  }
  const globals={publishedRelease:globalThis.publishedRelease,DEPLOY_CONFIG:globalThis.DEPLOY_CONFIG,APP_BUILD:globalThis.APP_BUILD,SOURCE_VERSION:globalThis.SOURCE_VERSION};
  Object.assign(globalThis,{publishedRelease:async()=>null,DEPLOY_CONFIG:{runtimeHash:'fixture'},APP_BUILD:'a'.repeat(64),SOURCE_VERSION:{sourceCommit:'fixture'}});t.after(()=>Object.assign(globalThis,globals));
  const old=await fetch(f.origin+'/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/list'})});assert.equal(old.status,200);assert.equal((await old.json()).result.tools[0].name,'open_novel_studio');
  delete f.env.DRAFTOPUS_AI_CONNECTIONS;
  assert.equal((await fetch(f.origin+'/api/mcp')).status,404);
  const settings=await (await fetch(f.origin+'/api/ai-connections',{headers:f.ownerHeaders()})).json();assert.equal(settings.enabled,false);
});
test('connection rate limits and consent boundaries reject unsupported requests',async t=>{
  const f=await fixture(t),grant=await f.authorize(false),client=await f.connect(grant.tokens);
  const tools=(await client.listTools()).tools;assert(tools.every(tool=>tool.annotations.readOnlyHint));
  await assert.rejects(client.callTool({name:'update_note',arguments:{projectId:'draftopus-ai-agent-demo',noteId:'chapter-1',baseRevision:1,requestId:randomUUID(),appendText:'Forbidden'}}),/not found/);
  const badRegistration=await fetch(f.origin+'/oauth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'Bad redirect',redirect_uris:['https://evil.invalid/callback#fragment']})});assert.equal(badRegistration.status,400);
  const duplicateParams=new URLSearchParams({client_id:grant.client.client_id,response_type:'code',redirect_uri:f.origin+'/callback',resource:f.origin+'/api/mcp',scope:'projects:read',code_challenge:'a'.repeat(43),code_challenge_method:'S256'});
  duplicateParams.append('redirect_uri','https://evil.invalid/callback');
  const duplicateRedirect=await fetch(f.origin+'/oauth/authorize?'+duplicateParams,{headers:f.ownerHeaders()});assert.equal(duplicateRedirect.status,400);assert.equal(duplicateRedirect.headers.get('Location'),null);
  const noAccount=await fetch(f.origin+'/oauth/authorize');assert.equal(noAccount.status,401);
  const connection=f.sql.query('SELECT id FROM ai_connections').get();
  f.sql.query('UPDATE ai_rate_limits SET count=60 WHERE bucket=?').run('connection:'+connection.id);
  const limited=await fetch(f.origin+'/api/mcp',{method:'POST',headers:{Authorization:'Bearer '+grant.tokens.access_token,'Content-Type':'application/json'},body:'{}'});assert.equal(limited.status,429);assert.equal(limited.headers.get('Retry-After'),'60');
});
