import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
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
const anonymous = await app.fetch(new Request("https://kachamak.invalid/"));
assert.equal(anonymous.status, 302);
const root = await app.fetch(new Request("https://kachamak.invalid/", { headers: { "oai-authenticated-user-id": "release-test" } }));
assert.equal(root.status, 200);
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

console.log(JSON.stringify({ status: "verified", ...expected, buildId: version.buildId }));
