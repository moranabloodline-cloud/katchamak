import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import test from 'node:test';
import { Database } from 'bun:sqlite';
import { accountApi } from '../scripts/accounts-runtime.mjs';
import { manageProjectApiKeys, readProjectWithApiKey } from '../scripts/project-api-keys.mjs';
import app from '../scripts/sites-runtime.mjs';
import { newNovel } from '../src/lib/kachamak/seed.ts';
import { packProject } from '../src/lib/kachamak/project-sync.ts';

const origin = 'https://workspace.invalid';
const appOrigin = 'https://app.draftopus.com';
const sitesOrigin = 'https://nikola-novel-studio.morana-bloodline.chatgpt.site';
const keyPath = id => '/api/projects/' + encodeURIComponent(id) + '/api-keys';
const readPath = id => '/api/v1/projects/' + encodeURIComponent(id);

function database(t) {
  const sql = new Database(':memory:');
  t.after(() => sql.close());
  sql.exec('PRAGMA foreign_keys=ON');
  for (const file of readdirSync('drizzle').filter(name => name.endsWith('.sql')).sort()) {
    sql.exec(readFileSync('drizzle/' + file, 'utf8'));
  }
  const DB = {
    prepare(query) {
      const statement = sql.query(query);
      const bound = (values = []) => ({
        bind: (...args) => bound(args),
        first: () => statement.get(...values),
        all: () => ({results: statement.all(...values)}),
        run: () => ({meta: {changes: statement.run(...values).changes}}),
      });
      return bound();
    },
    batch: statements => sql.transaction(() => statements.map(statement => statement.run()))(),
  };
  return {sql, DB};
}

function seedAccount(sql, id) {
  const email = id + '@example.invalid';
  sql.query('INSERT INTO accounts (id,email,created_at,last_seen) VALUES (?,?,1,?)').run(id, email, Date.now());
  sql.query("INSERT INTO licenses (email,plan,updated_at,updated_by) VALUES (?,'lifetime',1,'fixture')").run(email);
  return {id,email};
}

function manuscript(title) {
  const novel = newNovel(title, 'Fixture writer');
  novel.sections.binder = [
    {id:'chapter',title:'Opening',kind:'doc',content:'<p>A lantern by the sea.</p>',notes:'private revision notes',children:[]},
    {id:'hidden-folder',title:'Hidden folder',kind:'folder',hidden:true,children:[
      {id:'hidden-child',title:'Hidden child',kind:'doc',content:'private hidden chapter',children:[]},
    ]},
  ];
  novel.sections.codex = [{id:'place',title:'The harbour',kind:'doc',content:'<p>Setting description.</p>',children:[]}];
  novel.sections.research = [{id:'research',title:'private research',content:'Research only',children:[]}];
  novel.trash = [{title:'private deleted chapter'}];
  return novel;
}

function managementRequest(path, account, method = 'GET', body, host = origin) {
  const headers = {Origin:host,'X-Draftopus-Account':account.id,
    'oai-authenticated-user-id':account.id,'oai-authenticated-user-email':account.email};
  if (body) headers['Content-Type'] = 'application/json';
  return new Request(host + path, {method,headers,body:body && JSON.stringify(body)});
}

const readRequest = (projectId, secret, host = origin, headers = {}) => new Request(host + readPath(projectId), {
  headers:{Authorization:'Bearer ' + secret,...headers},
});

test('a legacy author manages revocable keys for an individual saved project through the Sites routes', async t => {
  const {sql, DB} = database(t);
  const a = seedAccount(sql,'legacy-a'), b = seedAccount(sql,'legacy-b');
  const novel = manuscript('Harbour'), second = manuscript('Another draft');
  const demo = {...manuscript('Demo copy'), demo:{key:'morrigans-ocean',version:1}};
  const other = {...manuscript('Separate author'),id:novel.id};
  const objects = new Map();
  for (const [owner,novels] of [[a,[novel,second,demo]],[b,[other]]]) {
    const prefix = createHash('sha256').update(owner.id).digest('hex');
    const key = 'accounts/' + prefix + '/library/fixture.json';
    objects.set(key,JSON.stringify({novels,collections:[]}));
    sql.query('INSERT INTO cloud_libraries(account_id,revision,snapshot_key,updated_at) VALUES(?,1,?,1)').run(owner.id,key);
  }
  const env = {DB,BUCKET:{get:async key => objects.has(key) ? new Response(objects.get(key)) : null},
    DRAFTOPUS_LEGACY_EMAILS:JSON.stringify([a.email,b.email])};
  const previousAccountApi = globalThis.accountApi;
  globalThis.accountApi = accountApi;
  t.after(() => { globalThis.accountApi = previousAccountApi; });
  const manage = (projectId, owner, method, body) => app.fetch(managementRequest(keyPath(projectId),owner,method,body),env);
  const read = (projectId,secret) => app.fetch(readRequest(projectId,secret),env);
  const initial = await manage(novel.id,a);
  assert.equal(initial.status,200);
  const initialList = await initial.json();
  assert.deepEqual(initialList.keys,[]);
  assert.equal(initialList.endpoint,origin + readPath(novel.id));
  const issued = await manage(novel.id,a,'POST',{name:' My reader '});
  assert.equal(issued.status,201);
  assert.match(issued.headers.get('Cache-Control'),/no-store/);
  const {key,secret} = await issued.json();
  assert.equal(key.name,'My reader');
  assert.equal(typeof secret,'string');
  const listed = await (await manage(novel.id,a)).json();
  assert.deepEqual(listed.keys,[key]);
  assert.equal(JSON.stringify(listed).includes(secret),false);
  const persisted = sql.query('SELECT * FROM project_api_keys').get();
  assert.equal(JSON.stringify(persisted).includes(secret),false);
  assert.match(persisted.key_hash,/^[0-9a-f]{64}$/);
  assert.equal(persisted.owner_kind,'legacy');
  assert.equal(persisted.source,'legacy');
  assert.deepEqual((await (await manage(second.id,a)).json()).keys,[]);
  assert.deepEqual((await (await manage(novel.id,b)).json()).keys,[]);
  const previousTab = managementRequest(keyPath(novel.id),b);
  previousTab.headers.set('X-Draftopus-Account',a.id);
  assert.equal((await app.fetch(previousTab,env)).status,403);
  const response = await read(novel.id,secret);
  assert.equal(response.status,200);
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  const result = await response.json();
  assert.equal(result.project.id,novel.id);
  assert.equal(result.project.title,'Harbour');
  assert.deepEqual(result.project.notes.map(n => [n.section,n.id,n.text]),[
    ['binder','chapter','A lantern by the sea.'],['codex','place','Setting description.'],
  ]);
  assert.doesNotMatch(JSON.stringify(result),/private |Hidden child|Hidden folder|Separate author|Another draft/);
  const libraryPrefix = 'accounts/' + createHash('sha256').update(a.id).digest('hex') + '/library/';
  const base = libraryPrefix + 'fixture-project.json';
  const layer = libraryPrefix + 'fixture-notes.json';
  const index = libraryPrefix + 'fixture-index.json';
  objects.set(base,JSON.stringify(novel));
  objects.set(layer,JSON.stringify({
    projectTimes:[{projectId:novel.id,updatedAt:2}],
    notes:[{projectId:novel.id,noteId:'chapter',fields:{content:'<p>A revised lantern scene.</p>'},remove:[]}],
  }));
  objects.set(index,JSON.stringify({
    version:1,metadata:{collections:[]},projects:[{card:{id:novel.id},base,layers:[layer]}],
  }));
  sql.query('UPDATE cloud_libraries SET snapshot_key=?,revision=2 WHERE account_id=?').run(index,a.id);
  const indexedResponse = await read(novel.id,secret);
  assert.equal(indexedResponse.status,200);
  assert.deepEqual((await indexedResponse.json()).project.notes.map(n => [n.section,n.id,n.text]),[
    ['binder','chapter','A revised lantern scene.'],['codex','place','Setting description.'],
  ]);
  sql.query('UPDATE cloud_libraries SET snapshot_key=?,revision=1 WHERE account_id=?').run(libraryPrefix+'fixture.json',a.id);
  const endpoint = appOrigin + readPath(novel.id);
  for (const host of [sitesOrigin,appOrigin]) {
    const existing = await app.fetch(managementRequest(keyPath(novel.id),a,'GET',undefined,host),env);
    const listing = await existing.json();
    assert.equal(listing.endpoint,endpoint);
    assert.deepEqual(listing.keys,[key]);
    const sameKey = await app.fetch(readRequest(novel.id,secret,host),env);
    assert.equal(sameKey.status,200);
    assert.equal(sameKey.headers.get('Location'),null);
    assert.deepEqual(await sameKey.json(),result);
  }
  for (const [host,caller] of [[appOrigin,sitesOrigin],[sitesOrigin,appOrigin]]) {
    const options = await app.fetch(new Request(host + readPath(novel.id),{method:'OPTIONS',headers:{
      Origin:caller,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization',
    }}),env);
    assert.equal(options.status,204);
    assert.equal(options.headers.get('Access-Control-Allow-Origin'),caller);
    assert.equal(options.headers.get('Access-Control-Allow-Methods'),'GET');
    assert.equal(options.headers.get('Access-Control-Allow-Headers'),'Authorization');
    assert.equal(options.headers.get('Access-Control-Allow-Credentials'),null);
    const browserRead = await app.fetch(readRequest(novel.id,secret,host,{Origin:caller}),env);
    assert.equal(browserRead.status,200);
    assert.equal(browserRead.headers.get('Access-Control-Allow-Origin'),caller);
    assert.deepEqual(await browserRead.json(),result);
  }
  const thirdParty = 'https://unrelated.example.invalid';
  for (const [caller,method,header] of [[thirdParty,'GET','authorization'],[sitesOrigin,'POST','authorization'],[sitesOrigin,'GET','x-draftopus-account']]) {
    const refused = await app.fetch(new Request(endpoint,{method:'OPTIONS',headers:{
      Origin:caller,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':header,
    }}),env);
    assert.equal(refused.status,405);
    assert.equal(refused.headers.get('Access-Control-Allow-Methods'),null);
    if(caller===thirdParty) assert.equal(refused.headers.get('Access-Control-Allow-Origin'),null);
  }
  const crossOriginManagement = managementRequest(keyPath(novel.id),a,'POST',{name:'Blocked browser write'},appOrigin);
  crossOriginManagement.headers.set('Origin',sitesOrigin);
  assert.equal((await app.fetch(crossOriginManagement,env)).status,403);
  const noKey = await app.fetch(new Request(endpoint,{headers:{Origin:sitesOrigin}}),env);
  assert.equal(noKey.status,401);
  assert.equal(noKey.headers.get('Access-Control-Allow-Origin'),sitesOrigin);
  assert.match(noKey.headers.get('WWW-Authenticate'),/^Bearer/);
  assert.equal((await app.fetch(readRequest(second.id,secret,appOrigin),env)).status,401);
  const badMethod = new Request(readRequest(novel.id,secret),{method:'POST'});
  assert.equal((await app.fetch(badMethod,env)).status,405);
  assert.ok(!(await read(second.id,secret)).ok);
  assert.equal((await (await manage(demo.id,a)).json()).canCreate,false);
  assert.ok(!(await manage(demo.id,a,'POST',{name:'Demo reader'})).ok);
  const guest = await app.fetch(new Request(origin+readPath(novel.id)),env);
  assert.equal(guest.status,401);
  sql.query("UPDATE accounts SET status='suspended' WHERE id=?").run(a.id);
  assert.equal((await read(novel.id,secret)).status,401);
  sql.query("UPDATE accounts SET status='active' WHERE id=?").run(a.id);
  // Reapplying the additive migration must preserve both an existing key and its parent account.
  sql.exec(readFileSync('drizzle/0017_project_api_keys.sql','utf8'));
  assert.equal((await read(novel.id,secret)).status,200);
  const revoked = await app.fetch(managementRequest(keyPath(novel.id)+'/'+key.id,a,'DELETE'),env);
  assert.equal(revoked.status,200);
  assert.deepEqual((await (await manage(novel.id,a)).json()).keys,[]);
  assert.ok(!(await read(novel.id,secret)).ok);
  assert.equal(sql.query('SELECT count(*) AS n FROM licenses').get().n,2);
  assert.equal(sql.query('SELECT SUM(revision) AS n FROM cloud_libraries').get().n,2);
});

test('a synced Cloud manuscript is readable while the owner has access, with no file downloads', async t => {
  const {sql, DB} = database(t);
  const account = seedAccount(sql,'cloud-owner');
  const access = {accountId:account.id, applicationAccess:true, libraryPersistence:'local', cloudAccess:true};
  const novel = manuscript('Synced book');
  const file = {id:'attachment',name:'private attachment',blob:new Blob(['private bytes'])};
  const {blobs,manifestHash} = await packProject(novel,[file]);
  const paths = new Map(Array.from(blobs.keys(), hash => [hash,randomUUID() + '/' + randomUUID()]));
  const attachmentHash = createHash('sha256').update('private bytes').digest('hex');
  const reads = [];
  let deleted = false;
  const env = {DB,SUPABASE_URL:'https://storage.invalid',DRAFTOPUS_CLOUD_SERVICE_KEY:'sb_secret_fixture',
    DRAFTOPUS_CLOUD_STORAGE_ENABLED:'1',DRAFTOPUS_CLOUD_HISTORY_VERSIONS:'3'};
  const previousFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = previousFetch; });
  globalThis.fetch = async (url,options) => {
    const target = new URL(url);
    assert.equal(target.origin,'https://storage.invalid');
    if (target.pathname === '/rest/v1/rpc/draftopus_cloud_op') {
      const {owner_id,operation,params} = JSON.parse(options.body);
      assert.equal(owner_id,account.id);
      const info = {projectId:novel.id,title:novel.title,updatedAt:new Date().toISOString(),revision:1,deleted};
      switch (operation) {
        case 'status': return Response.json({projects:[info],usedBytes:2048,historyBytes:0});
        case 'history':
          assert.equal(params.projectId,novel.id);
          return Response.json({versions:[{revision:1,updatedAt:info.updatedAt}]});
        case 'revision':
          assert.equal(params.projectId,novel.id);
          assert.equal(params.revision,1);
          return Response.json({revision:1,manifestHash,blobs:Array.from(blobs,([hash,blob]) => ({hash,size:blob.size}))});
        case 'read':
          reads.push(params.hash);
          return Response.json({objectPath:paths.get(params.hash),size:blobs.get(params.hash).size});
        default: throw new Error('Unexpected fixture RPC ' + operation);
      }
    }
    const path = target.pathname.replace('/storage/v1/object/authenticated/draftopus-project-cloud/','');
    const match = Array.from(paths).find(([,value]) => value === path);
    assert.ok(match,'Blob must belong to the fixture revision');
    return new Response(blobs.get(match[0]));
  };
  const issued = await manageProjectApiKeys(managementRequest(keyPath(novel.id),account,'POST',{name:'Cloud reader'}),env,access);
  assert.equal(issued.status,201);
  const {key,secret} = await issued.json();
  const read = () => readProjectWithApiKey(readRequest(novel.id,secret),env,async (id, source, ownerKind) => {
    assert.equal(id,account.id);
    assert.equal(source,'cloud');
    assert.equal(ownerKind,'independent');
    return access;
  });
  const response = await read();
  assert.equal(response.status,200);
  assert.equal((await response.json()).project.title,'Synced book');
  assert.ok(reads.includes(manifestHash));
  assert.ok(!reads.includes(attachmentHash));
  deleted = true;
  assert.ok(!(await read()).ok);
  deleted = false;
  access.cloudAccess = false;
  assert.ok(!(await read()).ok);
  const disabled = await manageProjectApiKeys(managementRequest(keyPath(novel.id),account),env,access);
  const listing = await disabled.json();
  assert.equal(listing.canCreate,false);
  assert.deepEqual(listing.keys,[key]);
  const revoke = await manageProjectApiKeys(managementRequest(keyPath(novel.id)+'/'+key.id,account,'DELETE'),env,access);
  assert.equal(revoke.status,200);
});
