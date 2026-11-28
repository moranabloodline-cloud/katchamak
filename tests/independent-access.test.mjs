import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Database } from 'bun:sqlite';
import { accountApi } from '../scripts/accounts-runtime.mjs';
import { cloudLibraryApi } from '../scripts/cloud-library-runtime.mjs';
import { independentDraftopusAccount, legacyDraftopusAccount, legacyDraftopusEmails } from '../scripts/draftopus-identities.mjs';
import { traceApiRequest } from '../scripts/request-trace.mjs';
import app from '../scripts/sites-runtime.mjs';
import { Window } from 'happy-dom';

globalThis.accountApi = accountApi;
const sql = new Database(':memory:');
for (const file of readdirSync('drizzle').filter(name => name.endsWith('.sql')).sort()) {
  for (const statement of readFileSync('drizzle/' + file, 'utf8').split('--> statement-breakpoint')) {
    if (statement.trim()) sql.exec(statement);
  }
}
const DB = {
  prepare(text) {
    let values = [];
    const command = {
      bind(...args) { values = args; return command; },
      async first() { return sql.query(text).get(...values); },
      async run() { return sql.query(text).run(...values); },
    };
    return command;
  },
  async batch(statements) { return Promise.all(statements.map(statement => statement.run())); },
};
const env = { DB, KATCHAMAK_ADMIN_EMAIL: 'owner@example.test', DRAFTOPUS_LEGACY_EMAILS: '["owner@example.test","member@example.test"]' };
const emails = legacyDraftopusEmails(env);
const now = Date.now();
sql.query('INSERT INTO accounts (id,email,created_at,last_seen) VALUES (?,?,?,?)').run('legacy-canonical', 'member@example.test', now, now);
sql.query("INSERT INTO licenses (email,plan,updated_at,updated_by) VALUES (?,'lifetime',?,?)").run('member@example.test', now, 'owner');
sql.query('INSERT INTO cloud_libraries (account_id,revision,snapshot_key) VALUES (?,?,?)').run('legacy-canonical', 7, 'original-snapshot');
const legacy = legacyDraftopusAccount(new Request('https://app.example.test', {
  headers: { 'oai-authenticated-user-id': 'legacy-canonical', 'oai-authenticated-user-email': 'member@example.test' },
}), emails);
const issuer = 'https://test-project.supabase.co';
assert.equal(await independentDraftopusAccount(DB, issuer, { id: crypto.randomUUID(), email: legacy.email }, emails), null);

const verified = { id: crypto.randomUUID(), email: 'writer@example.test' };
const signedIn = await independentDraftopusAccount(DB, issuer, verified, emails);
assert.notEqual(signedIn.id, verified.id);
assert.deepEqual(await independentDraftopusAccount(DB, issuer, verified, emails), signedIn);
assert.equal(sql.query('SELECT count(*) AS total FROM membership_purchases').get().total, 0);
assert.equal(sql.query('SELECT count(*) AS total FROM licenses').get().total, 1);

const accountRequest = new Request('https://app.example.test/api/account');
assert.equal((await (await accountApi(accountRequest, env, undefined, signedIn)).json()).license.active, false);
assert.equal((await (await accountApi(accountRequest, env, undefined, legacy)).json()).license.active, true);
const library = new Request('https://app.example.test/api/library');
assert.equal((await cloudLibraryApi(library, env, undefined, signedIn)).status, 403);

sql.query(`INSERT INTO membership_purchases
  (account_id,payment_ref,edition,status,purchased_at,amount_minor,currency,license_id)
  VALUES (?,?,'standard','paid',?,2000,'EUR',?)`).run(signedIn.id, 'paddle:txn_localtest01', now, crypto.randomUUID());
assert.deepEqual((await (await accountApi(accountRequest, env, undefined, signedIn)).json()).license, { plan: 'lifetime', active: true });
assert.equal((await cloudLibraryApi(library, env, undefined, signedIn)).status, 503, 'A verified license passes the entitlement check before storage is accessed.');
assert.equal(sql.query('SELECT snapshot_key FROM cloud_libraries WHERE account_id=?').get(legacy.id).snapshot_key, 'original-snapshot');
console.log('Independent registration, read-only gating, original account preservation and paid license activation passed.');

// Exercise the same request handler used by Sites. Only Supabase and static storage are local fixtures.
const origin = 'https://app.draftopus.com';
const appEnv = { ...env, DRAFTOPUS_AUTH_ENABLED: '1', SUPABASE_URL: issuer, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture' };
const request = (path, init) => app.fetch(new Request(new URL(path, origin), init), appEnv);
Object.assign(globalThis, {
  cloudLibraryApi, traceApiRequest, publishedRelease: async () => null, releaseAsset: async () => null,
  DEPLOY_CONFIG: { runtimeHash: 'fixture' }, SOURCE_VERSION: {}, APP_BUILD: 'a'.repeat(64),
  ASSETS: { '/index.html': btoa('private workspace fixture') },
});

const guest = await request('/');
assert.equal(guest.status, 200);
assert.match(guest.headers.get('Cache-Control'), /no-store/);
assert.match(guest.headers.get('Content-Type'), /text\/html/);
const window = new Window({ url: origin });
window.document.write(await guest.text());
const { document } = window;
assert.equal(document.documentElement.lang, 'en');
const copy = document.body.textContent;
for (const detail of [/Draftopus Lifetime/i, /€\s*20\b/, /one[- ]time/i, /Draftopus Cloud/i, /€\s*5\b/, /month/i, /tax/i]) assert.match(copy, detail);
const links = Array.from(document.querySelectorAll('a[href]'), link => new URL(link.href));
for (const path of ['/auth/sign-in', '/auth/sign-up']) assert.ok(links.some(url => url.origin === origin && url.pathname === path), path);
for (const path of ['/terms', '/privacy', '/refunds']) assert.ok(links.some(url => url.origin === 'https://draftopus.com' && [path, path + '.html'].includes(url.pathname)), path);
await window.happyDOM.close();
for (const path of ['/index.html', '/?utm_source=review']) assert.equal((await request(path)).status, 200, path);
for (const path of ['/', '/index.html']) {
  const head = await request(path, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.match(head.headers.get('Content-Type'), /text\/html/);
  assert.equal(head.body, null);
}
assert.match(await (await request('/robots.txt')).text(), /^Allow: \/$/m);
assert.equal((await request('https://legacy.example.test/')).status, 302);
assert.equal((await request('/', { method: 'POST' })).status, 303);
for (const [path, destination] of [
  ['/?settings=account', '/auth/sign-up'], ['/?_ptxn=test', '/auth/sign-up'],
  ['/demo', '/auth/sign-up?next=demo'], ['/account', '/auth/sign-up?next=account'],
  ['/checkout?offer=lifetime', '/auth/sign-up?next=membership'], ['/checkout?offer=cloud', '/auth/sign-up?next=membership'],
]) {
  const response = await request(path);
  assert.equal(response.status, 303, path);
  assert.equal(response.headers.get('Location'), destination, path);
  if (path.startsWith('/checkout')) assert.ok(response.headers.get('Set-Cookie').includes('='+path.split('=')[1]+';'));
}
for (const path of ['/api/account', '/api/library', '/api/project-cloud']) assert.equal((await request(path)).status, 401, path);

const previewUser = { id: crypto.randomUUID(), email: 'reader@example.test' };
const originalFetch = globalThis.fetch;
try {
  for (const [user, hasLicense] of [[previewUser, false], [verified, true]]) {
    const session = { access_token: 'test-access', refresh_token: 'test-refresh', expires_at: Math.floor(Date.now() / 1000) + 3600 };
    const cookie = '__Host-draftopus-auth-test-project=base64-' + Buffer.from(JSON.stringify(session)).toString('base64url');
    globalThis.fetch = async (url, init) => {
      assert.equal(String(url), issuer + '/auth/v1/user');
      assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer ' + session.access_token);
      return Response.json({ ...user, email_confirmed_at: new Date().toISOString() });
    };
    const response = await request('/', { headers: { Cookie: cookie } });
    if (hasLicense) {
      assert.equal(response.status, 200);
      assert.equal(await response.text(), 'private workspace fixture');
    } else {
      assert.equal(response.status, 303);
      assert.equal(response.headers.get('Location'), '/demo');
    }
  }
} finally { globalThis.fetch = originalFetch; }
console.log('Public offer, account actions, private routes and verified demo/workspace entry passed.');
