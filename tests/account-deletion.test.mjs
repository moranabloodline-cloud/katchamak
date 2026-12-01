import assert from 'node:assert/strict';
import test from 'node:test';
import { Database } from 'bun:sqlite';
import { readFileSync,readdirSync } from 'node:fs';
import { createHash,randomUUID } from 'node:crypto';
import { Webhook } from 'standardwebhooks';
import { accountDeletionApi,maintainAccountDeletions } from '../scripts/account-deletion.mjs';
import { independentDraftopusAccount } from '../scripts/draftopus-identities.mjs';
import { sendDraftopusAuthEmail } from '../scripts/draftopus-auth-email.mjs';
import { accountApi } from '../scripts/accounts-runtime.mjs';

test('verified self-deletion of an isolated account survives provider failures and retains receipts', async t => {
  const db=new Database(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  for(const file of readdirSync('drizzle').filter(file=>file.endsWith('.sql')).sort())
    db.exec(readFileSync('drizzle/'+file,'utf8'));
  const DB={prepare(sql){return {bind(...args){return {
    first:()=>db.query(sql).get(...args),all:()=>({results:db.query(sql).all(...args)}),
    run:()=>({meta:{changes:db.query(sql).run(...args).changes}}),
  };}};},batch(statements){return db.transaction(()=>statements.map(s=>s.run()))();}};
  const origin='https://deletion-test.invalid',providerOrigin='https://isolated-deletion.supabase.co';
  const user={id:randomUUID(),email:'deletion-only@example.test'}, other={id:randomUUID(),email:'other@example.test'};
  const identity=user=>independentDraftopusAccount(DB,providerOrigin,user,new Set(),true);
  const account=await identity(user), untouched=await identity(other);
  const payer='ctm_'+'a'.repeat(26), product='pro_'+'a'.repeat(26), sub='sub_'+'a'.repeat(26), price='pri_'+'a'.repeat(26);
  const transaction='txn_'+'a'.repeat(26), now=Date.now();
  db.query("UPDATE accounts SET display_name='Test author',avatar='photo' WHERE id=?").run(account.id);
  db.query("INSERT INTO licenses VALUES(?,'lifetime',NULL,?,'fixture')").run(user.email,now);
  db.query("INSERT INTO cloud_libraries(account_id) VALUES(?)").run(account.id);
  db.query("INSERT INTO cloud_libraries(account_id) VALUES(?)").run(untouched.id);
  db.query("INSERT INTO commerce_orders VALUES('cloud-order','sandbox',?,'cloud',?, ?,?,'complete',?)").run(account.id,product,payer,transaction,now);
  db.query("INSERT INTO commerce_subscriptions VALUES('sandbox',?,'cloud-order',?,?,'active',NULL,NULL,NULL,NULL,?)").run(sub,payer,price,now);
  db.query("INSERT INTO commerce_receipts VALUES('sandbox',?,'cloud-order',?,500,0,'EUR',?,?,?)").run(transaction,sub,now,now,now+60000);

  const bucketKey=id=>'accounts/'+createHash('sha256').update(id).digest('hex')+'/library/fixture';
  const objects=new Set([bucketKey(account.id),bucketKey(untouched.id)]);
  const cloudKey=randomUUID()+'/'+randomUUID();
  const cloud=new Set([cloudKey]);
  const webhookSecret='whsec_'+btoa('isolated deletion local fixture secret');
  const config={origin,providerOrigin,publishableKey:'sb_publishable_isolated'};
  const env={DB,BUCKET:{
    list:({prefix})=>({objects:[...objects].filter(key=>key.startsWith(prefix)).map(key=>({key})),truncated:false}),
    delete:keys=>keys.forEach(key=>objects.delete(key)),
  },DRAFTOPUS_ACCOUNT_DELETION_ENABLED:'1', DRAFTOPUS_ACCOUNT_DELETE_KEY:'dad_'+'a'.repeat(64),
  SUPABASE_URL:providerOrigin,DRAFTOPUS_CLOUD_STORAGE_ENABLED:'1',DRAFTOPUS_CLOUD_GATEWAY_KEY:'dcw_'+'b'.repeat(64),
  DRAFTOPUS_CLOUD_HISTORY_VERSIONS:'3', DRAFTOPUS_AUTH_MAIL_HOOK_SECRET:webhookSecret,
  RESEND_API_KEY:'test-resend', KATCHAMAK_MAIL_FROM:'Draftopus <fixture@example.test>',
  PADDLE_ENVIRONMENT:'sandbox',PADDLE_COMMERCE_ORIGIN:origin,PADDLE_SANDBOX_API_KEY:'pdl_sdbx_fixture',
  PADDLE_ACCOUNT_DELETION_API_KEY:'pdl_sdbx_delete_fixture',
  PADDLE_SANDBOX_WEBHOOK_SECRET:'fixture', KATCHAMAK_ADMIN_EMAIL:'admin@example.test'};
  let cookieCleared=false, cancellationFails=true, subscriptionStatus='active', frozen=false, identityDeleted=false, mail=0, providerVerifications=0;
  const session={config,async signOut(){cookieCleared=true;}};
  const call=(values,headers={},verified=user,principal=account)=>accountDeletionApi(new Request(origin+'/api/account/deletion',{
    method:'POST',headers:{Origin:origin,'X-Draftopus-Account':principal.id,...headers},body:new URLSearchParams(values),
  }),env,session,verified,principal);
  const digestCode='123456';
  t.mock.method(globalThis,'fetch',async (input,options={})=>{
    const url=new URL(input),method=options.method;
    if(url.hostname==='api.resend.com'){
      const sent=JSON.parse(options.body);
      assert.deepEqual(sent.to,[user.email]);
      assert.match(sent.text,/account deletion code/);
      assert.match(sent.text, new RegExp(digestCode));
      mail++;
      return Response.json({id:'isolated-mail'});
    }
    if(url.hostname==='sandbox-api.paddle.com'){
      assert.equal(options.headers.Authorization,'Bearer pdl_sdbx_delete_fixture');
      if(url.pathname==='/')return Response.json({data:{caller:{permissions:['subscription.read','subscription.write']}}});
      assert.equal(url.pathname.split('/')[2],sub);
      if(url.pathname.endsWith('/cancel')){
        assert.deepEqual(JSON.parse(options.body),{effective_from:'immediately'});
        if(cancellationFails)return new Response(null,{status:503});
        subscriptionStatus='canceled';
      }
      return Response.json({data:{id:sub,customer_id:payer,items:[{price:{product_id:product}}],status:subscriptionStatus}});
    }
    assert.equal(url.origin,providerOrigin);
    if(url.pathname==='/auth/v1/otp'){
      assert.equal(JSON.parse(options.body).create_user,false);
      const timestamp=new Date(), id='deletion-verification-fixture';
      const payload=JSON.stringify({user,email_data:{email_action_type:'magiclink',redirect_to:url.searchParams.get('redirect_to'),token:digestCode}});
      const response=await sendDraftopusAuthEmail(new Request(origin+'/auth/email-hook',{method:'POST',body:payload,
        headers:{'Content-Type':'application/json','webhook-id':id,'webhook-timestamp':Math.floor(timestamp/1000),
          'webhook-signature':new Webhook(webhookSecret).sign(id,timestamp,payload)}}),env,config);
      assert.equal(response.status,200);
      return Response.json({});
    }
    if(url.pathname==='/auth/v1/verify'){
      providerVerifications++;
      const verified=JSON.parse(options.body);
      assert.equal(verified.token,digestCode);
      assert.equal(verified.email,user.email);
      return Response.json({access_token:'mock-access',refresh_token:'mock-refresh',expires_in:3600,token_type:'bearer',user});
    }
    if(url.pathname.endsWith('/account-deletion')&&method==='HEAD')return new Response(null,{status:204});
    if(url.pathname.endsWith('/draftopus_erase_account')){
      const body=JSON.parse(options.body);
      if(body.owner_id===null)return Response.json([]);
      assert.equal(body.owner_id,account.id);
      assert.equal(subscriptionStatus,'canceled');
      if(body.freeze_account) frozen=true;
      else assert.ok(frozen);
      return Response.json([...cloud]);
    }
    if(url.pathname.endsWith('/storage/v1/object/draftopus-project-cloud')&&method==='DELETE'){
      assert.ok(frozen);assert.deepEqual(JSON.parse(options.body),{prefixes:[cloudKey]});
      cloud.clear();return Response.json([]);
    }
    assert.equal(url.pathname,'/functions/v1/draftopus-cloud/auth/v1/admin/users/'+user.id);
    assert.equal(method,'DELETE');
    assert.equal(cloud.size,0);
    assert.ok(!objects.has(bucketKey(account.id)));
    identityDeleted=true;
    return new Response(null,{status:204});
  });

  assert.equal((await call({action:'start',confirmation:'DELETE'},{'X-Draftopus-Account':untouched.id})).status,403);
  assert.equal((await call({action:'start',confirmation:'DELETE'},{Origin:'https://untrusted.invalid'})).status,403);
  assert.equal((await call({action:'start',confirmation:'DELETE'},{},other)).status,403);
  assert.equal((await call({action:'start',confirmation:'DELETE'},{},user,{...account,email:env.KATCHAMAK_ADMIN_EMAIL})).status,403);
  const begin=await call({action:'start',confirmation:'DELETE'});
  assert.equal(begin.status,200);
  const {challenge}=await begin.json();
  assert.equal(mail,1);
  assert.equal((await call({action:'confirm',confirmation:'DELETE',challenge,code:'234567'})).status,403);
  assert.equal(providerVerifications,0,'A code from another flow must never reach verification.');
  const accepted=await call({action:'confirm',confirmation:'DELETE',challenge,code:digestCode});
  assert.equal(accepted.status,202);
  assert.ok(cookieCleared);
  assert.equal((await accountApi(new Request(origin+'/api/account'),env,undefined,account)).status,403);
  assert.equal((await call({action:'confirm',confirmation:'DELETE',challenge,code:digestCode})).status,202);
  assert.equal(providerVerifications,1);
  await assert.rejects(maintainAccountDeletions(env),/needs retry/);
  assert.equal(frozen,false);
  assert.equal(identityDeleted,false);
  const due=()=>db.exec('UPDATE account_deletions SET next_attempt=0');
  cancellationFails=false;
  due();await maintainAccountDeletions(env);
  assert.ok(frozen);
  assert.ok(!identityDeleted,'Wait for bounded in-flight uploads before sweeping storage.');
  due();await maintainAccountDeletions(env);
  due();await maintainAccountDeletions(env);
  assert.ok(identityDeleted);
  assert.equal(db.query('SELECT status FROM accounts WHERE id=?').get(account.id).status,'deleted');
  assert.equal(db.query('SELECT count(*) AS n FROM draftopus_identity_accounts WHERE subject=?').get(user.id).n,0);
  assert.equal(db.query('SELECT count(*) AS n FROM licenses WHERE email=?').get(user.email).n,0);
  assert.equal(db.query('SELECT count(*) AS n FROM commerce_receipts WHERE transaction_id=?').get(transaction).n,1);
  assert.equal(db.query('SELECT count(*) AS n FROM cloud_libraries WHERE account_id=?').get(untouched.id).n,1);
  assert.ok(objects.has(bucketKey(untouched.id)));
  assert.equal(await identity(user),null,'An old auth session must never provision a deleted account again.');
  await maintainAccountDeletions(env);
});
