import {deletionCodeDigest} from './draftopus-auth-email.mjs';
import {maintainAccountDeletions} from './account-deletion.mjs';
import {eraseAccountIdentity} from './project-cloud-runtime.mjs';
import {cancelAccountCloudBilling} from './paddle-commerce.mjs';
import {adminDeletionBlock, commercialPaymentExists, getAdminMember, memberKey, normalizeMemberEmail, validMemberEmail} from './administration.mjs';
import {measuredBatch} from './request-trace.mjs';

const codeLifetime=5*60_000;
const unavailable='Account deletion is temporarily unavailable. Try again or use Draftopus support.';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const reject=(error,status=400)=>reply({error},status);

async function sendAdminCode(env,email,challenge,code) {
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'draftopus-admin-deletion-'+challenge},
    body:JSON.stringify({from:env.KATCHAMAK_MAIL_FROM,to:[email],subject:'Confirm administrator account deletion',
      text:'Your one-time Draftopus administrator verification code is '+code+
        '. It expires in five minutes and verifies only the deletion you just requested. If you did not request it, ignore this email.'}),
  });
  if(!response.ok||typeof (await response.json().catch(()=>null))?.id!=='string')throw new Error('Verification email unavailable.');
}

// Check the target and financial locks again inside the same transaction that claims
// the proof. A sign-in, new checkout or concurrent confirmation cannot change its scope.
const registeredEligible=`EXISTS (SELECT 1 FROM accounts a WHERE a.id=? AND a.email=? AND a.status IN ('active','suspended')
  AND NOT EXISTS (SELECT 1 FROM accounts b WHERE b.email=a.email AND b.id<>a.id AND b.status<>'deleted')
  AND NOT ${commercialPaymentExists('a.id')}
  AND NOT EXISTS (SELECT 1 FROM commerce_orders o WHERE o.account_id=a.id AND o.state IN ('creating','pending','review'))
  AND NOT EXISTS (SELECT 1 FROM paddle_checkouts o WHERE o.account_id=a.id))`;
const invitationEligible=`NOT EXISTS (SELECT 1 FROM accounts a WHERE a.email=? AND a.status<>'deleted')
  AND (EXISTS (SELECT 1 FROM licenses l WHERE l.email=?) OR EXISTS (SELECT 1 FROM account_access x WHERE x.email=?))`;

async function confirmDeletion({env,q,actor,target,key,challenge,digest,identity,measure}) {
  const claim=crypto.randomUUID(), now=Date.now();
  const matched=`EXISTS (SELECT 1 FROM admin_deletion_challenges c WHERE c.actor_id=? AND c.claim=?)`;
  const proof=[actor,claim];
  const statements=[
    q(`UPDATE admin_deletion_challenges SET claim=? WHERE actor_id=? AND target_key=? AND challenge=? AND code_digest=?
      AND expires>? AND attempts BETWEEN 1 AND 5 AND claim IS NULL AND (${target.id?registeredEligible:invitationEligible})`,
    claim,actor,key,challenge,digest,now,...(target.id?[target.id,target.email]:[target.email,target.email,target.email])),
    q(`INSERT INTO site_invitation_suppressions(email,suppressed_at) SELECT ?,? WHERE ${matched}
      ON CONFLICT(email) DO NOTHING`,target.email,now,...proof),
  ];
  if(target.id)statements.push(
    q(`UPDATE accounts SET status='deleting' WHERE id=? AND ${matched}`,target.id,...proof),
    q(`INSERT INTO account_deletions(account_id,issuer,subject,next_attempt)
      SELECT ?,?,?,? WHERE ${matched}`,target.id,identity?.issuer??'',identity?.subject??'',now,...proof),
    q(`INSERT INTO admin_account_deletions(account_id,actor_id) SELECT ?,? WHERE ${matched}`,target.id,actor,...proof),
  );
  else statements.push(
    q(`DELETE FROM account_access WHERE email=? AND ${matched}`,target.email,...proof),
    q(`DELETE FROM licenses WHERE email=? AND ${matched}`,target.email,...proof),
    q(`DELETE FROM admin_test_accounts WHERE target_key=? AND ${matched}`,key,...proof),
  );
  statements.push(
    q(`INSERT INTO account_audit(id,actor,target,action,detail,created_at) SELECT ?,?,?,?,?,? WHERE ${matched}`,
      crypto.randomUUID(),actor,target.id??target.email,target.id?'account.deletion_queued':'invitation.deleted',
      JSON.stringify({kind:target.id?'registered':'invitation'}),now,...proof),
    q('DELETE FROM admin_deletion_challenges WHERE actor_id=? AND claim=?',...proof),
  );
  const [claimed]=await measuredBatch(env.DB,statements,measure);
  return claimed.meta?.changes===1;
}

export async function adminDeleteAccount(request,env,q,actor,email,body,context,measure) {
  // Both the verified application session and fresh proof sent to the configured
  // owner mailbox are required. The regular Sites sign-in itself is untouched.
  if(request.headers.get('X-Draftopus-Account')!==actor ||
    email!==normalizeMemberEmail(env.KATCHAMAK_ADMIN_EMAIL))return reject('Your administrator session changed.',403);
  if(!['start','confirm'].includes(body.action)||body.confirmation!=='DELETE')return reject('Type DELETE to confirm.');
  const targetEmail=normalizeMemberEmail(body.email), targetId=body.id??null;
  if(!validMemberEmail(targetEmail)||targetId!==null&&(typeof targetId!=='string'||!targetId.length||targetId.length>256))
    return reject('Choose a valid member.');
  const now=Date.now();
  try {
    const target=await getAdminMember(q,env,now,{email:targetEmail,id:targetId});
    if(!target||target.id!==targetId)return reject('This member changed. Reopen their account details.',409);
    const blocked=adminDeletionBlock(target,env,actor);
    if(blocked)return reject(blocked,409);
    const key=memberKey(target.id,target.email);
    let identity=null;
    if(target.id){
      const {results}=await q('SELECT issuer,subject FROM draftopus_identity_accounts WHERE account_id=? LIMIT 2',target.id).all();
      if(results.length>1)return reject('The account sign-in identity could not be verified.',409);
      identity=results[0]??null;
      if(identity&&(identity.issuer!==env.SUPABASE_URL||!(/^[a-f0-9-]{36}$/i.test(identity.subject))))return reject('The account sign-in identity could not be verified.',409);
    }
    if(body.action==='start'){
      if(target.id){
        if(!await cancelAccountCloudBilling(env,target.id,true))return reject('Resolve the open checkout before deleting this account.',409);
        await eraseAccountIdentity(env,env.SUPABASE_URL);
      }
      const challenge=crypto.randomUUID();
      const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%100_000_000).padStart(8,'0');
      const digest=await deletionCodeDigest(env,challenge,code);
      const saved=await q(`INSERT INTO admin_deletion_challenges(actor_id,target_key,challenge,code_digest,expires) VALUES(?,?,?,?,?)
        ON CONFLICT(actor_id) DO UPDATE SET target_key=excluded.target_key,challenge=excluded.challenge,
        code_digest=excluded.code_digest,expires=excluded.expires,attempts=0,claim=NULL
        WHERE admin_deletion_challenges.expires<=?`,actor,key,challenge,digest,now+codeLifetime,now+codeLifetime-60_000).run();
      if(!saved.meta?.changes)return reject('Wait one minute before requesting another code.',429);
      await sendAdminCode(env,email,challenge,code);
      return reply({challenge});
    }
    const {challenge,code}=body;
    if(typeof challenge!=='string'||!/^[a-f0-9-]{36}$/.test(challenge)||typeof code!=='string'||!/^\d{8}$/.test(code))
      return reject('Enter the eight-digit code sent to your administrator email.');
    const attempt=await q(`UPDATE admin_deletion_challenges SET attempts=attempts+1 WHERE actor_id=? AND target_key=?
      AND challenge=? AND claim IS NULL AND expires>? AND attempts<5`,actor,key,challenge,now).run();
    if(!attempt.meta?.changes)return reject('This code expired or reached its attempt limit. Request another code.',403);
    const digest=await deletionCodeDigest(env,challenge,code);
    if(!await q('SELECT 1 FROM admin_deletion_challenges WHERE actor_id=? AND challenge=? AND code_digest=?',actor,challenge,digest).first())
      return reject('This code could not be verified.',403);
    if(target.id&&!await cancelAccountCloudBilling(env,target.id,true))return reject('Resolve the open checkout before deleting this account.',409);
    if(!await confirmDeletion({env,q,actor,target,key,challenge,digest,identity,measure}))return reject('The member or verification request changed. Reopen their account details.',409);
    if(target.id)context?.waitUntil(maintainAccountDeletions(env,target.id).catch(()=>console.error('Account deletion will retry.')));
    return reply({accepted:true,queued:!!target.id},202);
  } catch {
    return reject(unavailable,503);
  }
}
