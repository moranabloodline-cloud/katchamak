import {legacyDraftopusEmails} from './draftopus-identities.mjs';
import {commerceReceiptRows, commerceReceiptGrantsAccess} from './paddle-commerce.mjs';
import {cloudQuotaBytes,deletionConfigured} from './project-cloud-runtime.mjs';

export const normalizeMemberEmail = value => typeof value==='string' ? value.trim().toLowerCase() : '';
export const validMemberEmail = email => email.length<=254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);
export const memberKey = (id,email) => id ? 'account:'+id : 'invite:'+email;
export const protectedMember = (env,id,email,actor=null) =>
  normalizeMemberEmail(email)===normalizeMemberEmail(env.KATCHAMAK_ADMIN_EMAIL) ||
  Boolean(id && (id===actor || id===env.DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID));

export const commercialPaymentExists = account => `(EXISTS (SELECT 1 FROM membership_purchases m WHERE m.account_id=${account})
  OR EXISTS (SELECT 1 FROM commerce_orders o JOIN commerce_receipts r ON r.order_id=o.id AND r.environment=o.environment
    WHERE o.account_id=${account} AND o.environment='live'))`;

export async function importSitesInvitations(q,env,actor,now) {
  let invitations;
  try {invitations=JSON.parse(env.KATCHAMAK_INVITED_USERS||'[]');}
  catch {return;}
  if(!Array.isArray(invitations))return;
  const imported=new Map();
  for(const item of invitations.slice(0,1000)){
    const email=normalizeMemberEmail(item?.email);
    if(validMemberEmail(email))imported.set(email,{email,name:typeof item.name==='string'?item.name.slice(0,100):''});
  }
  if(!imported.size)return;
  await q(`INSERT INTO account_access(email,display_name,status,source,created_at,updated_at,updated_by)
    SELECT json_extract(i.value,'$.email'),json_extract(i.value,'$.name'),'active','sites',?,?,?
    FROM json_each(?) i WHERE NOT EXISTS (
      SELECT 1 FROM site_invitation_suppressions s WHERE s.email=json_extract(i.value,'$.email')
    ) ON CONFLICT(email) DO UPDATE SET display_name=excluded.display_name,source='sites'
    WHERE account_access.display_name<>excluded.display_name OR account_access.source<>'sites'`,
    now,now,actor,JSON.stringify([...imported.values()])).run();
}

// The same receipt and adjustment rules power member billing and this registry.
// No billing-provider or Cloud-content requests are made while querying members.
const memberFacts = `WITH parameters(now,owner_email,owner_id,billing_environment,legacy_emails,only_email,only_id) AS (
  VALUES (?,?,?,?,?,?,?)
), pending_emails AS (
  SELECT email FROM licenses UNION SELECT email FROM account_access
), directory AS (
  SELECT a.id,a.email,COALESCE(NULLIF(a.display_name,''),x.display_name,'') AS display_name,
    CASE WHEN a.status='deleting' THEN 'deleting'
         WHEN a.status='suspended' OR x.status='suspended' THEN 'suspended' ELSE a.status END AS status,
    a.created_at AS entry_at,a.created_at AS registered_at,a.last_seen,COALESCE(x.source,'account') AS source
  FROM accounts a LEFT JOIN account_access x ON x.email=a.email CROSS JOIN parameters p
  WHERE a.status<>'deleted' AND (p.only_email IS NULL OR a.email=p.only_email)
    AND (p.only_id IS NULL OR a.id=p.only_id)
  UNION ALL
  SELECT NULL,e.email,COALESCE(x.display_name,''),CASE WHEN x.status='suspended' THEN 'suspended' ELSE 'pending' END,
    COALESCE(x.created_at,l.updated_at),NULL,NULL,COALESCE(x.source,'license')
  FROM pending_emails e LEFT JOIN account_access x ON x.email=e.email LEFT JOIN licenses l ON l.email=e.email
  CROSS JOIN parameters p
  WHERE p.only_id IS NULL AND (p.only_email IS NULL OR e.email=p.only_email)
    AND NOT EXISTS (SELECT 1 FROM accounts a WHERE a.email=e.email AND a.status<>'deleted')
), receipts AS (
  SELECT r.*,${commerceReceiptGrantsAccess} AS entitled
  FROM (${commerceReceiptRows}) r CROSS JOIN parameters p
  WHERE r.environment=p.billing_environment AND EXISTS (SELECT 1 FROM directory d WHERE d.id=r.account_id)
), lifetime_receipts AS (
  SELECT *,ROW_NUMBER() OVER(PARTITION BY account_id ORDER BY entitled DESC,paid_at DESC,transaction_id) AS rank
  FROM receipts WHERE offer='lifetime'
), cloud_periods AS (
  SELECT r.order_id,MAX(r.period_end) AS paid_through,
    MAX(CASE WHEN r.live_test=0 THEN r.period_end END) AS commercial_through
  FROM receipts r CROSS JOIN parameters p
  WHERE r.offer='cloud' AND r.entitled AND r.period_start<=p.now GROUP BY r.order_id
), cloud_subscriptions AS (
  SELECT o.account_id,s.status,s.scheduled_action,s.scheduled_at,s.ended_at,c.paid_through,c.commercial_through,
    ROW_NUMBER() OVER(PARTITION BY o.account_id ORDER BY (s.status IN ('active','past_due','paused')) DESC,o.created_at DESC,o.id) AS rank
  FROM commerce_subscriptions s JOIN commerce_orders o ON o.id=s.order_id AND o.environment=s.environment
  LEFT JOIN cloud_periods c ON c.order_id=o.id CROSS JOIN parameters p
  WHERE o.environment=p.billing_environment AND EXISTS (SELECT 1 FROM directory d WHERE d.id=o.account_id)
), facts AS (
  SELECT d.*, l.plan AS assigned_plan,l.expires_at AS assigned_expires_at,
    COALESCE(l.plan IN ('lifetime','timed') AND (l.expires_at IS NULL OR l.expires_at>p.now),0) AS grant_active,
    COALESCE(d.email=p.owner_email OR d.id=p.owner_id,0) AS protected_owner,
    COALESCE(d.id=p.owner_id AND d.email=p.owner_email,0) AS owner_cloud,
    EXISTS (SELECT 1 FROM admin_test_accounts t WHERE t.target_key IN ('account:'||d.id,'invite:'||d.email)) AS test_account,
    COALESCE(d.id IS NOT NULL AND l.plan IS NULL AND NOT EXISTS (
      SELECT 1 FROM draftopus_identity_accounts i WHERE i.account_id=d.id
    ) AND EXISTS (SELECT 1 FROM json_each(p.legacy_emails) j WHERE j.value=d.email),0) AS legacy_access,
    COALESCE(m.status='paid' AND m.payment_ref GLOB 'paddle:txn_*' AND length(m.license_id)>0,0) AS historical_entitled,
    m.status AS historical_purchase_status,m.amount_minor AS historical_amount,m.purchased_at AS historical_date,
    m.currency AS historical_currency,m.license_id AS historical_license,
    h.entitled AS lifetime_entitled,h.live_test AS lifetime_test,h.amount_minor AS lifetime_amount,
    h.paid_at AS lifetime_date,h.currency AS lifetime_currency,h.purchase_id AS lifetime_license,
    s.status AS subscription_status,s.paid_through,
    CASE WHEN s.scheduled_action='cancel' THEN s.scheduled_at END AS scheduled_cancel_at,
    COALESCE(s.paid_through>p.now AND s.status IN ('active','past_due') AND (s.ended_at IS NULL OR s.ended_at>p.now)
      AND (s.scheduled_action IS NOT 'cancel' OR s.scheduled_at IS NULL OR s.scheduled_at>p.now),0) AS cloud_active,
    COALESCE(s.commercial_through>p.now,0) AS cloud_commercial,
    EXISTS (SELECT 1 FROM accounts a WHERE a.email=d.email AND a.id<>d.id AND a.status<>'deleted') AS shared_email,
    ${commercialPaymentExists('d.id')} AS payment_history,
    EXISTS (SELECT 1 FROM commerce_orders o WHERE o.account_id=d.id AND o.state IN ('creating','pending','review'))
      OR EXISTS (SELECT 1 FROM paddle_checkouts b WHERE b.account_id=d.id) AS checkout_pending
  FROM directory d LEFT JOIN licenses l ON l.email=d.email
  LEFT JOIN membership_purchases m ON m.account_id=d.id
  LEFT JOIN lifetime_receipts h ON h.account_id=d.id AND h.rank=1
  LEFT JOIN cloud_subscriptions s ON s.account_id=d.id AND s.rank=1
  CROSS JOIN parameters p
), members AS (
  SELECT *, (protected_owner OR legacy_access OR grant_active OR historical_entitled OR COALESCE(lifetime_entitled,0)) AS license_active,
    (NOT protected_owner AND NOT test_account AND (historical_entitled OR COALESCE(lifetime_entitled AND NOT lifetime_test,0)
      OR cloud_active AND cloud_commercial)) AS paying,
    (NOT protected_owner AND cloud_active) AS cloud_subscriber
  FROM facts
)`;

function factsQuery(q,env,now,sql,values=[],target={}) {
  const billingEnvironment=env.PADDLE_ENVIRONMENT==='sandbox'?'sandbox':'live';
  return q(memberFacts+' '+sql,now,normalizeMemberEmail(env.KATCHAMAK_ADMIN_EMAIL),
    env.DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID||'',billingEnvironment,JSON.stringify([...(legacyDraftopusEmails(env)||[])]),
    target.email??null,target.id??null,...values);
}
export const adminPageSize=25;
export const adminOffset = url => Math.max(0,Math.min(1_000_000,Math.floor(Number(url.searchParams.get('offset'))) || 0));
export const adminSearch = url => (url.searchParams.get('search')??'').trim().toLowerCase().slice(0,254);
const filters = {
  all:'1', paid:"paying AND status<>'deleting'", granted:"assigned_plan IN ('lifetime','timed') AND status<>'deleting'",
  pending:"id IS NULL AND status='pending'", suspended:"status='suspended'", test:'test_account',
};
const sorts = {
  recent:'entry_at DESC', oldest:'entry_at', name:"COALESCE(NULLIF(display_name,''),email) COLLATE NOCASE",
  email:'email COLLATE NOCASE', activity:'last_seen DESC',
};

export function adminDeletionBlock(row,env,actor) {
  if(protectedMember(env,row.id,row.email,actor))return 'The owner account is protected.';
  if(row.status==='deleting')return 'Deletion is already in progress.';
  if(row.shared_email)return 'More than one account uses this email. Resolve their ownership before deleting.';
  if(row.payment_history)return 'This account has commercial payment records. Use the customer support process.';
  if(row.checkout_pending)return 'Resolve the open or unverified checkout before deleting this account.';
  if(!/^dad_[a-f0-9]{64}$/.test(env.DRAFTOPUS_ACCOUNT_DELETE_KEY||'')||!env.RESEND_API_KEY||!env.KATCHAMAK_MAIL_FROM||
     row.id&&(!deletionConfigured(env)||!env.BUCKET))return 'Secure account deletion is unavailable in this environment.';
  return null;
}

function displayMember(row,env,actor) {
  const owner=protectedMember(env,row.id,row.email,actor);
  const editable=!owner&&row.status!=='deleting'&&!row.shared_email;
  const lifetime=row.lifetime_entitled||row.historical_entitled;
  const currentPurchase=!!row.lifetime_entitled||!row.historical_entitled&&row.lifetime_date!=null;
  const purchase=currentPurchase?{date:row.lifetime_date,amountMinor:row.lifetime_amount,currency:row.lifetime_currency,
    licenseId:row.lifetime_license,test:!!row.lifetime_test}
    :row.historical_date!=null?{date:row.historical_date,amountMinor:row.historical_amount,currency:row.historical_currency,
      licenseId:row.historical_license,test:false}:null;
  const source=owner?'owner':lifetime?(row.lifetime_entitled&&row.lifetime_test?'test-purchase':'purchase')
    :row.grant_active||row.assigned_plan?'grant':row.legacy_access?'legacy':purchase?'purchase':null;
  const plan=owner||lifetime?'lifetime':row.assigned_plan??(row.legacy_access?'granted':purchase?'lifetime':null);
  const licenseStatus=row.license_active?'active':row.assigned_plan==='none'?'revoked':row.assigned_plan?'expired':purchase?'refunded':null;
  const deleteBlock=adminDeletionBlock(row,env,actor);
  return {
    id:row.id,email:row.email,displayName:row.display_name,status:row.status,source:row.source,
    registeredAt:row.registered_at,lastActivityAt:row.last_seen,
    owner,test:!!row.test_account,
    license:{plan,status:licenseStatus,source,expiresAt:source==='grant'?row.assigned_expires_at:null,
      grant:row.assigned_plan,grantExpiresAt:row.assigned_expires_at},
    purchase,
    cloud:{status:row.owner_cloud?'owner':row.subscription_status??'none',active:!!(row.owner_cloud||row.cloud_active),
      paidThrough:row.paid_through,scheduledCancelAt:row.scheduled_cancel_at,quotaBytes:cloudQuotaBytes},
    actions:{manage:editable,suspend:editable,revoke:editable&&!!row.assigned_plan&&row.assigned_plan!=='none',
      send:editable&&!!row.grant_active&&row.status!=='suspended',test:editable,delete:!deleteBlock},
    deleteBlock,
  };
}

export async function readAdminMembers(q,env,actor,now,url) {
  const filter=url.searchParams.get('filter')??'all',sort=url.searchParams.get('sort')??'recent';
  const query=adminSearch(url);
  const offset=adminOffset(url);
  const {results}=await factsQuery(q,env,now,`SELECT * FROM members WHERE (${Object.hasOwn(filters,filter)?filters[filter]:filters.all})
    AND (instr(lower(email),?)>0 OR instr(lower(display_name),?)>0)
    ORDER BY ${Object.hasOwn(sorts,sort)?sorts[sort]:sorts.recent},email,id LIMIT ? OFFSET ?`,
    [query,query,adminPageSize+1,offset]).all();
  return {members:results.slice(0,adminPageSize).map(row=>displayMember(row,env,actor)),hasMore:results.length>adminPageSize,offset,pageSize:adminPageSize};
}

export async function getAdminMember(q,env,now,target) {
  return factsQuery(q,env,now,'SELECT * FROM members ORDER BY (id IS NULL),entry_at DESC,id LIMIT 1',[],target).first();
}
export async function readAdminMember(q,env,actor,now,target) {
  const row=await getAdminMember(q,env,now,target);
  return row ? displayMember(row,env,actor) : null;
}

export async function readAdminOverview(q,env,now) {
  const stats=await factsQuery(q,env,now,`SELECT
    COUNT(*) FILTER(WHERE id IS NOT NULL) AS registeredMembers,
    COUNT(*) FILTER(WHERE license_active) AS activeLicenses,
    COUNT(*) FILTER(WHERE paying) AS payingCustomers,
    COUNT(*) FILTER(WHERE assigned_plan IN ('lifetime','timed') AND grant_active AND NOT protected_owner) AS grantedLicenses,
    COUNT(*) FILTER(WHERE cloud_subscriber) AS cloudSubscribers,
    COUNT(*) FILTER(WHERE id IS NULL) AS awaitingFirstSignIn,
    COUNT(*) FILTER(WHERE last_seen>=?) AS activeInLastSevenDays,
    COUNT(*) FILTER(WHERE test_account) AS testAccounts
    FROM members WHERE status<>'deleting'`, [now-7*86_400_000]).first();
  const {results:events}=await q('SELECT * FROM account_audit ORDER BY created_at DESC,id DESC LIMIT 5').all();
  return {stats,events};
}

export async function readAdminActivity(q,url) {
  const search=adminSearch(url),action=(url.searchParams.get('action')??'').slice(0,100),offset=adminOffset(url);
  const [{results:events},{results:actions}]=await Promise.all([
    q(`SELECT * FROM account_audit WHERE (?='' OR action=?)
      AND (instr(lower(action),?)>0 OR instr(lower(target),?)>0 OR instr(lower(actor),?)>0 OR instr(lower(detail),?)>0)
      ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`,action,action,search,search,search,search,adminPageSize+1,offset).all(),
    q('SELECT DISTINCT action FROM account_audit ORDER BY action').all(),
  ]);
  return {events:events.slice(0,adminPageSize),actions:actions.map(row=>row.action),hasMore:events.length>adminPageSize,offset,pageSize:adminPageSize};
}
