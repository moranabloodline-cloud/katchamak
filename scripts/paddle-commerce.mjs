import {cloudCapacityCanSell,cloudQuotaBytes,projectCloudConfigured} from './project-cloud-runtime.mjs';

const cloudPolicyVersion = 'cloud-2026-11-v1';
const cloudRecoveryPeriod = 30 * 86400000;
const apexPaymentLink = 'https://draftopus.com/checkout';
const liveTestOrderPrefix = 'live-test-';

const plan = {
  lifetime: { name: 'Draftopus Lifetime', amount: 2000, productEnv: 'PADDLE_LIFETIME_PRODUCT_ID' },
  cloud: { name: 'Draftopus Cloud', amount: 500, productEnv: 'PADDLE_CLOUD_PRODUCT_ID' },
};
const entity = (value, prefix) => typeof value === 'string' && new RegExp('^'+prefix+'_[a-z0-9]{26}$').test(value);
const timestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
const liveTestOpen = (env,config) => config.mode==='live' && config.paymentLink===apexPaymentLink &&
  !!env.PADDLE_LIVE_TEST_EMAIL && timestamp(env.PADDLE_LIVE_TEST_UNTIL)>Date.now();
// Paddle entity versions include microseconds. Two separate updates can share a JavaScript millisecond.
function providerVersion(value) {
  const ms=timestamp(value);
  if(ms===null)return null;
  const fraction=(value.match(/\.(\d+)/)?.[1]??'').padEnd(6,'0');
  return ms*1000+Number(fraction.slice(3,6));
}
const sql = (db, query, ...params) => db.prepare(query).bind(...params);
const reply = (data, status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const environment = (env, request) => {
  const mode=env.PADDLE_ENVIRONMENT;
  if(!['sandbox','live'].includes(mode))return null;
  let origin;
  try{origin=new URL(env.PADDLE_COMMERCE_ORIGIN);}catch{return null;}
  if(mode==='sandbox' && request && new URL(request.url).origin!==origin.origin)return null;
  if(mode==='sandbox' && (origin.hostname==='draftopus.com'||origin.hostname.endsWith('.draftopus.com')&&!origin.hostname.startsWith('staging.')||
      origin.hostname==='nikola-novel-studio.morana-bloodline.chatgpt.site'))return null;
  return mode;
};

function credentials(env,request) {
  const mode=environment(env,request);
  const key=mode==='sandbox' ? env.PADDLE_SANDBOX_API_KEY??env.PADDLE_API_KEY : env.PADDLE_API_KEY;
  const secret=mode==='sandbox' ? env.PADDLE_SANDBOX_WEBHOOK_SECRET??env.PADDLE_WEBHOOK_SECRET : env.PADDLE_WEBHOOK_SECRET;
  const token=mode==='sandbox' ? env.PADDLE_SANDBOX_CLIENT_TOKEN??env.PADDLE_CLIENT_TOKEN : env.PADDLE_CLIENT_TOKEN;
  if (!mode || !key || !secret) return null;
  const origin=new URL(request.url).origin;
  if (origin !== env.PADDLE_COMMERCE_ORIGIN &&
      !(mode==='live' && origin === env.PADDLE_LEGACY_COMMERCE_ORIGIN)) return null;
  if (!key.startsWith('pdl_'+(mode==='sandbox'?'sdbx':'live')+'_')) return null;
  const paymentLink=mode==='live' && env.PADDLE_PAYMENT_LINK===apexPaymentLink ? apexPaymentLink : null;
  return {mode,root:mode==='sandbox'?'https://sandbox-api.paddle.com':'https://api.paddle.com',key,secret,token,paymentLink};
}

export function commerceAvailable(env,offer,request) {
  const config=credentials(env,request);
  return !!config && Object.hasOwn(plan,offer) && env.PADDLE_BILLING_ENABLED==='1' &&
    env.DRAFTOPUS_CLOUD_SALES_ENABLED==='1' && projectCloudConfigured(env) &&
    Object.values(plan).every(item=>entity(env[item.productEnv],'pro')) &&
    env.PADDLE_LIFETIME_PRODUCT_ID!==env.PADDLE_CLOUD_PRODUCT_ID &&
    (config.mode==='sandbox' || !env.PADDLE_PAYMENT_LINK || !!config.paymentLink) &&
    config.token?.startsWith(config.mode==='sandbox'?'test_':'live_')===true;
}

async function provider(config,path,method='GET',payload) {
  const result=await fetch(config.root+path,{method,redirect:'manual',signal:AbortSignal.timeout(8000),headers:{
    Authorization:'Bearer '+config.key,'Paddle-Version':'1',...(payload?{'Content-Type':'application/json'}:{})},
    ...(payload?{body:JSON.stringify(payload)}:{})});
  if(!result.ok) {
    const error=new Error('Paddle could not complete this request.');
    error.status=result.status;
    throw error;
  }
  return (await result.json()).data;
}

export async function cancelAccountCloudBilling(env, accountId, checkPermissions = false) {
  const pending = await sql(env.DB, `SELECT id FROM commerce_orders WHERE account_id=?
    AND state IN ('creating','pending','review') UNION ALL SELECT id FROM paddle_checkouts WHERE account_id=? LIMIT 1`,
  accountId, accountId).first();
  if (pending) return false;
  // The checkout and delete locks are mutually exclusive. Completed Cloud orders
  // must have a mirrored subscription before account deletion can proceed.
  const { results } = await sql(env.DB, `SELECT o.environment,o.customer_id,o.product_id,
    s.subscription_id,s.customer_id AS subscription_customer
    FROM commerce_orders o LEFT JOIN commerce_subscriptions s ON s.order_id=o.id AND s.environment=o.environment
    WHERE o.account_id=? AND o.offer='cloud' AND o.state='complete'`, accountId).all();
  if (!results.length) return true;
  const commerce = credentials(env, new Request(env.PADDLE_COMMERCE_ORIGIN));
  if (!commerce || results.some(row => row.environment !== commerce.mode ||
      !entity(row.subscription_id, 'sub') || !entity(row.customer_id, 'ctm') ||
      row.subscription_customer !== row.customer_id)) throw new Error('Billing ownership could not be verified.');
  const key = env.PADDLE_ACCOUNT_DELETION_API_KEY ?? commerce.key;
  if (!key.startsWith(commerce.mode==='sandbox'?'pdl_sdbx_':'pdl_live_')) throw new Error('Invalid Paddle cancellation environment.');
  const config = {...commerce,key};
  if (checkPermissions) {
    const profile = await provider(config, '/');
    const scopes = profile?.caller?.permissions ?? [];
    if (!['subscription.read','subscription.write'].every(scope => scopes.includes(scope))) {
      throw new Error('Paddle cancellation is unavailable.');
    }
    return true;
  }
  for (const row of results) {
    const path = '/subscriptions/' + row.subscription_id;
    const matchesOwner = sub => sub?.id === row.subscription_id && sub.customer_id === row.customer_id &&
      sub.items?.length === 1 && sub.items[0].price?.product_id === row.product_id;
    const subscription = await provider(config, path);
    if (!matchesOwner(subscription)) throw new Error('Billing ownership could not be verified.');
    if (subscription.status === 'canceled') continue;
    const canceled = await provider(config, path + '/cancel', 'POST', {effective_from:'immediately'});
    if (!matchesOwner(canceled) || canceled.status !== 'canceled') throw new Error('Paddle has not confirmed cancellation.');
  }
  return true;
}

// Only called from the authenticated administrator route. The required scopes are
// checked with a read-only provider request, even while public sales are closed.
export async function commerceReadiness(env) {
  const required=['transaction.read','transaction.write','customer.read','customer.write',
    'subscription.read','adjustment.read','customer_portal_session.write'];
  const unavailable={authenticated:false,requiredPermissions:false};
  try {
    const config=credentials(env,new Request(env.PADDLE_COMMERCE_ORIGIN));
    if(!config)return unavailable;
    const status=await provider(config,'/');
    const authenticated=status?.api?.environment===(config.mode==='live'?'production':'sandbox');
    const ready={authenticated,requiredPermissions:authenticated&&required.every(scope=>status.caller?.permissions?.includes(scope))};
    if(env.PADDLE_LIVE_TEST_EMAIL){
      await sql(env.DB,'SELECT 1 FROM commerce_live_test_receipts LIMIT 1').first();
      ready.liveTestAvailable=ready.requiredPermissions && liveTestOpen(env,config);
    }
    return ready;
  } catch {return unavailable;}
}

// Sum money adjustments only on the purchase to which Paddle applied them.
const receiptSelect=`SELECT r.environment,r.transaction_id,r.order_id,r.subscription_id,r.amount_minor,r.credit_minor,r.currency,
  r.paid_at,r.period_start,r.period_end,o.offer,o.account_id,o.id AS purchase_id,
  0 AS live_test,
  COALESCE((SELECT SUM(CASE a.action
    WHEN 'refund' THEN a.amount_minor WHEN 'chargeback' THEN a.amount_minor
    WHEN 'chargeback_reverse' THEN -a.amount_minor ELSE 0 END)
    FROM commerce_adjustments a WHERE a.environment=r.environment AND a.transaction_id=r.transaction_id
    AND a.status='approved'),0) AS adjusted_minor
  FROM commerce_receipts r JOIN commerce_orders o ON o.id=r.order_id
  UNION ALL
  SELECT o.environment,t.transaction_id,t.order_id,t.subscription_id,0,0,t.currency,
    t.verified_at,t.period_start,t.period_end,o.offer,o.account_id,o.id,1,0
  FROM commerce_live_test_receipts t JOIN commerce_orders o ON o.id=t.order_id WHERE o.environment='live'`;
const grantsAccess = '(live_test=1 OR adjusted_minor<amount_minor)';
export {receiptSelect as commerceReceiptRows, grantsAccess as commerceReceiptGrantsAccess};

export async function readCommerceLifetime(db,account,env,request) {
  const mode=environment(env,request);
  if(!mode)return null;
  return sql(db,`SELECT *,${grantsAccess} AS entitled FROM (${receiptSelect}) WHERE environment=? AND account_id=? AND offer='lifetime'
    ORDER BY entitled DESC,paid_at DESC LIMIT 1`,mode,account).first();
}

const noCloudEntitlement=Object.freeze({
  active:false,status:'none',paidThrough:null,scheduledCancelAt:null,nextBilledAt:null,manageAvailable:false,recoveryAccess:false,
  prospectivePolicy:null,policyOrderId:null,policyAcceptedAt:null,recoveryUntil:null,
});

export async function readAccountCloudEntitlement(env,principal,now=Date.now(),request) {
  const ownerId=env.DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID;
  const ownerEmail=env.KATCHAMAK_ADMIN_EMAIL?.trim().toLowerCase();
  if(ownerId && ownerEmail && principal.id===ownerId && principal.email===ownerEmail) {
    // Use the same account quota as paid Cloud, with no billing or expiry data.
    return {...noCloudEntitlement,active:true,status:'active',accessType:'owner',quotaBytes:cloudQuotaBytes};
  }
  return readCloudEntitlement(env.DB,principal.id,env,now,request);
}

export async function readCloudEntitlement(db,account,env,now=Date.now(),request) {
  const mode=environment(env,request);
  if(!mode)return noCloudEntitlement;
  const state=await sql(db,`SELECT s.*,o.created_at,a.policy_version,a.accepted_at,
    (SELECT MAX(t.period_end) FROM (${receiptSelect}) t WHERE t.order_id=o.id AND t.period_start<=?
      AND ${grantsAccess}) AS paid_through,
    (EXISTS(SELECT 1 FROM commerce_receipts r WHERE r.order_id=o.id) OR
      EXISTS(SELECT 1 FROM commerce_live_test_receipts r WHERE r.order_id=o.id)) AS has_history
    FROM commerce_subscriptions s JOIN commerce_orders o ON s.order_id=o.id
    LEFT JOIN commerce_cloud_acceptance a ON a.order_id=o.id WHERE s.environment=? AND o.account_id=?
    ORDER BY (s.status IN ('active','past_due','paused')) DESC,o.created_at DESC LIMIT 1`,now,mode,account).first();
  if(!state)return noCloudEntitlement;
  const ends=state.scheduled_action==='cancel'?state.scheduled_at:null;
  const active=Number(state.paid_through)>now && ['active','past_due'].includes(state.status) &&
    (!ends||ends>now) && (!state.ended_at||state.ended_at>now);
  const accepted=state.policy_version===cloudPolicyVersion && Boolean(state.has_history);
  return {active,status:state.status,paidThrough:state.paid_through,scheduledCancelAt:ends,nextBilledAt:state.next_billed_at,
    prospectivePolicy:accepted?state.policy_version:null,policyOrderId:accepted?state.order_id:null,
    policyAcceptedAt:accepted?state.accepted_at:null,recoveryUntil:accepted&&state.paid_through?state.paid_through+cloudRecoveryPeriod:null,
    manageAvailable:true,recoveryAccess:Boolean(state.has_history)};
}

function lineFor(offer,product) {
  return {quantity:1,price:{product_id:product,name:plan[offer].name,description:plan[offer].name,
    billing_cycle:offer==='cloud'?{interval:'month',frequency:1}:null,trial_period:null,tax_mode:'external',
    unit_price:{amount:String(plan[offer].amount),currency_code:'EUR'},quantity:{minimum:1,maximum:1}}};
}

function lineMatches(order,line) {
  const p=line?.price;
  return line?.quantity===1 && entity(p?.id,'pri') && p.product_id===order.product_id && p.type==='custom' &&
    p.tax_mode==='external' && p.unit_price?.currency_code==='EUR' && p.unit_price?.amount===String(plan[order.offer].amount) &&
    p.trial_period===null && !p.unit_price_overrides?.length &&
    (order.offer==='lifetime'?p.billing_cycle===null:p.billing_cycle?.interval==='month'&&p.billing_cycle.frequency===1);
}

function isLiveTestOrder(order) {
  return order.environment==='live' && order.id.startsWith(liveTestOrderPrefix);
}

function matches(order,t,initial) {
  const discountMatches = isLiveTestOrder(order) ? entity(t.discount_id,'dsc') : t.discount_id==null;
  return t.customer_id===order.customer_id && t.collection_mode==='automatic' && t.items?.length===1 &&
    lineMatches(order,t.items[0]) && discountMatches && /^[A-Z]{3}$/.test(t.currency_code) &&
    (!initial||(t.custom_data?.draftopus_order===order.id && t.id===order.transaction_id));
}

function zeroTestTotal(order,t) {
  const totals=t.details?.totals;
  const subtotal=Number(totals?.subtotal);
  return totals?.currency_code===t.currency_code && Number.isSafeInteger(subtotal) && subtotal>0 &&
    (t.currency_code!=='EUR'||subtotal===plan[order.offer].amount) && totals.discount===totals.subtotal &&
    ['tax','total','grand_total','credit','balance'].every(field=>totals[field]==='0') &&
    (t.payments??[]).every(payment=>payment.status!=='captured'||payment.amount==='0');
}

async function contact(db,config,account,email) {
  await sql(db,'INSERT INTO commerce_customers(environment,account_id,association) VALUES(?,?,?) ON CONFLICT DO NOTHING',config.mode,account,crypto.randomUUID()).run();
  const row=await sql(db,'SELECT * FROM commerce_customers WHERE environment=? AND account_id=?',config.mode,account).first();
  if(row.customer_id)return row.customer_id;
  // Email can find a pending creation after a timeout but cannot prove ownership of an existing customer.
  const list=await provider(config,'/customers?email='+encodeURIComponent(email));
  let buyer=list.find(c=>c.custom_data?.draftopus_billing_ref===row.association);
  if(!buyer && list.length)throw new Error('A Paddle customer already exists and requires verified linking.');
  if(!buyer)buyer=await provider(config,'/customers','POST',{email,custom_data:{draftopus_billing_ref:row.association}});
  if(!entity(buyer?.id,'ctm')||buyer.custom_data?.draftopus_billing_ref!==row.association)throw new Error('Customer association unavailable.');
  await sql(db,'UPDATE commerce_customers SET customer_id=? WHERE environment=? AND account_id=? AND customer_id IS NULL',buyer.id,config.mode,account).run();
  return buyer.id;
}

async function subscriptionSnapshot(db,config,order,id,price,fromProvider) {
  if(!entity(id,'sub'))throw new Error('Subscription pending.');
  const sub=fromProvider??await provider(config,'/subscriptions/'+id);
  const changed=providerVersion(sub.updated_at);
  if(sub.id!==id || sub.customer_id!==order.customer_id || sub.items?.length!==1 || !lineMatches(order,sub.items[0]) ||
     sub.items[0].price.id!==price || !changed)throw new Error('Subscription does not match its original purchase.');
  await sql(db,`INSERT INTO commerce_subscriptions(environment,subscription_id,order_id,customer_id,price_id,status,scheduled_action,
     scheduled_at,next_billed_at,ended_at,provider_updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(environment,subscription_id) DO UPDATE SET status=excluded.status,scheduled_action=excluded.scheduled_action,
       scheduled_at=excluded.scheduled_at,next_billed_at=excluded.next_billed_at,ended_at=excluded.ended_at,provider_updated_at=excluded.provider_updated_at
     WHERE commerce_subscriptions.order_id=excluded.order_id AND excluded.provider_updated_at>
       (CASE WHEN commerce_subscriptions.provider_updated_at<100000000000000 THEN commerce_subscriptions.provider_updated_at*1000 ELSE commerce_subscriptions.provider_updated_at END)`,
     config.mode,id,order.id,sub.customer_id,price,sub.status,sub.scheduled_change?.action??null,timestamp(sub.scheduled_change?.effective_at),
     timestamp(sub.next_billed_at),timestamp(sub.canceled_at),changed).run();
  return sub;
}

async function processTransaction(db,config,t) {
  let order=await sql(db,'SELECT * FROM commerce_orders WHERE environment=? AND transaction_id=?',config.mode,t.id).first();
  if(!order && t.origin==='api' && typeof t.custom_data?.draftopus_order==='string'){
    // A provider create can succeed even when its HTTP response is lost. Only API-originated
    // transactions carrying our unreleased nonce, customer and original non-catalog item qualify.
    const candidate=await sql(db,"SELECT * FROM commerce_orders WHERE environment=? AND id=? AND transaction_id IS NULL AND state IN ('review','creating')",
      config.mode,t.custom_data.draftopus_order).first();
    if(candidate && matches({...candidate,transaction_id:t.id},t,true)){
      await sql(db,"UPDATE commerce_orders SET transaction_id=?,state='pending' WHERE id=? AND transaction_id IS NULL",t.id,candidate.id).run();
      order=await sql(db,'SELECT * FROM commerce_orders WHERE environment=? AND transaction_id=?',config.mode,t.id).first();
    }
  }
  const initial=!!order;
  if(!order && entity(t.subscription_id,'sub')) {
    const s=await sql(db,'SELECT * FROM commerce_subscriptions WHERE environment=? AND subscription_id=?',config.mode,t.subscription_id).first();
    if(s){
      if(s.price_id!==t.items?.[0]?.price?.id || t.origin!=='subscription_recurring')return 'ignored';
      order=await sql(db,'SELECT * FROM commerce_orders WHERE id=?',s.order_id).first();
    }else if(t.origin==='subscription_recurring' && t.custom_data?.draftopus_order &&
       await sql(db,'SELECT id FROM commerce_orders WHERE id=? AND environment=?',t.custom_data.draftopus_order,config.mode).first()) {
      throw new Error('The initial subscription purchase is still settling.');
    }
  }
  if(!order)return 'ignored';
  if(!matches(order,t,initial))throw new Error('The billed item does not match this account order.');
  const liveTest=isLiveTestOrder(order);
  if(t.status==='canceled'){
    if(initial)await sql(db,"UPDATE commerce_orders SET state='canceled' WHERE id=? AND state='pending'",order.id).run();
    return 'canceled';
  }
  if(liveTest&&!zeroTestTotal(order,t))throw new Error('The live test checkout must total zero.');
  if(t.status!=='completed')return t.status==='paid'?'settling':'pending';
  const total=t.details?.totals, amount=Number(total?.total),net=Number(total?.grand_total),tax=Number(total?.tax);
  const credit=Number(total?.credit),base=Number(total?.subtotal);
  const paidAt=liveTest ? timestamp(t.billed_at)??timestamp(t.updated_at) :
    timestamp(t.payments?.find(p=>p.status==='captured')?.captured_at) ?? (net===0&&credit===amount?timestamp(t.updated_at):null);
  if(!paidAt || !liveTest && (![amount,net,tax,credit,base].every(Number.isSafeInteger)||!total||total.currency_code!==t.currency_code||
    total.discount!=='0'||total.balance!=='0'||base<=0||tax<0||credit<0||net<0||amount!==base+tax||net!==amount-credit||
    (t.currency_code==='EUR'&&base!==plan[order.offer].amount))) {
    throw new Error('Verified captured payment totals are unavailable.');
  }
  let start=null,end=null;
  if(order.offer==='cloud'){
    const sub=await subscriptionSnapshot(db,config,order,t.subscription_id,t.items[0].price.id);
    if(liveTest && (sub.discount?.id!==t.discount_id||sub.discount.type!=='recurring'||sub.discount.ends_at!==null))
      throw new Error('The live test subscription must keep its discount on renewal.');
    if(liveTest && !initial){
      const original=await sql(db,'SELECT discount_id FROM commerce_live_test_receipts WHERE transaction_id=?',order.transaction_id).first();
      if(original?.discount_id!==t.discount_id)throw new Error('The renewal does not match the live test discount.');
    }
    const period=t.billing_period??t.details?.line_items?.[0]?.billing_period;
    start=timestamp(period?.starts_at);end=timestamp(period?.ends_at);
    // When the first transaction omits its period, only use the subscription period containing that payment.
    if(!start&&!end&&initial){
      const a=timestamp(sub.current_billing_period?.starts_at),b=timestamp(sub.current_billing_period?.ends_at);
      if(a&&b&&paidAt>=a-300000&&paidAt<b){start=a;end=b;}
    }
    if(!start||!end||start>=end)throw new Error('Unverified paid billing period.');
  }else if(t.subscription_id)throw new Error('Lifetime purchase unexpectedly recurs.');
  if(liveTest){
    await sql(db,`INSERT INTO commerce_live_test_receipts(transaction_id,order_id,subscription_id,discount_id,currency,
      verified_at,period_start,period_end) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(transaction_id) DO NOTHING`,
      t.id,order.id,t.subscription_id??null,t.discount_id,t.currency_code,paidAt,start,end).run();
  }else{
    await sql(db,`INSERT INTO commerce_receipts(environment,transaction_id,order_id,subscription_id,amount_minor,credit_minor,currency,
      paid_at,period_start,period_end) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(environment,transaction_id) DO NOTHING`,
      config.mode,t.id,order.id,t.subscription_id??null,amount,credit,t.currency_code,paidAt,start,end).run();
  }
  if(initial)await sql(db,"UPDATE commerce_orders SET state='complete' WHERE id=?",order.id).run();
  return 'complete';
}

async function applyAdjustment(db,config,data) {
  if(!entity(data?.id,'adj')||!entity(data?.transaction_id,'txn'))return;
  const a=(await provider(config,'/adjustments?id='+data.id))[0];
  if(!a||a.id!==data.id||a.transaction_id!==data.transaction_id)throw new Error('Adjustment is not yet available.');
  const readReceipt=()=>sql(db,`SELECT currency,live_test FROM (${receiptSelect}) WHERE environment=? AND transaction_id=?`,config.mode,a.transaction_id).first();
  let receipt=await readReceipt();
  if(!receipt){
    const t=await provider(config,'/transactions/'+a.transaction_id);
    if(await processTransaction(db,config,t)!=='complete')return;
    receipt=await readReceipt();
  }
  const amount=Number(a.totals?.total),updated=providerVersion(a.updated_at??a.created_at);
  if(!Number.isSafeInteger(amount)||amount<0||!updated||a.currency_code!==receipt?.currency)throw new Error('Unverified adjustment.');
  if(receipt.live_test){
    if(amount!==0)throw new Error('A live test adjustment cannot include payment.');
    return;
  }
  await sql(db,`INSERT INTO commerce_adjustments(environment,adjustment_id,transaction_id,action,status,amount_minor,provider_updated_at)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(environment,adjustment_id) DO UPDATE SET status=excluded.status,amount_minor=excluded.amount_minor,
    provider_updated_at=excluded.provider_updated_at WHERE excluded.provider_updated_at>
      (CASE WHEN commerce_adjustments.provider_updated_at<100000000000000 THEN commerce_adjustments.provider_updated_at*1000 ELSE commerce_adjustments.provider_updated_at END)`,
    config.mode,a.id,a.transaction_id,a.action,a.status,amount,updated).run();
}

async function validSignature(bytes,header,key) {
  if(!header||header.length>1000)return false;
  const parts=header.split(';'), stamps=parts.filter(p=>/^ts=\d+$/.test(p));
  if(stamps.length!==1)return false;
  const ts=stamps[0].slice(3);
  if(Math.abs(Date.now()/1000-Number(ts))>5)return false;
  const prefix=new TextEncoder().encode(ts+':'),msg=new Uint8Array(prefix.length+bytes.length);
  msg.set(prefix);msg.set(bytes,prefix.length);
  const hmac=await crypto.subtle.importKey('raw',new TextEncoder().encode(key),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  for(const part of parts.filter(x=>/^h1=[a-f0-9]{64}$/i.test(x))){
    const sig=Uint8Array.from(part.slice(3).match(/../g),hex=>parseInt(hex,16));
    if(await crypto.subtle.verify('HMAC',hmac,sig,msg))return true;
  }
  return false;
}

export async function paddleCommerceWebhook(request,env) {
  const config=credentials(env,request);
  if(!config || !env.DB)return reply({error:'Unavailable'},503);
  if(request.method!=='POST')return reply({error:'Method not allowed'},405);
  const signature=request.headers.get('Paddle-Signature');
  if(!signature)return reply({error:'Invalid signature'},401);
  const reader=request.body?.getReader(),chunks=[];let size=0;
  if(!reader)return reply({error:'Empty event'},400);
  for(;;){
    const {value,done}=await reader.read();if(done)break;
    size+=value.byteLength;
    if(size>262144){await reader.cancel();return reply({error:'Event too large'},413);}
    chunks.push(value);
  }
  const bytes=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  if(!await validSignature(bytes,signature,config.secret))return reply({error:'Invalid signature'},401);
  let event;try{event=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply({error:'Invalid event'},400);}
  if(!entity(event.event_id,'evt')||typeof event.event_type!=='string')return reply({error:'Invalid event'},400);
  const db=env.DB;
  try{
    if(await sql(db,'SELECT 1 FROM commerce_events WHERE environment=? AND event_id=?',config.mode,event.event_id).first())return reply({received:true});
    const {event_type:type,data}=event;
    if(['transaction.completed','transaction.canceled','transaction.payment_failed','transaction.past_due'].includes(type)&&entity(data?.id,'txn')){
      await processTransaction(db,config,await provider(config,'/transactions/'+data.id));
    }else if(type.startsWith('subscription.')&&entity(data?.id,'sub')){
      let row=await sql(db,'SELECT * FROM commerce_subscriptions WHERE environment=? AND subscription_id=?',config.mode,data.id).first();
      if(!row && typeof data.custom_data?.draftopus_order==='string'){
        const order=await sql(db,"SELECT * FROM commerce_orders WHERE id=? AND environment=? AND offer='cloud'",data.custom_data.draftopus_order,config.mode).first();
        if(order?.transaction_id){
          const t=await provider(config,'/transactions/'+order.transaction_id);
          if(t.subscription_id===data.id || !t.subscription_id&&['paid','ready','draft'].includes(t.status)){
            if(await processTransaction(db,config,t)!=='complete')throw new Error('Initial payment is settling.');
            row=await sql(db,'SELECT * FROM commerce_subscriptions WHERE environment=? AND subscription_id=?',config.mode,data.id).first();
          }
        }
      }
      if(row){const order=await sql(db,'SELECT * FROM commerce_orders WHERE id=?',row.order_id).first();
        await subscriptionSnapshot(db,config,order,data.id,row.price_id);}
    }else if(type==='adjustment.created'||type==='adjustment.updated')await applyAdjustment(db,config,data);
    await sql(db,'INSERT INTO commerce_events(environment,event_id,event_type,processed_at) VALUES(?,?,?,?) ON CONFLICT DO NOTHING',config.mode,event.event_id,type,Date.now()).run();
    return reply({received:true});
  }catch{return reply({error:'Reconciliation pending. Retry delivery.'},503);}
}

export async function commerceBilling({request,env,account,email,hasAccess,body,independent}) {
  const url=new URL(request.url),config=credentials(env,request);
  if(!config)return reply({state:'unavailable'});
  const db=env.DB;
  const testAccount=config.mode==='live' && email===env.PADDLE_LIVE_TEST_EMAIL;
  const liveTest=testAccount && independent && liveTestOpen(env,config);
  let offer=url.searchParams.get('offer')==='cloud'?'cloud':'lifetime';
  if(request.method==='POST' && body.action==='portal')offer='cloud';
  const transaction=url.searchParams.get('transaction');
  if(transaction!==null){
    if(!entity(transaction,'txn'))return reply({error:'Invalid checkout link.'},400);
    const owner=await sql(db,'SELECT offer,state FROM commerce_orders WHERE environment=? AND transaction_id=? AND account_id=?',config.mode,transaction,account).first();
    if(!owner)return reply({error:'This checkout is unavailable for your account.'},404);
    offer=owner.offer;
    if(owner.state==='canceled')return reply({state:'canceled',edition:offer});
    if(owner.state==='complete')return reply({state:'recorded',edition:offer});
  }
  const action=request.method==='POST'?body.action:url.searchParams.get('action');
  const max={start:8,verify:32,cancel:8,portal:8,invoice:8};
  if(Object.hasOwn(max,action)){
    const window=Math.floor(Date.now()/60000);
    const permit=await sql(db,`INSERT INTO commerce_request_limits(environment,account_id,action,window_start,attempts)
      VALUES(?,?,?,?,1) ON CONFLICT(environment,account_id,action) DO UPDATE SET window_start=excluded.window_start,
      attempts=CASE WHEN commerce_request_limits.window_start=excluded.window_start THEN commerce_request_limits.attempts+1 ELSE 1 END
      WHERE commerce_request_limits.window_start<>excluded.window_start OR commerce_request_limits.attempts<?`,
      config.mode,account,action,window,max[action]).run();
    if(!permit.meta.changes)return reply({error:'Please wait a minute before another billing request.'},429);
  }
  if(request.method==='GET'&&url.searchParams.get('action')==='invoice'){
    const r=await readCommerceLifetime(db,account,env);
    if(!r)return null;
    if(r.live_test)return reply({error:'No invoice is issued in this test view.'},404);
    const invoice=await provider(config,'/transactions/'+r.transaction_id+'/invoice');
    const link=new URL(invoice.url);
    if(link.protocol!=='https:'||link.username||link.password)throw new Error('Invalid invoice link.');
    return new Response(null,{status:303,headers:{Location:link.href,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
  }
  const cloud=offer==='cloud'?await readAccountCloudEntitlement(env,{id:account,email}):null;
  if(request.method==='POST'&&body.action==='portal'){
    if(!cloud?.manageAvailable)return reply({error:'No Cloud subscription to manage.'},404);
    const sub=await sql(db,`SELECT s.subscription_id,s.customer_id FROM commerce_subscriptions s JOIN commerce_orders o ON s.order_id=o.id
      JOIN commerce_customers c ON c.customer_id=s.customer_id AND c.environment=s.environment AND c.account_id=o.account_id
      WHERE s.environment=? AND o.account_id=? ORDER BY o.created_at DESC LIMIT 1`,config.mode,account).first();
    if(!sub)return reply({error:'No linked customer.'},404);
    const session=await provider(config,'/customers/'+sub.customer_id+'/portal-sessions','POST',{subscription_ids:[sub.subscription_id]});
    const target=new URL(session.urls.general.overview);
    if(target.protocol!=='https:'||!target.hostname.endsWith('.paddle.com')||target.username||target.password)throw new Error('Invalid portal URL.');
    return reply({url:target.href});
  }
  let order=await sql(db,"SELECT * FROM commerce_orders WHERE environment=? AND account_id=? AND offer=? AND state IN ('creating','review','pending')",config.mode,account,offer).first();
  if(order&&testAccount&&!isLiveTestOrder(order)&&action!=='cancel')return reply({state:'review'});
  if(order&&!order.transaction_id&&Date.now()-order.created_at>60000&&request.method==='POST'&&body.action==='verify'){
    const params=new URLSearchParams({customer_id:order.customer_id,origin:'api',per_page:'30','created_at[GTE]':new Date(order.created_at-60000).toISOString()});
    const transactions=await provider(config,'/transactions?'+params);
    const matching=transactions.filter(t=>t.custom_data?.draftopus_order===order.id&&matches({...order,transaction_id:t.id},t,true));
    if(matching.length===1){
      await processTransaction(db,config,matching[0]);
      order=await sql(db,"SELECT * FROM commerce_orders WHERE id=? AND state IN ('creating','review','pending')",order.id).first();
      if(!order)return reply({state:matching[0].status==='canceled'?'canceled':'complete',edition:offer});
    }
  }
  const pending=row=>row.transaction_id?{state:'pending',edition:offer,transactionId:row.transaction_id,clientToken:config.token,environment:config.mode,
    ...(isLiveTestOrder(row)?{liveTest:true}:{}),
    ...(config.paymentLink?{paymentUrl:config.paymentLink+'?_ptxn='+encodeURIComponent(row.transaction_id)+'&draftopus_purchase=1'}:{})}
    :{state:row.state==='review'?'review':'preparing'};
  if(order && request.method==='POST' && ['cancel','verify'].includes(body.action) && order.transaction_id){
    let t=await provider(config,'/transactions/'+order.transaction_id);
    if(body.action==='cancel'&&['ready','draft'].includes(t.status))t=await provider(config,'/transactions/'+order.transaction_id,'PATCH',{status:'canceled'});
    const state=await processTransaction(db,config,t);
    return reply(state==='pending'?pending(order):{state,edition:offer});
  }
  if(offer==='cloud' && !hasAccess)return reply({state:'requires-license'});
  if(offer==='lifetime'&&hasAccess)return reply({state:'complete',edition:offer});
  if(cloud?.active||cloud&&['active','past_due','paused'].includes(cloud.status))return reply({state:'subscribed',edition:offer});
  if(testAccount&&!liveTest)return reply({state:'unavailable'});
  if(!commerceAvailable(env,offer,request))return reply({state:'unavailable'});
  if(order)return reply(pending(order));
  if(!await cloudCapacityCanSell(env))return reply({state:'unavailable'});
  if(request.method==='GET')return reply({state:'offer',edition:offer,amountMinor:liveTest?0:plan[offer].amount,
    ...(liveTest?{liveTest:true}:{}),
    ...(offer==='cloud'?{cloudPolicyVersion}:{})});
  if(request.method!=='POST'||body.action!=='start'||body.edition!==offer)return reply({state:'available'});
  if(offer==='cloud' && body.acceptedCloudPolicy!==cloudPolicyVersion)
    return reply({error:'Review and accept the current Cloud terms before continuing.'},422);
  const buyer=await contact(db,config,account,email);
  const id=(liveTest?liveTestOrderPrefix:'')+crypto.randomUUID(),product=env[plan[offer].productEnv];
  // Recheck completed purchases in the same write that takes the account's unique open-order slot.
  const alreadyOwned=offer==='lifetime'
    ? `SELECT 1 FROM (${receiptSelect}) r WHERE r.environment=? AND r.account_id=? AND offer='lifetime' AND ${grantsAccess}`
    : `SELECT 1 FROM commerce_subscriptions s JOIN commerce_orders o ON o.id=s.order_id WHERE s.environment=? AND
       o.account_id=? AND s.status IN ('active','past_due','paused')`;
  const now=Date.now();
  const createOrder=sql(db,`INSERT INTO commerce_orders(id,environment,account_id,offer,product_id,customer_id,state,created_at)
    SELECT ?,?,?,?,?,?,'creating',? WHERE NOT EXISTS (${alreadyOwned}) ON CONFLICT DO NOTHING`,id,config.mode,account,offer,product,buyer,now,config.mode,account);
  const inserted=offer==='cloud' ? (await db.batch([createOrder,sql(db,
    'INSERT INTO commerce_cloud_acceptance(order_id,policy_version,accepted_at) SELECT id,?,? FROM commerce_orders WHERE id=?',
    cloudPolicyVersion,now,id)]))[0] : await createOrder.run();
  if(!inserted.meta.changes)return reply({state:'preparing'});
  order={id,environment:config.mode,offer,product_id:product,customer_id:buyer};
  try{
    const t=await provider(config,'/transactions','POST',{items:[lineFor(offer,product)],currency_code:'EUR',collection_mode:'automatic',
      customer_id:buyer,custom_data:{draftopus_order:id},...(config.paymentLink?{checkout:{url:config.paymentLink}}:{}),
      ...(liveTest?{discount:{description:'Draftopus live checkout test',type:'percentage',amount:'100',
        ...(offer==='cloud'?{recur:true,maximum_recurring_intervals:null}:{recur:false})}}:{})});
    if(!entity(t.id,'txn')||!matches({...order,transaction_id:t.id},t,true) || liveTest&&!zeroTestTotal(order,t))
      throw new Error('Unexpected checkout.');
    await sql(db,"UPDATE commerce_orders SET state='pending',transaction_id=? WHERE id=? AND state='creating'",t.id,id).run();
    return reply(pending({...order,transaction_id:t.id}));
  }catch(error){
    // A timeout can follow a successful provider create. Never start a second payment for an ambiguous result.
    await sql(db,'UPDATE commerce_orders SET state=? WHERE id=? AND transaction_id IS NULL',error.status>=400&&error.status<500?'canceled':'review',id).run();
    throw error;
  }
}
