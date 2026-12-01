import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {Database} from 'bun:sqlite';
import {accountApi} from '../scripts/accounts-runtime.mjs';
import {paddleCommerceWebhook,readCloudEntitlement,commerceAvailable,commerceBilling} from '../scripts/paddle-commerce.mjs';

const db=new Database(':memory:');
const migrate=()=>{for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));};
migrate();db.exec(readFileSync('drizzle/0013_paddle_commerce.sql','utf8'));
const DB={batch(statements){return db.transaction(()=>statements.map(s=>s.run()))();},prepare(query){return {bind(...values){return {
  async first(){return db.query(query).get(...values);},async all(){return {results:db.query(query).all(...values)};},
  run(){return {meta:{changes:db.query(query).run(...values).changes}};}
};}};}};
const origin='https://isolated.example', now=Date.now(), iso=n=>new Date(n).toISOString();
let n=0;const id=p=>p+'_'+String(++n).padStart(26,'0');
const env={DB,KATCHAMAK_ADMIN_EMAIL:'admin@test.local',DRAFTOPUS_LEGACY_EMAILS:'["old@test.local"]',
  PADDLE_ENVIRONMENT:'sandbox',PADDLE_COMMERCE_ORIGIN:origin,PADDLE_BILLING_ENABLED:'1',PADDLE_SANDBOX_API_KEY:'pdl_sdbx_fixture',
  PADDLE_SANDBOX_CLIENT_TOKEN:'test_fixture',PADDLE_SANDBOX_WEBHOOK_SECRET:'synthetic-local-secret',
  PADDLE_LIFETIME_PRODUCT_ID:id('pro'),PADDLE_CLOUD_PRODUCT_ID:id('pro'),DRAFTOPUS_CLOUD_SALES_ENABLED:'1',
  DRAFTOPUS_CLOUD_CAPACITY_BYTES:'100000000000',DRAFTOPUS_CLOUD_EGRESS_BYTES:'250000000000',
  DRAFTOPUS_CLOUD_STORAGE_ENABLED:'1',DRAFTOPUS_CLOUD_HISTORY_VERSIONS:'3',DRAFTOPUS_CLOUD_SERVICE_KEY:'fixture',SUPABASE_URL:'https://database.example'};
const requests=[], customers=[], transactions=new Map(),subscriptions=new Map(),adjustments=new Map();
let storageBytes=0;
const nativeFetch=globalThis.fetch;
globalThis.fetch=async (input,init={})=>{
  const u=new URL(input),p=u.pathname,b=init.body&&JSON.parse(init.body);
  if(u.origin===env.SUPABASE_URL && p==='/rest/v1/rpc/draftopus_cloud_capacity' && init.method==='POST'){
    return Response.json({storageBytes,versionBytes:0,currentBytes:0,projectDownloads30d:0,previousDayStorageBytes:null});
  }
  assert.ok(['https://sandbox-api.paddle.com','https://api.paddle.com'].includes(u.origin));
  assert.equal(init.redirect,'manual','Workers must receive the 3xx response without forwarding credentials.');
  requests.push([init.method,p]);
  const result=data=>Response.json({data});
  if(p==='/' && init.method==='GET')return result({api:{environment:'sandbox'},caller:{permissions:[
    'transaction.read','transaction.write','customer.read','customer.write','subscription.read','adjustment.read','customer_portal_session.write']}});
  if(p==='/customers'&&init.method==='GET')return result(customers.filter(c=>c.email===u.searchParams.get('email')));
  if(p==='/customers'){const c={...b,id:id('ctm')};customers.push(c);return result(c);}
  if(p.endsWith('/portal-sessions')){
    assert.equal(subscriptions.get(b.subscription_ids[0]).customer_id,p.split('/')[2]);
    return result({urls:{general:{overview:'https://sandbox-customer-portal.paddle.com/fixture'}}});}
  if(p==='/transactions'&&init.method==='POST'){
    const price={...b.items[0].price,type:'custom',id:id('pri')};const t={...b,id:id('txn'),origin:'api',status:'draft',items:[{price,quantity:1}],payments:[]};
    if(b.discount){
      t.discount_id=id('dsc');
      t.details={totals:{currency_code:'EUR',subtotal:price.unit_price.amount,discount:price.unit_price.amount,
        tax:'0',total:'0',grand_total:'0',credit:'0',balance:'0'}};
    }
    transactions.set(t.id,t);return result(t);}
  if(p.startsWith('/transactions/')){
    const t=transactions.get(p.split('/')[2]);assert.ok(t);
    if(init.method==='PATCH')Object.assign(t,b);
    if(p.endsWith('/invoice'))return result({url:'https://invoice.test/file'});
    return result(t);}
  if(p.startsWith('/subscriptions/'))return result(subscriptions.get(p.split('/').at(-1)));
  if(p==='/adjustments')return result([adjustments.get(u.searchParams.get('id'))]);
  throw new Error('Unexpected provider endpoint: '+p);
};
const call=async(user,offer,action,principal={id:user,email:user+'@test.local',independent:true},acceptedCloudPolicy='cloud-2026-11-v1')=>{
  const path='/api/account/billing?offer='+offer,req=new Request(origin+path,{method:action?'POST':'GET',
    headers:{Origin:origin,'Content-Type':'application/json'},body:action&&JSON.stringify({action,edition:offer,acceptedCloudPolicy})});
  return (await accountApi(req,env,undefined,principal)).json();
};
const profile=async(user,suffix='')=>(await accountApi(new Request(origin+'/api/account'+suffix),env,undefined,
  {id:user,email:user+'@test.local',independent:true})).json();
const event=async(type,data,ev=id('evt'),tamper=false,environment=env)=>{
  const txt=JSON.stringify({event_type:type,event_id:ev,data}),ts=Math.floor(Date.now()/1000);
  const key=environment.PADDLE_ENVIRONMENT==='live'?environment.PADDLE_WEBHOOK_SECRET:environment.PADDLE_SANDBOX_WEBHOOK_SECRET;
  const sig=createHmac('sha256',key).update(ts+':'+txt).digest('hex');
  return paddleCommerceWebhook(new Request(origin+'/api/paddle/webhook',{method:'POST',
    headers:{'Paddle-Signature':'ts='+ts+';h1='+sig},body:txt+(tamper?' ':'')}),environment);
};
const settle=(tid,recurring=false)=>{
  const t=transactions.get(tid),amount=Number(t.items[0].price.unit_price.amount),tax=amount*0.19;
  Object.assign(t,{status:'completed',payments:[{status:'captured',captured_at:iso(now)}],
    details:{totals:{currency_code:'EUR',subtotal:String(amount),tax:String(tax),discount:'0',credit:'0',balance:'0',total:String(amount+tax),grand_total:String(amount+tax)}}});
  if(recurring){
    t.subscription_id=id('sub');t.billing_period={starts_at:iso(now-1000),ends_at:iso(now+86400000)};
    const s={id:t.subscription_id,customer_id:t.customer_id,items:t.items,status:'active',updated_at:iso(now),current_billing_period:t.billing_period,next_billed_at:t.billing_period.ends_at,custom_data:t.custom_data};
    subscriptions.set(s.id,s);
  }
  return t;
};
try {
  const adminCheck=new Request(origin+'/api/admin/billing-readiness');
  assert.equal((await accountApi(adminCheck,env,undefined,null)).status,401);
  assert.equal((await accountApi(adminCheck,env,undefined,{id:'writer',email:'writer@test.local'})).status,403);
  const readiness=await accountApi(adminCheck,{...env,PADDLE_BILLING_ENABLED:'0'},undefined,{id:'admin',email:'admin@test.local'});
  assert.deepEqual(await readiness.json(),{authenticated:true,requiredPermissions:true});
  const ownerEnv={...env,DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID:'admin'};
  const ownerBilling=action=>accountApi(new Request(origin+'/api/account/billing?offer=cloud',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({action,edition:'cloud',acceptedCloudPolicy:'cloud-2026-11-v1'}),
  }),ownerEnv,undefined,{id:'admin',email:'admin@test.local'});
  const callsBeforeOwner=requests.length;
  assert.deepEqual(await (await ownerBilling('start')).json(),{state:'subscribed',edition:'cloud'});
  assert.equal((await ownerBilling('portal')).status,404);
  assert.equal(requests.length,callsBeforeOwner);
  assert.equal(db.query('SELECT COUNT(*) n FROM commerce_orders').get().n,0);

  const unpaid=await profile('writer');
  assert.equal(unpaid.applicationAccess,false);assert.equal(unpaid.libraryPersistence,'local');
  assert.equal((await call('writer','cloud','start')).state,'requires-license');
  assert.equal(commerceAvailable({...env,PADDLE_COMMERCE_ORIGIN:'https://app.draftopus.com'},'lifetime',new Request('https://app.draftopus.com')),false);
  assert.equal(commerceAvailable({...env,DRAFTOPUS_CLOUD_SALES_ENABLED:'0'},'cloud',new Request(origin)),false);
  assert.equal(commerceAvailable({...env,DRAFTOPUS_CLOUD_SALES_ENABLED:'0'},'lifetime',new Request(origin)),false);
  const lifetime=await call('writer','lifetime','start'),repeat=await call('writer','lifetime','start');
  assert.equal(lifetime.transactionId,repeat.transactionId);assert.equal(lifetime.environment,'sandbox');
  const once=settle(lifetime.transactionId);
  const ev=id('evt');
  assert.equal((await event('transaction.completed',once,ev,true)).status,401);
  assert.equal((await profile('writer')).license.active,false);
  assert.equal((await event('transaction.completed',once,ev)).status,200);
  assert.equal((await event('transaction.completed',once,ev)).status,200);
  assert.equal((await profile('writer')).license.active,true);assert.equal((await profile('other')).license.active,false);
  assert.equal((await call('writer','lifetime','start')).state,'complete');
  assert.equal(db.query('SELECT COUNT(*) n FROM commerce_receipts').get().n,1);
  storageBytes=85000000000;
  assert.equal((await call('writer','cloud')).state,'unavailable');
  assert.equal((await call('other','lifetime','start')).state,'unavailable');
  assert.equal(transactions.size,1);
  storageBytes=0;
  assert.match((await call('writer','cloud','start',undefined,null)).error,/accept/);
  assert.equal(db.query('SELECT COUNT(*) n FROM commerce_cloud_acceptance').get().n,0);
  const buyCloud=await call('writer','cloud','start');
  const first=settle(buyCloud.transactionId,true), sub=subscriptions.get(first.subscription_id);
  assert.equal((await event('subscription.created',sub)).status,200);
  assert.equal((await event('transaction.completed',first)).status,200);
  const envLiveMirror={...env,PADDLE_ENVIRONMENT:'live'};
  assert.equal((await readCloudEntitlement(DB,'writer',envLiveMirror)).active,false);
  assert.equal((await profile('writer','?include=membership')).cloud.active,true);
  const policy=await readCloudEntitlement(DB,'writer',env,now);
  assert.equal(policy.prospectivePolicy,'cloud-2026-11-v1');
  assert.equal(policy.recoveryUntil,policy.paidThrough+30*86400000);
  assert.ok(policy.policyAcceptedAt);
  assert.equal((await call('writer','cloud','start')).state,'subscribed');
  assert.ok((await call('writer','cloud','portal')).url);
  assert.ok((await call('other','cloud','portal')).error);
  sub.scheduled_change={action:'cancel',effective_at:iso(now+86400000)};sub.updated_at=iso(now+1000);
  await event('subscription.updated',sub);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now+2000)).active,true);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now+86400001)).active,false);
  sub.scheduled_change=null;
  sub.updated_at=iso(now+1000).replace('Z','001Z');
  await event('subscription.updated',sub);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now)).scheduledCancelAt,null);
  sub.scheduled_change={action:'cancel',effective_at:iso(now+86400000)};
  sub.updated_at=iso(now+1000);
  await event('subscription.updated',sub);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now)).scheduledCancelAt,null);
  sub.scheduled_change=null;sub.status='past_due';sub.updated_at=iso(now+2000);
  await event('subscription.past_due',sub);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now+86400001)).active,false);
  const renewal={...first,id:id('txn'),origin:'subscription_recurring',billing_period:{starts_at:iso(now+86400000),ends_at:iso(now+2*86400000)}};
  transactions.set(renewal.id,renewal);sub.status='active';sub.updated_at=iso(now+3000);
  await event('transaction.completed',renewal);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now+86400001)).active,true);
  const adjustment={id:id('adj'),action:'refund',transaction_id:renewal.id,status:'pending_approval',currency_code:'EUR',updated_at:iso(now+3100),totals:{total:'595'}};
  adjustments.set(adjustment.id,adjustment);await event('adjustment.created',adjustment);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now+86400001)).active,true);
  adjustment.status='approved';adjustment.updated_at=iso(now+3200);await event('adjustment.updated',adjustment);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now+86400001)).active,false);
  assert.equal((await profile('writer')).license.active,true);
  const charge={...adjustment,id:id('adj'),transaction_id:first.id,action:'chargeback'};
  adjustments.set(charge.id,charge);await event('adjustment.created',charge);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now)).active,false);
  const reverse={...charge,id:id('adj'),action:'chargeback_reverse'};
  adjustments.set(reverse.id,reverse);await event('adjustment.created',reverse);
  assert.equal((await readCloudEntitlement(DB,'writer',env,now)).active,true);
  sub.status='canceled';sub.canceled_at=iso(now+4000);sub.updated_at=iso(now+4000);
  await event('subscription.canceled',sub);
  const status=await readCloudEntitlement(DB,'writer',env,now+5000);assert.equal(status.active,false);assert.equal(status.recoveryAccess,true);
  // An earlier provider snapshot may race a later response when deliveries overlap.
  sub.status='active';sub.updated_at=iso(now+1000);await event('subscription.updated',sub);
  assert.equal((await readCloudEntitlement(DB,'writer',env)).status,'canceled');
  assert.equal((await call('writer','cloud','start')).state,'pending');
  assert.equal((await call('writer','cloud','cancel')).state,'canceled');
  assert.equal((await profile('writer')).license.active,true);
  await profile('manual');
  db.query("INSERT INTO licenses(email,plan,expires_at,updated_at,updated_by) VALUES(?,'lifetime',NULL,?,?)").run('manual@test.local',now,'owner');
  assert.equal((await call('manual','lifetime','start')).state,'complete');
  assert.equal((await call('manual','cloud','start')).state,'pending');
  const foreign={...once,id:id('txn'),customer_id:id('ctm')};transactions.set(foreign.id,foreign);
  await event('transaction.completed',foreign);
  assert.equal(db.query('SELECT COUNT(*) n FROM commerce_receipts WHERE transaction_id=?').get(foreign.id).n,0);
  // A preexisting unrelated provider record with a matching email never gets adopted.
  customers.push({id:id('ctm'),email:'collision@test.local',custom_data:{}});
  await assert.rejects(call('collision','lifetime','start'),/verified linking/);
  const paymentLink='https://draftopus.com/checkout';
  const liveEnv={...env,PADDLE_ENVIRONMENT:'live',PADDLE_API_KEY:'pdl_live_fixture',
    PADDLE_WEBHOOK_SECRET:'synthetic-live-secret',PADDLE_CLIENT_TOKEN:'live_fixture',PADDLE_PAYMENT_LINK:paymentLink};
  assert.equal(commerceAvailable({...liveEnv,PADDLE_PAYMENT_LINK:'https://draftopus.example/checkout.html'},'lifetime',new Request(origin)),false);
  for(const offer of ['lifetime','cloud']){
    const account='live-'+offer;
    const request=new Request(origin+'/api/account/billing?offer='+offer,{method:'POST'});
    const context={request,env:liveEnv,account,email:account+'@test.local',hasAccess:offer==='cloud'};
    const created=await (await commerceBilling({...context,body:{action:'start',edition:offer,acceptedCloudPolicy:'cloud-2026-11-v1'}})).json();
    assert.equal(created.state,'pending');
    assert.equal(created.environment,'live');
    assert.equal(created.paymentUrl,paymentLink+'?_ptxn='+created.transactionId+'&draftopus_purchase=1');
    assert.deepEqual(transactions.get(created.transactionId).checkout,{url:paymentLink});
    const resumed=await (await commerceBilling({...context,body:{action:'verify'}})).json();
    assert.equal(resumed.paymentUrl,created.paymentUrl);
  }
  const qaEmail='live-test@test.local';
  const qaEnv={...liveEnv,PADDLE_LIVE_TEST_EMAIL:qaEmail,PADDLE_LIVE_TEST_UNTIL:iso(now+3600000)};
  const qa={id:'live-test-account',email:qaEmail,independent:true};
  const ordinary={id:'ordinary-account',email:'ordinary@test.local',independent:true};
  const qaAccount=async(path='/api/account',body,principal=qa,settings=qaEnv)=>
    accountApi(new Request(origin+path,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json'},
      body:body&&JSON.stringify(body)}),settings,undefined,principal);
  const quote='/api/account/billing?offer=lifetime';
  const quoteCloud='/api/account/billing?offer=cloud';
  assert.equal((await (await qaAccount()).json()).applicationAccess,false);
  assert.equal((await (await qaAccount(quoteCloud)).json()).state,'requires-license');
  assert.equal((await (await qaAccount(quote)).json()).amountMinor,0);
  assert.equal((await (await qaAccount(quote,undefined,ordinary)).json()).amountMinor,2000);
  assert.equal((await (await qaAccount(quote,undefined,qa,{...qaEnv,PADDLE_LIVE_TEST_UNTIL:iso(now-1000)})).json()).state,'unavailable');
  const normalCheckout=await (await qaAccount(quote,{action:'start',edition:'lifetime',liveTest:true},ordinary)).json();
  assert.equal(transactions.get(normalCheckout.transactionId).discount,undefined);
  const checkout=await (await qaAccount(quote,{action:'start',edition:'lifetime'})).json();
  const zeroPurchase=transactions.get(checkout.transactionId);
  assert.equal(checkout.liveTest,true);
  assert.equal(zeroPurchase.discount.amount,'100');
  assert.equal(zeroPurchase.discount.recur,false);
  assert.equal((await qaAccount(quote+'&transaction='+checkout.transactionId,undefined,ordinary)).status,404);
  assert.equal((await (await qaAccount()).json()).license.active,false);
  Object.assign(zeroPurchase,{status:'completed',updated_at:iso(now),payments:[{status:'captured',amount:'1'}]});
  assert.equal((await event('transaction.completed',zeroPurchase,undefined,false,qaEnv)).status,503);
  assert.equal((await (await qaAccount()).json()).license.active,false);
  zeroPurchase.payments=[];
  const zeroEvent=id('evt');
  assert.equal((await event('transaction.completed',zeroPurchase,zeroEvent,false,qaEnv)).status,200);
  assert.equal((await event('transaction.completed',zeroPurchase,zeroEvent,false,qaEnv)).status,200);
  assert.equal((await (await qaAccount()).json()).applicationAccess,true);
  assert.equal((await (await qaAccount('/api/account',undefined,ordinary)).json()).applicationAccess,false);
  const license=await (await qaAccount('/api/account?include=membership')).json();
  assert.equal(license.membership.purchase.amountMinor,0);
  assert.equal(license.cloudPurchaseAvailable,true);
  const cloudCheckout=await (await qaAccount(quoteCloud,{action:'start',edition:'cloud',acceptedCloudPolicy:'cloud-2026-11-v1'})).json();
  const zeroCloud=transactions.get(cloudCheckout.transactionId);
  assert.equal(zeroCloud.discount.recur,true);
  assert.equal(zeroCloud.discount.maximum_recurring_intervals,null);
  const subscriptionId=id('sub');
  const billingPeriod={starts_at:iso(now-1000),ends_at:iso(now+30*86400000)};
  Object.assign(zeroCloud,{status:'completed',updated_at:iso(now),subscription_id:subscriptionId,billing_period:billingPeriod});
  const qaSub={id:subscriptionId,customer_id:zeroCloud.customer_id,items:zeroCloud.items,status:'active',updated_at:iso(now),
    discount:{id:zeroCloud.discount_id,type:'recurring',ends_at:iso(now+86400000)},current_billing_period:billingPeriod,next_billed_at:billingPeriod.ends_at};
  subscriptions.set(subscriptionId,qaSub);
  assert.equal((await event('transaction.completed',zeroCloud,undefined,false,qaEnv)).status,503);
  assert.equal((await (await qaAccount('/api/account?include=membership')).json()).cloud.active,false);
  qaSub.discount.ends_at=null;
  assert.equal((await event('transaction.completed',zeroCloud,undefined,false,qaEnv)).status,200);
  const membership=await (await qaAccount('/api/account?include=membership')).json();
  assert.equal(membership.membership.status,'active');
  assert.equal(membership.cloud.active,true);
  assert.equal(membership.cloud.paidThrough,Date.parse(billingPeriod.ends_at));
  assert.equal(db.query('SELECT COUNT(*) n FROM commerce_live_test_receipts').get().n,2);
  assert.equal(db.query("SELECT COUNT(*) n FROM commerce_receipts WHERE environment='live'").get().n,0);
  console.log('Commercial billing (local, mocked provider): verified 20 EUR lifetime, independent 5 EUR Cloud, legacy grants, account binding, signed webhooks, idempotency, renewal, protected portal, cancellation, refunds, chargeback and reversal.');
} finally {globalThis.fetch=nativeFetch;db.close();}
