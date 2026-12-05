import { createClient } from '@supabase/supabase-js';
import { readForm } from './draftopus-auth-session.mjs';
import { deletionCodeDigest } from './draftopus-auth-email.mjs';
import { deletionConfigured, eraseAccountCloud, eraseAccountIdentity } from './project-cloud-runtime.mjs';
import { cancelAccountCloudBilling } from './paddle-commerce.mjs';
import {commercialPaymentExists, memberKey, protectedMember} from './administration.mjs';

const phrase = 'DELETE';
const codeLifetime = 5 * 60_000;
const drainTime = 2 * 60_000;
const q = (db, statement, ...args) => db.prepare(statement).bind(...args);
const result = (data, status = 200) => Response.json(data, {status,headers:{'Cache-Control':'private, no-store'}});
const unavailable = () => result({error:'Account deletion is temporarily unavailable. Try again or contact Draftopus support.'},503);
const checkoutPending = () => result({error:'A checkout is still open. Finish or cancel it in Membership before deleting your account.'},409);
const hash = async (value) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),
  byte=>byte.toString(16).padStart(2,'0')).join('');

export function accountDeletionEnabled(env) {
  return env.DRAFTOPUS_ACCOUNT_DELETION_ENABLED === '1' && deletionConfigured(env) && Boolean(env.BUCKET);
}

export async function accountDeletionApi(request, env, session, user, account, context) {
  if (!accountDeletionEnabled(env) || !session) return result({error:'Account deletion is unavailable here.'},404);
  if (!user || !account?.independent) return result({error:'Sign in to Draftopus first.'},401);
  if (protectedMember(env,account.id,account.email)) return result({error:'Contact support for this account.'},403);
  if (request.method !== 'POST') return result({error:'Method not allowed.'},405);
  if (request.headers.get('Origin') !== session.config.origin || request.headers.get('X-Draftopus-Account') !== account.id) {
    return result({error:'Your signed-in account has changed. Reopen this page.'},403);
  }
  const form = await readForm(request);
  const action = form?.get('action');
  if (action !== 'start' && action !== 'confirm') return result({error:'Invalid deletion request.'},400);
  const db = env.DB, now = Date.now(), accountId = account.id;
  const issuer = session.config.providerOrigin;
  try {
    const prior = await q(db,'SELECT finished_at FROM account_deletions WHERE account_id=?',accountId).first();
    if (prior) return result({accepted:true},202);
    const owner = await q(db,`SELECT a.status FROM accounts a JOIN draftopus_identity_accounts i ON i.account_id=a.id
      WHERE a.id=? AND i.issuer=? AND i.subject=? AND a.email=?`,accountId,issuer,user.id,user.email).first();
    if (!owner || owner.status!=='active') return result({error:'This account is unavailable for self-service deletion.'},403);
    if (form.get('confirmation') !== phrase) return result({error:'Type DELETE to confirm.'},400);

    // Reauthentication does not change the cookies or active identity of this browser.
    const auth = createClient(issuer,session.config.publishableKey,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    }).auth;
    if (action === 'start') {
      if (!await cancelAccountCloudBilling(env,accountId,true)) return checkoutPending();
      await eraseAccountIdentity(env,issuer);
      const challenge = crypto.randomUUID();
      const reserved = await q(db,`INSERT INTO account_deletion_challenges(account_id,challenge,expires) VALUES(?,?,?)
        ON CONFLICT(account_id) DO UPDATE SET challenge=excluded.challenge,expires=excluded.expires,attempts=0,code_digest=NULL
        WHERE account_deletion_challenges.expires <= ?`,accountId,challenge,now+codeLifetime,now+codeLifetime-60_000).run();
      if (!reserved.meta.changes) return result({error:'Wait one minute before requesting another code.'},429);
      const {error} = await auth.signInWithOtp({email:user.email,options:{
        shouldCreateUser:false,emailRedirectTo:session.config.origin+'/auth/callback?next=account',
      }});
      if (error) {
        await q(db,'DELETE FROM account_deletion_challenges WHERE account_id=? AND challenge=?',accountId,challenge).run();
        return error.status===429 ? result({error:'Wait a minute and request another code.'},429) : unavailable();
      }
      return result({challenge});
    }
    const challenge = form.get('challenge'), token = form.get('code')?.trim();
    if (!/^[a-f0-9-]{36}$/.test(challenge || '') || !/^\d{6,10}$/.test(token || '')) {
      return result({error:'Enter the one-time code sent to your email.'},400);
    }
    const attempt = await q(db,`UPDATE account_deletion_challenges SET attempts=attempts+1
      WHERE account_id=? AND challenge=? AND expires>? AND attempts<5`,accountId,challenge,now).run();
    if (!attempt.meta.changes) return result({error:'This code expired or reached its attempt limit. Request another code.'},403);
    const digest = await deletionCodeDigest(env,challenge,token);
    const emailProof = await q(db,`SELECT 1 FROM account_deletion_challenges WHERE account_id=? AND challenge=? AND code_digest=?`,
      accountId,challenge,digest).first();
    if (!emailProof) return result({error:'This code could not be verified. Try again or request a new one.'},403);
    if (!await cancelAccountCloudBilling(env,accountId,true)) return checkoutPending();
    const {data,error} = await auth.verifyOtp({email:user.email,token,type:'email'});
    if (error || !data?.session || data.user?.id!==user.id || data.user?.email?.toLowerCase()!==user.email) {
      return result({error:'This code could not be verified. Try again or request a new one.'},403);
    }
    const [locked] = await db.batch([
      q(db,`UPDATE accounts SET status='deleting' WHERE id=? AND status='active'
        AND EXISTS (SELECT 1 FROM account_deletion_challenges WHERE account_id=? AND challenge=? AND expires>?)
        AND NOT EXISTS (SELECT 1 FROM commerce_orders WHERE account_id=? AND state IN ('creating','pending','review'))
        AND NOT EXISTS (SELECT 1 FROM paddle_checkouts WHERE account_id=?)`,accountId,accountId,challenge,Date.now(),accountId,accountId),
      q(db,`INSERT INTO account_deletions(account_id,issuer,subject,next_attempt)
        SELECT id,?,?,? FROM accounts WHERE id=? AND status='deleting' ON CONFLICT(account_id) DO NOTHING`,issuer,user.id,now,accountId),
      q(db,`DELETE FROM account_deletion_challenges WHERE account_id=? AND EXISTS
        (SELECT 1 FROM account_deletions WHERE account_id=?)`,accountId,accountId),
    ]);
    if (!locked.meta.changes && !(await q(db,'SELECT 1 FROM account_deletions WHERE account_id=?',accountId).first())) return checkoutPending();
    context?.waitUntil(maintainAccountDeletions(env,accountId).catch(()=>console.error('Account deletion will retry.')));
    try { await session.signOut(); } catch { /* Browser cookies are cleared by signOut. */ }
    return result({accepted:true},202);
  } catch {
    return unavailable();
  }
}

export async function maintainAccountDeletions(env, onlyAccount = null) {
  if (!deletionConfigured(env) || !env.BUCKET) return;
  const db=env.DB, now=Date.now();
  const {results}=await q(db,`SELECT d.*,a.email,b.actor_id AS admin_actor FROM account_deletions d
    JOIN accounts a ON a.id=d.account_id LEFT JOIN admin_account_deletions b ON b.account_id=d.account_id
    WHERE a.status='deleting' AND d.finished_at IS NULL AND d.next_attempt<=? AND (? IS NULL OR a.id=?) ORDER BY d.next_attempt LIMIT 4`,
  now,onlyAccount,onlyAccount).all();
  const attempts=await Promise.allSettled(results.map(async job=>{
    const id=job.account_id;
    const leased=await q(db,'UPDATE account_deletions SET next_attempt=? WHERE account_id=? AND next_attempt=? AND finished_at IS NULL',
      Date.now()+5*60_000,id,job.next_attempt).run();
    if (!leased.meta.changes) return;
    if (protectedMember(env,id,job.email,job.admin_actor)) throw new Error('The owner account is protected.');
    if(job.admin_actor && await q(db,`SELECT 1 FROM accounts a WHERE a.id=? AND ${commercialPaymentExists('a.id')}`,id).first())
      throw new Error('A commercial payment requires review before cleanup.');
    if (!job.prepared_at) {
      if (!await cancelAccountCloudBilling(env,id)) throw new Error('Checkout not settled.');
      await eraseAccountCloud(env,id,true);
      await q(db,'UPDATE account_deletions SET prepared_at=?,next_attempt=? WHERE account_id=?',
        Date.now(),Date.now()+drainTime,id).run();
      return;
    }
    let cloudCleared = false;
    for (let batch=0; batch<4 && !cloudCleared; batch++) cloudCleared = await eraseAccountCloud(env,id,false);
    if (!cloudCleared) {
      await q(db,'UPDATE account_deletions SET next_attempt=? WHERE account_id=?',Date.now(),id).run();
      return;
    }
    const prefix='accounts/'+await hash(id)+'/';
    const page=await env.BUCKET.list({prefix,limit:1000});
    if (page.objects.length) {
      if (page.objects.some(object=>!object.key.startsWith(prefix))) throw new Error('Unexpected object ownership.');
      await env.BUCKET.delete(page.objects.map(object=>object.key));
      await q(db,'UPDATE account_deletions SET next_attempt=? WHERE account_id=?',Date.now(),id).run();
      return;
    }
    if (page.truncated) throw new Error('Incomplete object listing.');
    if(job.issuer||job.subject)await eraseAccountIdentity(env,job.issuer,job.subject);
    else if(!job.admin_actor)throw new Error('The deletion has no verified identity.');
    const tombstone=await hash(job.issuer&&job.subject?job.issuer+'\n'+job.subject:'sites\n'+id);
    await db.batch([
      ...['ai_requests','ai_connections','project_api_keys','cloud_libraries','account_demos','cloud_recovery_notices',
        'commerce_request_limits','draftopus_identity_accounts'].map(table=>q(db,'DELETE FROM '+table+' WHERE account_id=?',id)),
      q(db,'DELETE FROM account_access WHERE email=?',job.email),
      q(db,'DELETE FROM licenses WHERE email=?',job.email),
      q(db,'DELETE FROM admin_mail_sends WHERE email=?',job.email),
      q(db,'DELETE FROM admin_test_accounts WHERE target_key IN (?,?)',memberKey(id,job.email),memberKey(null,job.email)),
      ...(job.admin_actor ? [
        q(db,`INSERT INTO account_audit(id,actor,target,action,detail,created_at) VALUES(?,?,?,'account.deleted',?,?)`,
          crypto.randomUUID(),job.admin_actor,id,JSON.stringify({kind:'registered'}),Date.now()),
      ] : [
        q(db,'DELETE FROM account_audit WHERE actor IN (?,?) OR target IN (?,?)',id,job.email,id,job.email),
      ]),
      // The anonymized account key preserves payment foreign keys and refund processing.
      q(db,"UPDATE accounts SET status='deleted',email=?,display_name='',avatar='',preferences='{}',last_seen=0 WHERE id=?",
        'deleted-'+id+'@invalid',id),
      q(db,"UPDATE account_deletions SET subject=?,issuer='',finished_at=? WHERE account_id=?",tombstone,Date.now(),id),
    ]);
  }));
  // Sweep uploads that reached Storage after the bounded in-flight drain.
  if (onlyAccount===null) await eraseAccountCloud(env,null,false);
  if (attempts.some(attempt=>attempt.status==='rejected')) throw new Error('Account deletion needs retry.');
}
