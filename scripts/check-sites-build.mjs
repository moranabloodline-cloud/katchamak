import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import { previousStaticAssets } from "./package-sites.mjs";
import { sourceVersion } from "./source-version.mjs";

const expected = sourceVersion();
assert.equal(expected.dirty, false, "Commit application inputs before preparing a release.");
const source = readFileSync("dist/server/index.js", "utf8");
const { default: app } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const version = await (await app.fetch(new Request("https://kachamak.invalid/api/app-version"))).json();
assert.equal(version.sourceCommit, expected.sourceCommit, "The package must match the GitHub source commit.");
assert.equal(version.sourceTree, expected.sourceTree, "The package must match all current application inputs.");
assert.equal(version.dirty, false);
const snapshot = await (await app.fetch(new Request("https://kachamak.invalid/app-version.json"))).json();
assert.deepEqual(snapshot, expected);
const packageAssets = JSON.parse(source.slice("const ASSETS=".length, source.indexOf(";\nconst APP_BUILD=")));
const script = Object.keys(packageAssets).find(file => file.startsWith("/_next/static/") && file.endsWith(".js"));
assert.ok(script);
const staticEnv = { BUCKET: { get() { throw new Error("Bundled static assets should not contact release storage"); } } };
for (const file of [script, "/draftopus-logo-small.webp", "/draftopus-canvas-mobile.webp", "/draftopus-canvas-preview.webp"]) {
  const url = new URL(file, "https://kachamak.invalid");
  const headers = { "oai-authenticated-user-id": "release-test" };
  const response = await app.fetch(new Request(url, { headers }), staticEnv);
  assert.equal(response.status, 200, file);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from(packageAssets[file], "base64"), file);
  const head = await app.fetch(new Request(url, { method: "HEAD", headers }), staticEnv);
  assert.equal(head.status, 200, file);
  assert.equal(await head.text(), "", file);
  assert.match(head.headers.get("Cache-Control"), /^public, max-age=/);
}
const expectedStaticAssets = {};
const previousWorkers = (process.env.KATCHAMAK_PREVIOUS_SITES_WORKER ?? '').split(path.delimiter).filter(Boolean);
if (previousWorkers.length) {
  for (const workerPath of previousWorkers) {
    Object.assign(expectedStaticAssets, await previousStaticAssets(workerPath, {...expectedStaticAssets, ...packageAssets}));
  }
  for (const [asset, base64] of Object.entries(expectedStaticAssets)) {
    const response = await app.fetch(new Request(new URL(asset, 'https://kachamak.invalid'), { headers: { 'oai-authenticated-user-id': 'release-test' } }));
    assert.equal(response.status, 200, 'Previous Sites asset remains available: ' + asset);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from(base64, 'base64'), asset);
    assert.match(response.headers.get('Cache-Control'), /immutable/);
  }
  console.log('Verified retained Sites static assets: ' + Object.keys(expectedStaticAssets).length);
}
const anonymous = await app.fetch(new Request("https://kachamak.invalid/"));
assert.equal(anonymous.status, 302);
const root = await app.fetch(new Request("https://kachamak.invalid/", { headers: { "oai-authenticated-user-id": "release-test" } }));
assert.equal(root.status, 200);
assert.doesNotMatch(await root.text(), /data-library-owner/);
const tool = await (await app.fetch(new Request("https://kachamak.invalid/mcp", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "open_novel_studio" } }),
}))).json();
assert.equal(tool.result.structuredContent.sourceCommit, expected.sourceCommit);
assert.equal(tool.result.structuredContent.appBuild, version.buildId);

// Exercise owner membership and Cloud through the packaged Worker. Both routes
// require the entitlement exported by the bundled backend.
const owner = {id:"release-test-owner",email:"owner@example.test"};
const cloudEnv = {
  KATCHAMAK_ADMIN_EMAIL: owner.email,
  DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID: owner.id,
  DRAFTOPUS_CLOUD_STORAGE_ENABLED: "1",
  DRAFTOPUS_CLOUD_HISTORY_VERSIONS: "10",
  DRAFTOPUS_CLOUD_SERVICE_KEY: "fixture",
  SUPABASE_URL: "https://storage.example.test",
  DB: {prepare(sql) {
    return {bind: () => ({async first() {
      if (sql.startsWith("SELECT a.* FROM accounts ") || sql.startsWith("SELECT a.*,x.status AS access_status")) {
        return {...owner,status:"active",last_seen:Date.now(),license_plan:null,preferences:"{}"};
      }
      if (sql.startsWith("SELECT * FROM membership_purchases ")) return null;
      throw new Error("Unexpected query in the release Cloud check");
    }})};
  }},
};
const ownerRequest = path => new Request("https://kachamak.invalid"+path, {
  headers:{"oai-authenticated-user-id":owner.id,"oai-authenticated-user-email":owner.email},
});
const signedPage = await app.fetch(ownerRequest("/"));
assert.match(signedPage.headers.get("Cache-Control"), /private, no-store/);
assert.match(await signedPage.text(), /<head><script data-library-owner="release-test-owner">/);
assert.doesNotMatch(await (await app.fetch(ownerRequest("/checkout"))).text(), /data-library-owner/);
const membership = await app.fetch(ownerRequest("/api/account?include=membership"),cloudEnv);
assert.equal(membership.status,200);
const {cloud} = await membership.json();
assert.equal(cloud.accessType,"owner");
assert.equal(cloud.active,true);

const fetchProvider = globalThis.fetch;
try {
  globalThis.fetch = async (url, init) => {
    assert.equal(url,cloudEnv.SUPABASE_URL+"/rest/v1/rpc/draftopus_cloud_op");
    const input=JSON.parse(init.body);
    assert.equal(input.owner_id,owner.id);
    assert.equal(input.operation,"status");
    return Response.json({usedBytes:512,historyBytes:0,projects:[]});
  };
  const storage = await app.fetch(ownerRequest("/api/project-cloud"),cloudEnv);
  assert.equal(storage.status,200);
  const usage = await storage.json();
  assert.equal(usage.canRead,true);
  assert.equal(usage.canWrite,true);
  assert.equal(usage.quotaBytes,10_000_000_000);
  assert.equal(usage.remainingBytes,usage.quotaBytes-512);
} finally {
  globalThis.fetch=fetchProvider;
}

// Exercise the sign-in form through the packaged Worker with a verified session
// whose subject has no mapping to the original Draftopus account.
const checkoutOrigin = "https://app.draftopus.com";
const checkoutIssuer = "https://release-fixture.supabase.co";
const legacyAccount = { id: "legacy-account", email: "legacy@example.test" };
const unmappedSubject = "00000000-0000-4000-8000-000000000001";
const mappedSubject = "00000000-0000-4000-8000-000000000002";
const checkoutEnv = {
  DRAFTOPUS_AUTH_ENABLED: "1",
  DRAFTOPUS_LEGACY_EMAILS: JSON.stringify([legacyAccount.email]),
  SUPABASE_URL: checkoutIssuer,
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
  DB: {
    prepare(sql) {
      assert.match(sql, /FROM draftopus_identity_accounts i/);
      return { bind(issuer, subject) {
        assert.equal(issuer, checkoutIssuer);
        assert.ok([unmappedSubject, mappedSubject].includes(subject));
        return { async first() { return subject === mappedSubject ? legacyAccount : null; } };
      } };
    },
  },
};
const checkoutRequest = (path, subject, selection) => {
  const session = Buffer.from(JSON.stringify({
    access_token: subject,
    refresh_token: "fixture-refresh",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
  })).toString("base64url");
  const cookie = "__Host-draftopus-auth-release-fixture=base64-" + session;
  return new Request(checkoutOrigin + path, { headers: { Cookie: selection ? cookie + "; " + selection : cookie } });
};
try {
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), checkoutIssuer + "/auth/v1/user");
    const subject = new Headers(init.headers).get("Authorization")?.slice("Bearer ".length);
    assert.ok([unmappedSubject, mappedSubject].includes(subject));
    return Response.json({ id: subject, email: legacyAccount.email, email_confirmed_at: new Date().toISOString() });
  };
  const transaction = "txn_" + "t".repeat(26);
  const continuePath = "/auth/continue?next=membership";
  for (const [offer, reference] of [["lifetime", ""], ["cloud", transaction]]) {
    const checkoutPath = "/checkout?offer=" + offer + (reference ? "&_ptxn=" + reference : "");
    const initial = await app.fetch(checkoutRequest(checkoutPath, unmappedSubject), checkoutEnv);
    assert.equal(initial.status, 200);
    assert.match(await initial.text(), /<form[^>]*method="post" action="\/auth\/sign-in\?next=membership"/);
    const selection = "__Host-draftopus-checkout=" + offer + (reference ? "." + reference : "");
    assert.match(initial.headers.get("Set-Cookie"), /; Path=\/; Secure; HttpOnly; SameSite=Lax$/);
    assert.equal(initial.headers.get("Set-Cookie").split(";")[0], selection);

    const unresolved = await app.fetch(checkoutRequest(continuePath, unmappedSubject, selection), checkoutEnv);
    assert.equal(unresolved.status, 200);
    assert.match(await unresolved.text(), /action="\/auth\/sign-in\?next=membership"/);
    assert.equal(unresolved.headers.get("Set-Cookie"), null);

    const resumed = await app.fetch(checkoutRequest(continuePath, mappedSubject, selection), checkoutEnv);
    assert.equal(resumed.status, 303);
    assert.equal(resumed.headers.get("Location"), checkoutPath);
    assert.match(resumed.headers.get("Set-Cookie"), /^__Host-draftopus-checkout=; Max-Age=0;/);
  }
} finally {
  globalThis.fetch = fetchProvider;
}

console.log(JSON.stringify({ status: "verified", ...expected, buildId: version.buildId }));
