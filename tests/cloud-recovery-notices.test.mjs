import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Database } from 'bun:sqlite';
import { createHash,createHmac } from 'node:crypto';
import { acknowledgeRecovery, authorizeCloudMaintenance, cloudNoticeState, maintainCloudRecoveryNotices, notifyCloudCapacity } from '../scripts/cloud-recovery-notices.mjs';
import { readCloudEntitlement } from '../scripts/paddle-commerce.mjs';

const store=new Database(':memory:');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())store.exec(readFileSync('drizzle/'+f,'utf8'));
store.exec(readFileSync('drizzle/0015_cloud_recovery_notices.sql','utf8'));
const DB={prepare(sql){return {bind(...params){const q=store.query(sql);return {
  first:async()=>q.get(...params),all:async()=>({results:q.all(...params)}),
  run:async()=>({meta:{changes:q.run(...params).changes}}),
};}};}};
const day=86400000,now=Date.now(),expiry=now-day,origin='https://staging.example';
const env={DB,PADDLE_ENVIRONMENT:'sandbox',PADDLE_COMMERCE_ORIGIN:origin,KATCHAMAK_MAIL_FROM:'dev@example.org',
  RESEND_API_KEY:'fixture',DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN:'0'.repeat(40),KATCHAMAK_ADMIN_EMAIL:'admin@example.org'};
function grant(account,accepted){
  const order='order-'+account;
  store.query('INSERT INTO accounts(id,email,created_at,last_seen) VALUES(?,?,?,?)').run(account,account+'@example.org',now-40*day,now);
  store.query("INSERT INTO commerce_orders VALUES(?,'sandbox',?,'cloud','product','customer',?,'complete',?)").run(order,account,'txn-'+account,now-40*day);
  store.query("INSERT INTO commerce_subscriptions VALUES('sandbox',?,?,'customer','price','canceled',NULL,NULL,NULL,?,?)").run('sub-'+account,order,expiry,now);
  store.query("INSERT INTO commerce_receipts VALUES('sandbox',?,?,?,500,0,'EUR',?,?,?)").run('txn-'+account,order,'sub-'+account,now-37*day,now-37*day,expiry);
  if(accepted)store.query("INSERT INTO commerce_cloud_acceptance VALUES(?,'cloud-2026-11-v1',?)").run(order,now-38*day);
}
grant('ack',true);grant('mail',true);grant('old',false);grant('renew',true);
let sends=0,capacity=0,mailEvent='queued';
const messages=new Map();
globalThis.fetch=async(input,req)=>{
  assert.equal(req.redirect,'manual');
  const url=new URL(input);
  assert.equal(url.origin,'https://api.resend.com');
  if(req.method==='POST'){
    const body=JSON.parse(req.body);
    if(body.subject.includes('capacity')){capacity++;return Response.json({id:crypto.randomUUID()});}
    assert.match(body.text,/seven days/);sends++;
    const id=crypto.randomUUID();messages.set(id,body.to);return Response.json({id});
  }
  const id=url.pathname.split('/').at(-1);
  return Response.json({id,to:messages.get(id),last_event:mailEvent});
};
const account=id=>({id,email:id+'@example.org'});
const state=(id,at=now)=>readCloudEntitlement(DB,id,env,at);
const n=(id)=>store.query('SELECT * FROM cloud_recovery_notices WHERE account_id=?').get(id);
const post=(id,s,header=id)=>new Request(origin+'/api/project-cloud/recovery-notice',{method:'POST',
  headers:{Origin:origin,'Content-type':'application/json','X-Draftopus-Account':header},
  body:JSON.stringify({orderId:s.policyOrderId,paidThrough:s.paidThrough})});
const me=account('ack'),s=await state('ack');
assert.equal((await acknowledgeRecovery(post('ack',s,'other'),env,me,s,now)).status,403);
assert.equal((await acknowledgeRecovery(post('ack',{...s,paidThrough:0}),env,me,s,now)).status,409);
assert.equal((await acknowledgeRecovery(post('ack',s),env,me,s,now)).status,200);
assert.equal(n('ack').confirmed_at,now);
await acknowledgeRecovery(post('ack',s),env,me,s,now+day);
assert.equal(n('ack').confirmed_at,now);
await maintainCloudRecoveryNotices(env,now);
assert.equal(sends,2);assert.equal(n('old'),null);
assert.equal(n('mail').confirmed_at,null);
assert.equal((await cloudNoticeState(env,account('mail'),await state('mail'),now)).deleteNotBefore,null);
await maintainCloudRecoveryNotices(env,now+2*3600_000);
assert.equal(n('mail').confirmed_at,null);
// The other owner renewed between notice submission and delivery confirmation.
store.query("UPDATE commerce_subscriptions SET status='active',ended_at=NULL WHERE order_id='order-renew'").run();
store.query("INSERT INTO commerce_receipts VALUES('sandbox','txn-renew-2','order-renew','sub-renew',500,0,'EUR',?,?,?)").run(now,now,now+60*day);
mailEvent='delivered';const late=now+40*day;
await maintainCloudRecoveryNotices(env,late);
assert.equal(n('mail').confirmed_by,'email');assert.equal(n('mail').confirmed_at,late);
assert.equal(n('renew').confirmed_at,null);assert.equal(sends,2);
assert.equal((await cloudNoticeState(env,account('mail'),await state('mail',late),late)).deleteNotBefore,late+7*day);
assert.equal((await cloudNoticeState(env,me,s,now)).deleteNotBefore,expiry+30*day);
assert.equal((await cloudNoticeState(env,account('old'),await state('old'),now)).deleteNotBefore,null);
const request=token=>new Request(origin+'/api/operations/cloud-maintenance',{headers:{Authorization:'Bearer '+token}});
assert.equal(await authorizeCloudMaintenance(request('wrong'),env),false);
assert.equal(await authorizeCloudMaintenance(request(env.DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN),env),true);
const digest=createHash('sha256').update(env.DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN).digest('hex');
assert.equal(await authorizeCloudMaintenance(request(env.DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN),{DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN_SHA256:digest}),true);
assert.equal(await authorizeCloudMaintenance(request('1'.repeat(40)),{DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN_SHA256:digest}),false);
assert.equal(await authorizeCloudMaintenance(request(env.DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN),{...env,DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN_SHA256:''}),false);
const timestamp=Math.floor(now/1000);
const signed=(stamp,signingKey=digest)=>new Request(origin+'/api/operations/cloud-maintenance',{method:'POST',headers:{
  'X-Draftopus-Maintenance-Time':String(stamp),'X-Draftopus-Maintenance-Signature':createHmac('sha256',signingKey).update('POST\n/api/operations/cloud-maintenance\n'+stamp).digest('hex'),
}});
const signerEnv={DB,DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN_SHA256:digest};
assert.equal(await authorizeCloudMaintenance(signed(timestamp-100),signerEnv,now),false);
assert.equal(await authorizeCloudMaintenance(signed(timestamp,'wrong'),signerEnv,now),false);
assert.equal(await authorizeCloudMaintenance(signed(timestamp),signerEnv,now),true);
assert.equal(await authorizeCloudMaintenance(signed(timestamp),signerEnv,now),false);
await notifyCloudCapacity(env,{warning:false},now);assert.equal(capacity,0);
await Promise.all([notifyCloudCapacity(env,{warning:true,warningPercent:85},now),notifyCloudCapacity(env,{warning:true,warningPercent:85},now)]);
assert.equal(capacity,1);
console.log('Cloud notices: prospective receipt, scoped acknowledgement, provider delivery proof, renewal, legacy protection, delayed delivery, alert deduplication and maintenance authentication passed.');
