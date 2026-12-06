const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cleanEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : '';

export function legacyDraftopusEmails(env) {
  if (!env.DRAFTOPUS_LEGACY_EMAILS) return null;
  try {
    const list = JSON.parse(env.DRAFTOPUS_LEGACY_EMAILS);
    if (Array.isArray(list) && list.length && list.every(value => emailPattern.test(cleanEmail(value)))) {
      return new Set(list.map(cleanEmail));
    }
  } catch {
    // A malformed access list does not admit other identities.
  }
  return new Set();
}

export function legacyDraftopusAccount(request, emails) {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = cleanEmail(request.headers.get('oai-authenticated-user-email'));
  return id && email && (!emails || emails.has(email)) ? { id, email } : null;
}

export async function independentDraftopusAccount(db, issuer, user, reservedEmails, checkDeleted = false, linkExisting = false) {
  if (typeof user?.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(user.id)) return null;
  const email = cleanEmail(user.email);
  const find = () => db.prepare(`SELECT a.id,a.email FROM draftopus_identity_accounts i
    JOIN accounts a ON a.id=i.account_id WHERE i.issuer=? AND i.subject=?`).bind(issuer, user.id).first();
  const principal = account => ({...account, independent:true, ...(reservedEmails.has(cleanEmail(account.email)) ? {legacyLibrary:true} : {})});
  const account = await find();
  if (account) return principal(account);
  if (!emailPattern.test(email) || email.length > 254) return null;
  // Only the website migration path can opt in, with email ownership verified
  // server-side by Supabase getUser. Never merge ambiguous or already-linked
  // identities, suspended accounts, or deleted subjects.
  const migrateExisting = linkExisting && user.emailVerified === true;
  if (migrateExisting) {
    const at = Date.now();
    const deletedSubject = checkDeleted && Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode(issuer+'\n'+user.id))), byte=>byte.toString(16).padStart(2,'0')).join('');
    const guard = checkDeleted ? ' AND NOT EXISTS (SELECT 1 FROM account_deletions WHERE finished_at IS NOT NULL AND subject=?)' : '';
    await db.batch([
      db.prepare(`INSERT OR IGNORE INTO draftopus_identity_accounts (issuer,subject,account_id,created_at)
        SELECT ?,?,a.id,? FROM accounts a WHERE lower(trim(a.email))=? AND a.status='active'
        AND (SELECT COUNT(*) FROM accounts WHERE lower(trim(email))=?)=1
        AND NOT EXISTS (SELECT 1 FROM draftopus_identity_accounts WHERE account_id=a.id)
        AND NOT EXISTS (SELECT 1 FROM account_access WHERE lower(trim(email))=? AND status='suspended')`+guard)
        .bind(issuer,user.id,at,email,email,email,...(deletedSubject?[deletedSubject]:[])),
      db.prepare(`INSERT INTO account_audit (id,actor,target,action,detail,created_at)
        SELECT ?,account_id,account_id,'identity.website_linked','{}',? FROM draftopus_identity_accounts
        WHERE issuer=? AND subject=? AND created_at=?`).bind(crypto.randomUUID(),at,issuer,user.id,at),
    ]);
    const migrated = await find();
    if (migrated) return principal(migrated);
  }
  if (reservedEmails.has(email)) return null;

  const id = crypto.randomUUID();
  const now = Date.now();
  const tombstone = checkDeleted && Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode(issuer+'\n'+user.id))), byte=>byte.toString(16).padStart(2,'0')).join('');
  const deletedGuard = checkDeleted ? ' AND NOT EXISTS (SELECT 1 FROM account_deletions WHERE finished_at IS NOT NULL AND subject=?)' : '';
  await db.batch([
    db.prepare(`INSERT INTO accounts (id,email,created_at,last_seen) SELECT ?,?,?,?
      WHERE NOT EXISTS (SELECT 1 FROM accounts WHERE lower(trim(email))=?)
      AND NOT EXISTS (SELECT 1 FROM licenses WHERE lower(trim(email))=?)
      AND NOT EXISTS (SELECT 1 FROM account_access WHERE lower(trim(email))=?)
      AND NOT EXISTS (SELECT 1 FROM draftopus_identity_accounts WHERE issuer=? AND subject=?)`+deletedGuard)
      .bind(id, email, now, now, email, email, email, issuer, user.id,...(tombstone?[tombstone]:[])),
    db.prepare(`INSERT INTO draftopus_identity_accounts (issuer,subject,account_id,created_at)
      SELECT ?,?,id,? FROM accounts WHERE id=?`).bind(issuer, user.id, now, id),
  ]);
  const created = await find();
  return created ? principal(created) : null;
}
