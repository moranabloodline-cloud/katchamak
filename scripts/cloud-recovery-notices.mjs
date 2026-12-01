import { readAccountCloudEntitlement } from './paddle-commerce.mjs';

const day=86400000;
const policy='cloud-2026-11-v1';
const query=(db,sql,...args)=>db.prepare(sql).bind(...args);
const emailPattern=/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/;
function valid(env) {
  if(!env.DB || !['sandbox','live'].includes(env.PADDLE_ENVIRONMENT))return false;
  try {
    const url=new URL(env.PADDLE_COMMERCE_ORIGIN);
    if(url.protocol!=='https:' || url.origin!==env.PADDLE_COMMERCE_ORIGIN)return false;
    return env.PADDLE_ENVIRONMENT==='live' || !['app.draftopus.com','draftopus.com','www.draftopus.com','nikola-novel-studio.morana-bloodline.chatgpt.site'].includes(url.hostname);
  }catch{return false;}
}
function eligible(state,now){
  return state.prospectivePolicy===policy&&typeof state.policyOrderId==='string'&&state.policyOrderId.length>0&&
    !state.active&&Number.isSafeInteger(state.policyAcceptedAt)&&state.policyAcceptedAt>0&&
    Number.isSafeInteger(state.paidThrough)&&state.paidThrough>=state.policyAcceptedAt&&state.paidThrough<=now&&
    Number.isSafeInteger(state.recoveryUntil)&&state.recoveryUntil>=state.paidThrough+30*day;
}
async function queue(env,account,email,state,now){
  if(!valid(env)||!eligible(state,now)||typeof email!=='string'||email.length>254||!emailPattern.test(email))return false;
  await query(env.DB,`INSERT INTO cloud_recovery_notices(environment,account_id,order_id,paid_through,notice_id,recipient,recovery_until,next_attempt)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(environment,account_id,order_id,paid_through) DO NOTHING`,
    env.PADDLE_ENVIRONMENT,account,state.policyOrderId,state.paidThrough,crypto.randomUUID(),email,state.recoveryUntil,now).run();
  return true;
}
export async function cloudNoticeState(env,account,state,now=Date.now()){
  const empty={noticeDeliveredAt:null,deleteNotBefore:null};
  if(!valid(env)||!eligible(state,now))return empty;
  const row=await query(env.DB,`SELECT confirmed_at,recipient FROM cloud_recovery_notices WHERE environment=? AND account_id=?
     AND order_id=? AND paid_through=?`,env.PADDLE_ENVIRONMENT,account.id,state.policyOrderId,state.paidThrough).first();
  if(!row?.confirmed_at||row.recipient.toLowerCase()!==account.email.toLowerCase())return empty;
  return {noticeDeliveredAt:row.confirmed_at,deleteNotBefore:Math.max(state.recoveryUntil,row.confirmed_at+7*day)};
}
export async function acknowledgeRecovery(request,env,account,state,now=Date.now()){
  const reply=(data,status)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
  if(request.method!=='POST')return reply({error:'Use POST to acknowledge this notice.'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin||request.headers.get('X-Draftopus-Account')!==account.id)
    return reply({error:'The signed-in account changed.'},403);
  if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply({error:'Expected a JSON request.'},415);
  const body=await request.json().catch(()=>null);
  if(!eligible(state,now)||body?.orderId!==state.policyOrderId||body?.paidThrough!==state.paidThrough)
    return reply({error:'The Cloud subscription changed. Refresh its current status.'},409);
  if(!await queue(env,account.id,account.email,state,now))return reply({error:'The notice is unavailable.'},503);
  await query(env.DB,`UPDATE cloud_recovery_notices SET confirmed_at=?,confirmed_by='account',recipient=?
    WHERE environment=? AND account_id=? AND order_id=? AND paid_through=? AND (confirmed_at IS NULL OR lower(recipient)<>lower(?))`,
    now,account.email,env.PADDLE_ENVIRONMENT,account.id,state.policyOrderId,state.paidThrough,account.email).run();
  return reply(await cloudNoticeState(env,account,state,now),200);
}
async function discover(env,now) {
  const db=env.DB,mode=env.PADDLE_ENVIRONMENT;
  await query(db,`INSERT INTO cloud_notice_cursor(environment,last_order,next_scan) VALUES(?,'',0) ON CONFLICT DO NOTHING`,mode).run();
  const lease=await query(db,`UPDATE cloud_notice_cursor SET next_scan=? WHERE environment=? AND next_scan<=? RETURNING last_order`,now+10*60_000,mode,now).first();
  if(!lease)return;
  const {results}=await query(db,`SELECT o.id,o.account_id,a.email FROM commerce_cloud_acceptance p
    JOIN commerce_orders o ON o.id=p.order_id JOIN accounts a ON a.id=o.account_id
    WHERE o.environment=? AND o.offer='cloud' AND p.policy_version=? AND o.id>? AND a.status NOT IN ('deleting','deleted')
    AND (SELECT MAX(r.period_end) FROM commerce_receipts r WHERE r.environment=o.environment AND r.order_id=o.id)<=?
    ORDER BY o.id LIMIT 12`,mode,policy,lease.last_order,now).all();
  for(const row of results){
    const state=await readAccountCloudEntitlement(env,{id:row.account_id,email:row.email},now);
    if(state.policyOrderId===row.id)await queue(env,row.account_id,row.email,state,now);
  }
  await query(db,'UPDATE cloud_notice_cursor SET last_order=?,next_scan=? WHERE environment=? AND last_order=?',
    results.length===12?results.at(-1).id:'',results.length===12?now:now+60*60_000,mode,lease.last_order).run();
}
async function deliver(env,row,now){
  const db=env.DB;
  const state=await readAccountCloudEntitlement(env,{id:row.account_id,email:row.current_email},now);
  if(!eligible(state,now)||state.policyOrderId!==row.order_id||row.paid_through!==state.paidThrough||row.recipient.toLowerCase()!==row.current_email.toLowerCase()){
    await query(db,'UPDATE cloud_recovery_notices SET next_attempt=? WHERE notice_id=?',now+7*day,row.notice_id).run();return;
  }
  const headers={Authorization:'Bearer '+env.RESEND_API_KEY};
  const url='https://api.resend.com/emails';
  if(row.email_id){
    const response=await fetch(url+'/'+encodeURIComponent(row.email_id),{headers,redirect:'manual',signal:AbortSignal.timeout(5000)});
    if(!response.ok)return;
    const email=await response.json();
    if(email.id===row.email_id && Array.isArray(email.to)&&email.to.length===1&&email.to[0].toLowerCase()===row.recipient.toLowerCase()
      &&['delivered','opened','clicked'].includes(email.last_event)){
      await query(db,`UPDATE cloud_recovery_notices SET confirmed_at=?,confirmed_by='email' WHERE notice_id=? AND confirmed_at IS NULL`,now,row.notice_id).run();
    }
    return;
  }
  // A lost API response is retried only within Resend's 24-hour idempotency guarantee.
  // Later confirmation can still be obtained by the signed-in account in the app.
  if(row.first_attempt && now-row.first_attempt>=23*3600_000)return;
  await query(db,'UPDATE cloud_recovery_notices SET first_attempt=coalesce(first_attempt,?) WHERE notice_id=?',now,row.notice_id).run();
  const date=new Date(row.recovery_until).toISOString().replace('T',' ').slice(0,16)+' UTC';
  const paid=new Date(row.paid_through).toISOString().replace('T',' ').slice(0,16)+' UTC';
  const text=`Your Draftopus Cloud paid period ended on ${paid}. Your download period runs through ${date}.

Sign in at ${env.PADDLE_COMMERCE_ORIGIN}/account and open Settings → Cloud storage. Choose “Export project and files” beside each Cloud project to download the manuscript and attachments.

Cloud copies made under these terms may be reviewed for deletion after the download period and at least seven days after confirmed notice. Open Cloud storage to see your dates. Your Lifetime license and local projects are kept.`;
  const response=await fetch(url,{method:'POST',headers:{...headers,'Content-Type':'application/json','Idempotency-Key':'cloud-recovery/'+row.notice_id},
    body:JSON.stringify({from:env.KATCHAMAK_MAIL_FROM,to:[row.recipient],subject:'Download your Draftopus Cloud projects',text}),
    redirect:'manual',signal:AbortSignal.timeout(5000)});
  if(!response.ok){
    // An explicit rejection of the first attempt created no message. A later
    // quota reset or corrected sender may retry beyond the idempotency window.
    if(!row.first_attempt&&[400,401,403,429].includes(response.status))
      await query(db,'UPDATE cloud_recovery_notices SET first_attempt=NULL WHERE notice_id=? AND first_attempt=? AND email_id IS NULL',row.notice_id,now).run();
    return;
  }
  const {id}=await response.json();
  if(typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id))
    await query(db,'UPDATE cloud_recovery_notices SET email_id=? WHERE notice_id=? AND email_id IS NULL',id,row.notice_id).run();
}
export async function maintainCloudRecoveryNotices(env,now=Date.now()){
  if(!valid(env))return;
  await discover(env,now);
  if(!env.RESEND_API_KEY||!env.KATCHAMAK_MAIL_FROM)return;
  const db=env.DB;
  const {results}=await query(db,`SELECT n.*,a.email AS current_email FROM cloud_recovery_notices n JOIN accounts a ON a.id=n.account_id
    WHERE n.environment=? AND n.confirmed_at IS NULL AND n.next_attempt<=? AND a.status NOT IN ('deleting','deleted') ORDER BY n.next_attempt LIMIT 4`,
    env.PADDLE_ENVIRONMENT,now).all();
  for(const row of results){
    const claim=await query(db,`UPDATE cloud_recovery_notices SET next_attempt=? WHERE notice_id=? AND confirmed_at IS NULL AND next_attempt<=?`,
      now+(row.email_id?6*3600_000:3600_000),row.notice_id,now).run();
    if(!claim.meta?.changes)continue;
    try{await deliver(env,row,now);}catch{console.warn('Draftopus Cloud recovery notice could not be processed.');}
  }
}

export async function notifyCloudCapacity(env,stats,now=Date.now()){
  if(!stats.warning||!env.DB||!env.RESEND_API_KEY||!env.KATCHAMAK_MAIL_FROM||!emailPattern.test(env.KATCHAMAK_ADMIN_EMAIL||''))return;
  const mode=env.PADDLE_ENVIRONMENT||'unconfigured';
  await query(env.DB,'INSERT INTO cloud_capacity_alert(environment,next_attempt) VALUES(?,0) ON CONFLICT DO NOTHING',mode).run();
  const claim=await query(env.DB,'UPDATE cloud_capacity_alert SET next_attempt=? WHERE environment=? AND next_attempt<=?',
    now+3600_000,mode,now).run();
  if(!claim.meta?.changes)return;
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,
    'Content-Type':'application/json','Idempotency-Key':'cloud-capacity/'+mode+'/'+new Date(now).toISOString().slice(0,10)},
    body:JSON.stringify({from:env.KATCHAMAK_MAIL_FROM,to:[env.KATCHAMAK_ADMIN_EMAIL],subject:'Draftopus Cloud storage capacity warning',
      text:'A storage, history, growth or project-download threshold has been reached in the '+mode+' environment. Open the Draftopus administration panel to see current readings and thresholds. Check the Supabase organization dashboard for provider billing and total bandwidth.'}),
    redirect:'manual',signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw new Error('Cloud capacity warning delivery request failed.');
  if(response.body)await response.body.cancel();
  await query(env.DB,'UPDATE cloud_capacity_alert SET next_attempt=?,delivered_to_provider_at=? WHERE environment=?',now+day,now,mode).run();
}

export async function authorizeCloudMaintenance(request,env,now=Date.now()){
  const key=env.DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN;
  const pinned=env.DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN_SHA256;
  const encoder=new TextEncoder();
  const stamp=request.headers.get('X-Draftopus-Maintenance-Time'),signature=request.headers.get('X-Draftopus-Maintenance-Signature');
  if(stamp!==null||signature!==null){
    if(request.method!=='POST'||new URL(request.url).pathname!=='/api/operations/cloud-maintenance'||
      !env.DB||typeof pinned!=='string'||!/^[a-f0-9]{64}$/.test(pinned)||!/^\d{10}$/.test(stamp??'')||
      !/^[a-f0-9]{64}$/.test(signature??'')||Math.abs(Math.floor(now/1000)-Number(stamp))>60)return false;
    const signer=await crypto.subtle.importKey('raw',encoder.encode(pinned),{name:'HMAC',hash:'SHA-256'},false,['verify']);
    const valid=await crypto.subtle.verify('HMAC',signer,Uint8Array.from(signature.match(/../g),pair=>parseInt(pair,16)),
      encoder.encode('POST\n/api/operations/cloud-maintenance\n'+stamp));
    if(!valid)return false;
    const record=await query(env.DB,`INSERT INTO cloud_maintenance_clock(job,signed_epoch) VALUES('scheduled',?)
      ON CONFLICT(job) DO UPDATE SET signed_epoch=excluded.signed_epoch WHERE excluded.signed_epoch>cloud_maintenance_clock.signed_epoch`,Number(stamp)).run();
    return record.meta?.changes===1;
  }
  const supplied=request.headers.get('Authorization');
  if(!supplied?.startsWith('Bearer ')||supplied.length<39||supplied.length>263)return false;
  let expected;
  if(pinned!==undefined){
    if(typeof pinned!=='string'||!/^([a-f0-9]{2}){32}$/.test(pinned))return false;
    expected=Uint8Array.from(pinned.match(/../g),pair=>parseInt(pair,16));
  }else{
    if(typeof key!=='string'||key.length<32||key.length>256)return false;
    expected=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(key)));
  }
  const actual=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(supplied.slice(7))));
  let difference=0;
  for(let i=0;i<expected.length;i++)difference|=expected[i]^actual[i];
  return difference===0;
}
