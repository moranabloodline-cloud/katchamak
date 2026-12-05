import assert from 'node:assert/strict';
import test from 'node:test';
import {Database} from 'bun:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {accountApi} from '../scripts/accounts-runtime.mjs';
import {maintainAccountDeletions} from '../scripts/account-deletion.mjs';
import {traceApiRequest} from '../scripts/request-trace.mjs';

const origin='https://admin-fixture.example.test';
const actor={id:'sites-isolated-owner',email:'owner@example.test'};
const edge='https://isolated-admin.supabase.co';
const now=Date.now(), day=86_400_000;
function setup(){
  const sql=new Database(':memory:');
  sql.exec('PRAGMA foreign_keys=ON');
  for(const file of readdirSync('drizzle').filter(file=>file.endsWith('.sql')).sort())
    sql.exec(readFileSync('drizzle/'+file,'utf8'));
  const preparedStatements=new WeakSet();
  const DB={
    prepare(statement){return {bind(...args){
      const prepared={
        first:()=>sql.query(statement).get(...args),all:()=>({results:sql.query(statement).all(...args)}),
        run:()=>({meta:{changes:sql.query(statement).run(...args).changes}}),
      };
      preparedStatements.add(prepared);
      return prepared;
    }};},
    batch(statements){
      assert.ok(statements.every(statement=>preparedStatements.has(statement)),'D1 batch requires native prepared statements');
      return sql.transaction(()=>statements.map(statement=>statement.run()))();
    },
  };
  const env={DB,KATCHAMAK_ADMIN_EMAIL:actor.email,DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID:actor.id,
    PADDLE_ENVIRONMENT:'live',PADDLE_COMMERCE_ORIGIN:origin,PADDLE_API_KEY:'pdl_live_fixture',PADDLE_WEBHOOK_SECRET:'isolated-webhook',
    RESEND_API_KEY:'isolated-mail-key',KATCHAMAK_MAIL_FROM:'Draftopus <sender@example.test>',
    DRAFTOPUS_ACCOUNT_DELETE_KEY:'dad_'+'b'.repeat(64),SUPABASE_URL:edge,DRAFTOPUS_CLOUD_GATEWAY_KEY:'dcw_'+'a'.repeat(64),
    DRAFTOPUS_CLOUD_STORAGE_ENABLED:'1',DRAFTOPUS_CLOUD_HISTORY_VERSIONS:'3'};
  function member(id,email,displayName='',registeredAt=now,lastSeen=now,status='active'){
    sql.query('INSERT INTO accounts(id,email,display_name,created_at,last_seen,status) VALUES(?,?,?,?,?,?)').run(id,email,displayName,registeredAt,lastSeen,status);
    return {id,email};
  }
  member(actor.id,actor.email,'Owner');
  const call=(route,{body,principal=actor,headers={},context}={})=>{
    const request=new Request(origin+route,{
      method:body?'POST':'GET',headers:{Origin:origin,'X-Draftopus-Account':principal?.id??'',
        ...(body?{'Content-Type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{}),
    });
    return traceApiRequest(request,measure=>accountApi(request,env,measure,principal,false,context));
  };
  function grant(email,plan='lifetime',end=null){sql.query('INSERT INTO licenses VALUES(?,?,?,?,?)').run(email,plan,end,now,actor.id);}
  function paddle(account,offer,letter,{test=false,refunded=false,state='complete'}={}){
    const order='order-'+letter,tx='txn_'+letter.repeat(26),sub='sub_'+letter.repeat(26);
    const customer='ctm_'+letter.repeat(26),product='pro_'+letter.repeat(26);
    const amount=offer==='cloud'?500:2000;
    sql.query('INSERT INTO commerce_orders VALUES(?,?,?,?,?,?,?,?,?)').run(order,'live',account.id,offer,product,customer,tx,state,now);
    if(state!=='complete')return {order,tx,sub,customer,product};
    if(offer==='cloud')sql.query('INSERT INTO commerce_subscriptions VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .run('live',sub,order,customer,'pri_'+letter.repeat(26),'active',null,null,now+day*15,null,now);
    const starts=offer==='cloud'?now-day:null,end=offer==='cloud'?now+day*15:null;
    if(test)sql.query('INSERT INTO commerce_live_test_receipts VALUES(?,?,?,?,?,?,?,?)')
      .run(tx,order,offer==='cloud'?sub:null,'dsc_'+letter.repeat(26),'EUR',now,starts,end);
    else sql.query('INSERT INTO commerce_receipts VALUES(?,?,?,?,?,?,?,?,?,?)')
      .run('live',tx,order,offer==='cloud'?sub:null,amount,0,'EUR',now,starts,end);
    if(refunded)sql.query('INSERT INTO commerce_adjustments VALUES(?,?,?,?,?,?,?)')
      .run('live','adj_'+letter.repeat(26),tx,'refund','approved',amount,now);
    return {order,tx,sub,customer,product};
  }
  return {sql,env,member,call,grant,paddle};
}
const rowPath=target=>'/api/admin/member?'+new URLSearchParams({email:target.email,...(target.id?{id:target.id}:{})});

test('complete Administration counts, paging, receipts, audit and test designations',async t=>{
  const {sql,env,member,call,grant,paddle}=setup();
  const customer=member('paid','customer@example.test','Registered customer');
  const refunded=member('refunded','refunded@example.test','Refunded customer');
  const zero=member('zero','development@example.test','Development account');
  const suspended=member('suspended','suspended@example.test','Suspended account',now-15*day,now-10*day,'suspended');
  const marked=member('tagged','tagged@example.test','Tagged account');
  paddle(customer,'lifetime','a');paddle(customer,'cloud','b');
  paddle(refunded,'lifetime','c',{refunded:true});
  paddle(zero,'lifetime','d',{test:true});paddle(zero,'cloud','e',{test:true});
  paddle(marked,'lifetime','f');
  grant(suspended.email,'timed',now+day);
  const markedResponse=await call('/api/admin/test-account',{body:{...marked,marked:true}});
  assert.equal(markedResponse.status,200);
  const pending='invited@example.test';
  env.KATCHAMAK_INVITED_USERS=JSON.stringify([{email:pending,name:'Invited writer'},{email:customer.email,name:'Duplicate invitation'}]);
  grant(pending);
  for(let index=0;index<30;index++)member('other-'+index,'writer-'+index+'@example.test','Writer '+index,now-14*day,now-14*day);
  const storedDetail={providerId:'receipt-fixture',oldInfo:'Retain exact details'};
  for(let index=0;index<29;index++)sql.query('INSERT INTO account_audit VALUES(?,?,?,?,?,?)')
    .run('event-'+index,actor.id,customer.email,'access-link',JSON.stringify(storedDetail),now-index-5000);
  t.mock.method(globalThis,'fetch',()=>{throw new Error('Listing or summarizing members must not request Cloud contents or Paddle data');});
  const overview=await (await call('/api/admin/overview')).json();
  assert.deepEqual(overview.stats,{registeredMembers:36,activeLicenses:6,payingCustomers:1,grantedLicenses:2,
    cloudSubscribers:2,awaitingFirstSignIn:1,activeInLastSevenDays:5,testAccounts:1});
  assert.equal(overview.events.length,5);
  const page=await (await call('/api/admin/members?sort=email')).json();
  assert.equal(page.members.length,25);assert.equal(page.hasMore,true);
  const second=await (await call('/api/admin/members?sort=email&offset=25')).json();
  assert.equal(second.members.length,12);assert.equal(second.hasMore,false);
  assert.equal(new Set([...page.members,...second.members].map(member=>member.email)).size,37);
  for(const [filter,ids] of [['paid',['paid']],['test',['tagged']],['granted',[null,'suspended']],['pending',[null]],['suspended',['suspended']]]){
    const result=await (await call('/api/admin/members?filter='+filter+'&sort=email')).json();
    assert.deepEqual(result.members.map(member=>member.id),ids);
  }
  const found=await (await call('/api/admin/members?search=registered%20customer')).json();
  assert.equal(found.members.length,1);
  assert.equal(found.members[0].actions.delete,false);
  assert.equal(found.members[0].license.source,'purchase');
  assert.equal(found.members[0].license.grant,null);
  assert.equal(found.members[0].cloud.active,true);
  const detail=(await (await call(rowPath(zero))).json()).member;
  assert.equal(detail.test,false,'A live QA receipt and a test-like name do not set the marker');
  assert.equal(detail.license.source,'test-purchase');
  assert.equal(detail.purchase.amountMinor,0);
  assert.equal(detail.cloud.active,true);
  const owner=(await (await call(rowPath(actor))).json()).member;
  assert.equal(owner.cloud.status,'owner');
  assert.ok(Object.values(owner.actions).every(action=>!action));
  const activities=await (await call('/api/admin/audit?page=1&action=access-link&search=customer%40example.test&offset=25')).json();
  assert.equal(activities.events.length,4);
  assert.deepEqual(JSON.parse(activities.events[0].detail),storedDetail);
  assert.ok(activities.actions.includes('account.test_marked'));
  assert.equal((await call('/api/admin/overview',{principal:null})).status,401);
  assert.equal((await call('/api/admin/members',{principal:customer})).status,403);
  assert.equal((await call('/api/admin/test-account',{body:{...zero,marked:true},headers:{Origin:'https://foreign.example.test'}})).status,403);
  assert.equal((await call('/api/admin/test-account',{body:{...marked,marked:false}})).status,200);
  assert.equal((await (await call(rowPath(marked))).json()).member.test,false);
});

test('owner confirmation is scoped and protects paid accounts, cleanup and deleted invitations',async t=>{
  const {sql,env,member,call,grant,paddle}=setup();
  const registered=member('legacy-isolated-test-id','legacy-delete@example.test','Isolated legacy test');
  const untouched=member('untouched-id','untouched@example.test','Unrelated fixture');
  const independent=member(randomUUID(),'independent-delete@example.test');
  const subject=randomUUID();
  sql.query('INSERT INTO draftopus_identity_accounts VALUES(?,?,?,?)').run(edge,subject,independent.id,now);
  const protectedAlias=member('owner-cloud-id','protected-alias@example.test');
  env.DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID=protectedAlias.id;
  const commercial=member('commercial-id','paid@example.test');
  paddle(commercial,'lifetime','a');
  const subscription=paddle(registered,'cloud','b',{test:true});
  const invitation={id:null,email:'invite-to-remove@example.test'};
  env.KATCHAMAK_INVITED_USERS=JSON.stringify([{email:invitation.email,name:'Delete only this fixture'}]);
  grant(invitation.email);grant(registered.email);
  await call('/api/admin/members');
  sql.query('INSERT INTO cloud_libraries(account_id) VALUES(?),(?),(?)').run(registered.id,independent.id,untouched.id);
  sql.query('INSERT INTO account_audit VALUES(?,?,?,?,?,?)').run('preserved-history',actor.id,registered.email,'license','{"plan":"lifetime"}',now);
  const key=id=>'accounts/'+createHash('sha256').update(id).digest('hex')+'/library/fixture';
  const objects=new Set([key(registered.id),key(independent.id),key(untouched.id)]);
  const cloudFolder=randomUUID()+'/'+randomUUID();
  const cloudObjects=new Set([cloudFolder]);
  const frozen=new Set(), deletedIdentities=new Set();
  env.BUCKET={
    list:async({prefix})=>({objects:[...objects].filter(key=>key.startsWith(prefix)).map(key=>({key})),truncated:false}),
    delete:async keys=>keys.forEach(key=>objects.delete(key)),
  };
  let ownerCode='',subscriptionStatus='active',cancelSucceeds=false,mailCount=0;
  t.mock.method(globalThis,'fetch',async(input,options={})=>{
    const url=new URL(input);
    if(url.hostname==='api.resend.com'){
      const sent=JSON.parse(options.body);
      assert.deepEqual(sent.to,[actor.email]);mailCount++;
      ownerCode=sent.text.match(/\b\d{8}\b/)[0];
      return Response.json({id:'isolated-proof-mail'});
    }
    if(url.hostname==='api.paddle.com'){
      if(url.pathname==='/')return Response.json({data:{caller:{permissions:['subscription.read','subscription.write']}}});
      assert.equal(url.pathname.split('/')[2],subscription.sub);
      if(url.pathname.endsWith('/cancel')){
        if(!cancelSucceeds)return new Response(null,{status:503});
        subscriptionStatus='canceled';
      }
      return Response.json({data:{id:subscription.sub,customer_id:subscription.customer,items:[{price:{product_id:subscription.product}}],status:subscriptionStatus}});
    }
    assert.equal(url.origin,edge);
    if(url.pathname.endsWith('/account-deletion'))return new Response(null,{status:204});
    if(url.pathname.endsWith('/draftopus_erase_account')){
      const {owner_id:id,freeze_account:freeze}=JSON.parse(options.body);
      if(id===null)return Response.json([]);
      assert.ok([registered.id,independent.id].includes(id));
      if(id===registered.id)assert.equal(subscriptionStatus,'canceled');
      if(freeze)frozen.add(id);
      else assert.ok(frozen.has(id));
      return Response.json(id===registered.id?[...cloudObjects]:[]);
    }
    if(url.pathname.endsWith('/storage/v1/object/draftopus-project-cloud')){
      assert.deepEqual(JSON.parse(options.body),{prefixes:[cloudFolder]});
      cloudObjects.clear();return Response.json([]);
    }
    assert.equal(url.pathname,'/functions/v1/draftopus-cloud/auth/v1/admin/users/'+subject);
    assert.equal(options.method,'DELETE');deletedIdentities.add(subject);return new Response(null,{status:204});
  });
  const proof=async(target,action='start',extras={},options={})=>call('/api/admin/account-deletion',{
    body:{...target,action,confirmation:'DELETE',...extras},...options,
  });
  for(const blocker of [actor,protectedAlias,commercial]){
    assert.equal((await proof(blocker)).status,409);
  }
  assert.equal((await call('/api/admin/status',{body:{...protectedAlias,status:'suspended'}})).status,400);
  assert.equal((await call('/api/admin/license',{body:{email:protectedAlias.email,plan:'none'}})).status,400);
  assert.equal((await proof(registered,'start',{}, {principal:untouched})).status,403);
  assert.equal((await proof(registered,'start',{confirmation:'yes'})).status,400);
  assert.equal((await proof(registered,'start',{}, {headers:{'X-Draftopus-Account':untouched.id}})).status,403);
  assert.equal(mailCount,0);
  const {challenge}=await (await proof(registered)).json();
  assert.ok(challenge);
  assert.equal((await proof(invitation)).status,429);
  assert.equal((await proof(invitation,'confirm',{challenge,code:ownerCode})).status,403);
  assert.equal((await proof(registered,'confirm',{challenge,code:ownerCode==='11111111'?'22222222':'11111111'})).status,403);
  assert.equal(sql.query('SELECT status FROM accounts WHERE id=?').get(registered.id).status,'active');
  const accepted=await proof(registered,'confirm',{challenge,code:ownerCode});
  assert.equal(accepted.status,202);
  assert.ok(accepted.headers.has('X-Katchamak-Request'));
  assert.equal((await accepted.json()).queued,true);
  assert.equal((await proof(registered,'confirm',{challenge,code:ownerCode})).status,409);
  assert.equal((await call('/api/account',{principal:registered})).status,403);
  assert.equal((await call('/api/admin/status',{body:{...registered,status:'active'}})).status,409);
  await assert.rejects(maintainAccountDeletions(env,registered.id),/needs retry/);
  assert.equal(frozen.size,0);
  cancelSucceeds=true;
  const sweep=async target=>{
    for(let attempt=0;attempt<4;attempt++){
      sql.query('UPDATE account_deletions SET next_attempt=0 WHERE account_id=?').run(target.id);
      await maintainAccountDeletions(env,target.id);
    }
  };
  await sweep(registered);
  assert.ok(frozen.has(registered.id));
  assert.equal(sql.query('SELECT status FROM accounts WHERE id=?').get(registered.id).status,'deleted');
  assert.equal(deletedIdentities.size,0,'A Sites account never deletes an external login identity.');
  assert.equal(sql.query('SELECT COUNT(*) AS total FROM commerce_live_test_receipts WHERE transaction_id=?').get(subscription.tx).total,1);
  assert.ok(sql.query("SELECT id FROM account_audit WHERE id='preserved-history'").get());

  const independentChallenge=(await (await proof(independent)).json()).challenge;
  assert.equal((await proof(independent,'confirm',{challenge:independentChallenge,code:ownerCode})).status,202);
  await sweep(independent);assert.deepEqual([...deletedIdentities],[subject]);
  const inviteChallenge=(await (await proof(invitation)).json()).challenge;
  assert.equal((await proof(invitation,'confirm',{challenge:inviteChallenge,code:ownerCode})).status,202);
  assert.equal(sql.query('SELECT 1 FROM licenses WHERE email=?').get(invitation.email),null);
  env.KATCHAMAK_INVITED_USERS=JSON.stringify([invitation,registered]);
  const imported=await (await call('/api/admin/members')).json();
  assert.ok(!imported.members.some(member=>[registered.email,invitation.email].includes(member.email)));
  assert.equal((await call('/api/account',{principal:{...invitation,id:'new-legacy-id'}})).status,403);
  assert.equal((await call('/api/account',{principal:actor})).status,200);
  assert.equal((await call('/api/account',{principal:untouched})).status,200);
  assert.deepEqual([...objects],[key(untouched.id)]);
  assert.ok(sql.query('SELECT 1 FROM cloud_libraries WHERE account_id=?').get(untouched.id));
  assert.equal(sql.query('SELECT COUNT(*) AS total FROM commerce_receipts').get().total,1);
});
