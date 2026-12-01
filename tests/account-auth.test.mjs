import assert from 'node:assert/strict';
import { Database } from 'bun:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { accountApi } from '../scripts/accounts-runtime.mjs';
import { traceApiRequest } from '../scripts/request-trace.mjs';
globalThis.traceApiRequest=traceApiRequest;
const sql = new Database(':memory:');
for (const file of readdirSync('drizzle').filter(name => name.endsWith('.sql')).sort())
  for (const statement of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint')) if(statement.trim())sql.exec(statement);
const DB={ prepare(query){let values=[];const obj={bind(...v){values=v;return obj;},async run(){return sql.query(query).run(...values);},async first(){return sql.query(query).get(...values);},async all(){return {results:sql.query(query).all(...values)};}};return obj;},async batch(statements){return Promise.all(statements.map(s=>s.run()));}};
const env={DB,KATCHAMAK_ADMIN_EMAIL:'owner@test.local'};
async function call(email,path='/api/account',method='GET',body){const headers={};if(email){headers['oai-authenticated-user-id']=email;headers['oai-authenticated-user-email']=email;}if(body){headers.Origin='https://test.local';headers['Content-Type']='application/json';}return accountApi(new Request('https://test.local'+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);}
assert.equal((await call(null)).status,401);
assert.equal((await (await call('owner@test.local')).json()).role,'admin');
assert.equal((await (await call('member@test.local')).json()).role,'member');
assert.equal((await call('member@test.local','/api/admin/users')).status,403);
assert.equal((await call('member@test.local','/api/admin/licenses')).status,403);
env.KATCHAMAK_INVITED_USERS=JSON.stringify([{email:'invited@test.local',name:'Invited friend'}]);
let invitedList=await (await call('owner@test.local','/api/admin/users?search=invited%40test.local')).json();
assert.equal(invitedList.users.length,1);assert.equal(invitedList.users[0].source,'sites');assert.equal(invitedList.users[0].id,null);assert.equal(invitedList.users[0].plan,null,'Invitation import does not invent a license');
assert.equal((await call('owner@test.local','/api/admin/status','POST',{email:'invited@test.local',status:'suspended'})).status,200);
invitedList=await (await call('owner@test.local','/api/admin/users?search=invited%40test.local')).json();assert.equal(invitedList.users[0].status,'suspended','Reimport cannot undo a suspension');
assert.equal((await call('invited@test.local')).status,403,'Pre-login suspension must block first sign-in');
assert.equal((await call('owner@test.local','/api/admin/status','POST',{email:'invited@test.local',status:'active'})).status,200);
assert.equal((await call('invited@test.local')).status,200);
assert.equal((await call('member@test.local','/api/account','PATCH',{role:'admin'})).status,400);
assert.equal((await call('member@test.local','/api/account','PATCH',{displayName:'Writer',preferences:{tips:true}})).status,200);
assert.equal((await (await call('member@test.local')).json()).displayName,'Writer');
assert.equal((await call('member@test.local','/api/account','PATCH',{preferences:{tips:true,lightTheme:true,largeInterface:true}})).status,200);
assert.equal((await (await call('member@test.local')).json()).preferences.lightTheme,true);
assert.equal((await call('member@test.local','/api/account','PATCH',{preferences:{role:'admin'}})).status,400);
assert.equal((await call('member@test.local','/api/admin/license','POST',{email:'member@test.local',plan:'lifetime'})).status,403);
assert.equal((await call('owner@test.local','/api/admin/license','POST',{email:'future@test.local',plan:'lifetime'})).status,200);
const pendingUsers=await (await call('owner@test.local','/api/admin/users?search=future%40test.local')).json();
assert.equal(pendingUsers.users.length,1);assert.equal(pendingUsers.users[0].id,null);assert.equal(pendingUsers.users[0].status,'pending');assert.equal(pendingUsers.users[0].plan,'lifetime');
const confirmed=await (await call('owner@test.local','/api/admin/license','POST',{email:'  FUTURE@test.local ',plan:'lifetime'})).json();
assert.equal(confirmed.license.email,'future@test.local');assert.equal(confirmed.registered,false);
const ledger=await (await call('owner@test.local','/api/admin/licenses')).json();assert.ok(ledger.licenses.some(l=>l.email==='future@test.local'&&l.plan==='lifetime'));
assert.equal((await (await call('future@test.local')).json()).license.active,true);
const signedInUsers=await (await call('owner@test.local','/api/admin/users?search=future%40test.local')).json();
assert.equal(signedInUsers.users.length,1);assert.equal(signedInUsers.users[0].id,'future@test.local','Signing in replaces the pending row without duplication');
const expiresAt=Date.now()+86400000;
assert.equal((await call('owner@test.local','/api/admin/license','POST',{email:'member@test.local',plan:'timed',expiresAt})).status,200);
assert.equal((await (await call('member@test.local')).json()).license.expires_at,expiresAt);
assert.equal((await call('owner@test.local','/api/admin/license','POST',{email:'member@test.local',plan:'timed',expiresAt:1})).status,400);
assert.equal((await call('owner@test.local','/api/admin/license','POST',{email:'member@test.local',plan:'none'})).status,200);
assert.equal((await (await call('member@test.local')).json()).license.active,false);
const revoked=await (await call('owner@test.local','/api/admin/licenses?search=member%40test.local')).json();assert.equal(revoked.licenses.length,1);assert.equal(revoked.licenses[0].plan,'none');
assert.equal((await call('owner@test.local','/api/admin/status','POST',{id:'member@test.local',status:'suspended'})).status,200);
assert.equal((await call('member@test.local')).status,403);
assert.equal((await call('owner@test.local','/api/admin/status','POST',{id:'owner@test.local',status:'suspended'})).status,400);
assert.equal((await call('owner@test.local','/api/admin/status','POST',{id:'member@test.local',status:'active'})).status,200);
const sendBody={email:'future@test.local',requestId:'00000000-0000-4000-8000-000000000001'};
assert.equal((await call('member@test.local','/api/admin/send-access-link','POST',sendBody)).status,403);
assert.equal((await call('owner@test.local','/api/admin/send-access-link','POST',sendBody)).status,503,'Missing mail setup cannot report success');
env.RESEND_API_KEY='test-only';env.KATCHAMAK_MAIL_FROM='Katchamak <sender@test.local>';
const originalFetch=globalThis.fetch;const outgoing=[];
try{
  globalThis.fetch=async(url,init)=>{outgoing.push({url,headers:init.headers,body:JSON.parse(init.body)});return Response.json({id:'test-email-id'});};
  let sent=await (await call('owner@test.local','/api/admin/send-access-link','POST',sendBody)).json();assert.equal(sent.ok,true);assert.equal(sent.link,'https://test.local/#library');assert.deepEqual(outgoing[0].body.to,['future@test.local']);assert.equal(outgoing[0].url,'https://api.resend.com/emails');assert.ok(outgoing[0].headers['Idempotency-Key'].endsWith(sendBody.requestId));assert.ok(!outgoing[0].body.text.includes('#workspace'));
  assert.equal((await call('owner@test.local','/api/admin/send-access-link','POST',{...sendBody,email:'unknown@test.local'})).status,400);
  await call('owner@test.local','/api/admin/status','POST',{email:'future@test.local',status:'suspended'});
  assert.equal((await call('owner@test.local','/api/admin/send-access-link','POST',sendBody)).status,400);
  await call('owner@test.local','/api/admin/status','POST',{email:'future@test.local',status:'active'});
  globalThis.fetch=async()=>Response.json({message:'Provider refused'},{status:403});assert.equal((await call('owner@test.local','/api/admin/send-access-link','POST',sendBody)).status,502);
}finally{globalThis.fetch=originalFetch;}
const forged=new Request('https://test.local/api/admin/license',{method:'POST',headers:{'oai-authenticated-user-id':'owner@test.local','oai-authenticated-user-email':'owner@test.local','Content-Type':'application/json',Origin:'https://evil.local'},body:'{}'});
assert.equal((await accountApi(forged,env)).status,403);
assert.ok((await (await call('owner@test.local','/api/admin/audit')).json()).events.length>=4);
globalThis.accountApi=accountApi;
globalThis.publishedRelease=async()=>null;globalThis.releaseAsset=async()=>null;globalThis.SOURCE_VERSION={};globalThis.APP_BUILD='a'.repeat(64);globalThis.DEPLOY_CONFIG={runtimeHash:'test'};globalThis.ASSETS={'/index.html':btoa('shell')};
const {default:app}=await import('../scripts/sites-runtime.mjs');
assert.equal((await app.fetch(new Request('https://test.local/'))).status,302);
assert.equal((await app.fetch(new Request('https://test.local/api/account'),env)).status,401);
const membershipPath='/api/account?include=membership';
const membership=async email=>(await (await call(email,membershipPath)).json()).membership;
const accountsBefore=sql.query('SELECT id,email,status,created_at FROM accounts ORDER BY id').all();
const licensesBefore=sql.query('SELECT * FROM licenses ORDER BY email').all();
// Simulate the production upgrade from a database without the purchase table.
sql.exec('DROP TABLE membership_purchases');
assert.deepEqual(await membership('owner@test.local'),{edition:'administrator',status:'active',plan:'lifetime',expiresAt:null});
sql.exec(readFileSync('drizzle/0006_membership_purchases.sql','utf8'));
assert.deepEqual(sql.query('SELECT id,email,status,created_at FROM accounts ORDER BY id').all(),accountsBefore);
assert.deepEqual(sql.query('SELECT * FROM licenses ORDER BY email').all(),licensesBefore);
assert.equal(sql.query('SELECT COUNT(*) AS count FROM membership_purchases').get().count,0,'Migration creates no purchases');
assert.equal((await membership('member@test.local')).status,'revoked');
assert.equal((await membership('invited@test.local')).status,'none');
await call('owner@test.local','/api/admin/license','POST',{email:'future@test.local',plan:'lifetime'});
assert.deepEqual(await membership('future@test.local'),{edition:'manual',status:'active',plan:'lifetime',expiresAt:null});
await call('owner@test.local','/api/admin/license','POST',{email:'presigned@test.local',plan:'lifetime'});
assert.equal(sql.query("SELECT id FROM accounts WHERE email='presigned@test.local'").get(),null,'An invitation creates no account');
assert.deepEqual(await membership('presigned@test.local'),{edition:'manual',status:'active',plan:'lifetime',expiresAt:null});
assert.equal((await call('future@test.local','/api/account','PATCH',{edition:'founder',founderNumber:1})).status,400);
await call('owner@test.local','/api/admin/license','POST',{email:'member@test.local',plan:'timed',expiresAt});
assert.equal((await membership('member@test.local')).status,'active');
sql.query("UPDATE licenses SET expires_at=1 WHERE email='member@test.local'").run();
assert.equal((await membership('member@test.local')).status,'expired');
const insert = sql.query("INSERT INTO membership_purchases (account_id,payment_ref,edition,founder_number,status,purchased_at,amount_minor,currency,license_id) VALUES (?,?,?,?,'paid',1,1375,'EUR',?)");
assert.throws(()=>insert.run('future@test.local','fixture-f','founder',501,'fixture-license-f'));
insert.run('future@test.local','fixture-f','founder',42,'fixture-license-f');
assert.throws(()=>insert.run('presigned@test.local','fixture-s','founder',42,'fixture-license-s'));
assert.throws(()=>insert.run('presigned@test.local','fixture-s','standard',43,'fixture-license-s'));
insert.run('presigned@test.local','fixture-s','standard',null,'fixture-license-s');
assert.deepEqual(await membership('future@test.local'),{edition:'founder',status:'active',plan:'lifetime',expiresAt:null,founderNumber:42,purchase:{date:1,amountMinor:1375,currency:'EUR',licenseId:'fixture-license-f'}});
assert.equal((await membership('presigned@test.local')).edition,'standard');
sql.query("UPDATE membership_purchases SET status='refunded' WHERE account_id='future@test.local'").run();
assert.equal((await membership('future@test.local')).status,'refunded');
assert.throws(()=>insert.run('member@test.local','fixture-other','founder',42,'fixture-license-other'),'A refund does not reassign a Founder number');
assert.equal((await (await call('owner@test.local')).json()).license.active,true);
console.log('Account API: owner/member authorization, profile whitelist, preassigned lifetime, timed/revoked licenses, suspension, owner protection, CSRF and audit passed.');

// The real Draftopus Worker and Supabase SDK exercise the existing recovery
// routes. All provider state and credentials below belong to a local fixture.
const origin='https://auth-fixture.example.chatgpt.site';
const provider='https://auth-fixture.supabase.co';
const writer={id:randomUUID(),email:'password-fixture@example.test',email_confirmed_at:new Date().toISOString(),
  identities:[{provider:'email'}]};
const authEnv={...env,DRAFTOPUS_AUTH_ENABLED:'1',DRAFTOPUS_AUTH_TEST_ORIGIN:origin,
  DRAFTOPUS_LEGACY_EMAILS:'["legacy@example.test"]',SUPABASE_URL:provider,SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture'};
const beforePassword='local-before-password', afterPassword='local-after-password';
let currentPassword=beforePassword, recoveryIssued=false, recoveryVerified=false;
const accessToken=Buffer.from('{"alg":"HS256"}').toString('base64url')+'.'+
  Buffer.from(JSON.stringify({sub:writer.id,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.fixture';
const session=()=>({access_token:accessToken,refresh_token:'fixture-refresh-token',expires_in:3600,token_type:'bearer',user:writer});
const cookieJar=new Map();
async function visit(path, values) {
  const headers=new Headers({Cookie:[...cookieJar].map(([name,value])=>name+'='+value).join('; ')});
  if(values)headers.set('Origin',origin);
  const response=await app.fetch(new Request(origin+path,{headers,method:values?'POST':'GET',body:values?new URLSearchParams(values):undefined}),authEnv);
  for(const cookie of response.headers.getSetCookie()){
    const [pair,...attributes]=cookie.split(';'), equals=pair.indexOf('=');
    const name=pair.slice(0,equals);
    if(attributes.some(attribute=>attribute.trim().toLowerCase()==='max-age=0'))cookieJar.delete(name);
    else cookieJar.set(name,pair.slice(equals+1));
  }
  return response;
}
try {
  globalThis.fetch=async(input,init)=>{
    const url=new URL(input);
    assert.equal(url.origin,provider);
    const body=init.body?JSON.parse(init.body):{};
    switch(url.pathname){
      case '/auth/v1/token':
        assert.equal(body.email,writer.email);
        return body.password===currentPassword?Response.json(session()):Response.json({code:'invalid_credentials',msg:'Invalid'}, {status:400});
      case '/auth/v1/recover':
        assert.equal(body.email,writer.email);
        assert.equal(url.searchParams.get('redirect_to'),origin+'/auth/callback');
        recoveryIssued=true;
        return Response.json({});
      case '/auth/v1/verify':
        assert.equal(body.email,writer.email);
        assert.equal(body.type,'recovery');
        if(!recoveryIssued||body.token!=='123456')return Response.json({code:'otp_expired',msg:'Invalid'}, {status:403});
        recoveryVerified=true;
        recoveryIssued=false;
        return Response.json(session());
      case '/auth/v1/user':
        assert.equal(new Headers(init.headers).get('Authorization'),'Bearer '+accessToken);
        if(init.method==='PUT'){
          assert.ok(recoveryVerified);
          currentPassword=body.password;
        }
        return Response.json(writer);
      case '/auth/v1/logout':
        return new Response(null,{status:204});
      default:
        assert.fail('Unexpected auth endpoint: '+url.pathname);
    }
  };
  assert.equal((await visit('/auth/sign-in',{email:writer.email,password:beforePassword})).status,303);
  assert.equal((await (await visit('/api/account')).json()).canChangePassword,true);
  writer.identities=[{provider:'google'}];
  assert.equal((await (await visit('/api/account')).json()).canChangePassword,undefined);
  writer.identities=[{provider:'google'},{provider:'email'}];
  assert.equal((await (await visit('/api/account')).json()).canChangePassword,true);
  assert.equal((await (await call('member@test.local')).json()).canChangePassword,undefined);
  const recovery=await visit('/auth/forgot-password',{email:writer.email});
  assert.equal(recovery.headers.get('Location'),'/auth/reset-password');
  assert.equal((await visit('/auth/reset-password',{email:writer.email,password:afterPassword,code:'654321'})).status,400);
  assert.equal(currentPassword,beforePassword);
  assert.equal((await visit('/auth/reset-password',{email:writer.email,password:afterPassword,code:'123456'})).status,200);
  assert.equal((await visit('/api/account')).status,401);
  assert.equal((await visit('/auth/sign-in',{email:writer.email,password:beforePassword})).status,401);
  assert.equal((await visit('/auth/sign-in',{email:writer.email,password:afterPassword})).status,303);
  assert.equal((await (await visit('/api/account')).json()).canChangePassword,true);
} finally {
  globalThis.fetch=originalFetch;
}
console.log('Independent Draftopus password recovery and provider-specific settings passed against a local auth fixture.');
