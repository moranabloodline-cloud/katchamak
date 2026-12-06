import {websiteAccountApi} from "./website-account.mjs";
import {draftopusAuthConfig, openDraftopusAuth, handleDraftopusAuth} from "./draftopus-auth-session.mjs";
import {sendDraftopusAuthEmail} from "./draftopus-auth-email.mjs";
import {draftopusAccountPage, draftopusAuthPage, draftopusPublicHome, draftopusSupport} from "./draftopus-auth-ui.mjs";
import {legacyDraftopusEmails, legacyDraftopusAccount, independentDraftopusAccount} from "./draftopus-identities.mjs";
import {demoWorkspaceData, readOnlyDemo} from "./read-only-demo.mjs";
import {paddleCommerceWebhook, commerceAvailable, readAccountCloudEntitlement} from "./paddle-commerce.mjs";
import {projectCloudApi, projectCloudUsage, maintainProjectCloud, readCloudCapacity, cloudCapacityCanSell} from "./project-cloud-runtime.mjs";
import {manageProjectApiKeys, readProjectWithApiKey} from "./project-api-keys.mjs";
import {acknowledgeRecovery, cloudNoticeState, maintainCloudRecoveryNotices, notifyCloudCapacity, authorizeCloudMaintenance} from "./cloud-recovery-notices.mjs";
import {agentMcp} from "./ai-tools.mjs";
import {aiEnabled,aiOAuthPublic,aiConsent,aiConnectionSettings,maintainAIConnections} from "./ai-authorization.mjs";
import {accountDeletionApi, accountDeletionEnabled, maintainAccountDeletions} from "./account-deletion.mjs";

// Web adaptation of desktop 0.2.3: invalidate older remote application packages.
const uiUri = (build) => "ui://kachamak/github-" + build + ".html";
const studioTool = (resourceUri) => ({
  name: "open_novel_studio", title: "Open Draftopus",
  description: "Open the Draftopus writing workspace for the signed-in account.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  _meta: { ui: { resourceUri }, "openai/outputTemplate": resourceUri, "openai/ui": { entrypoints: [{ type: "thread" }] } },
});
const MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json", txt: "text/plain; charset=utf-8", svg: "image/svg+xml", png: "image/png", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", woff2: "font/woff2", woff: "font/woff", ttf:"font/ttf", ico: "image/x-icon", md: "text/markdown; charset=utf-8" };
const rpc = (id, result, error) => Response.json(error ? { jsonrpc: "2.0", id, error } : { jsonrpc: "2.0", id, result }, { headers: { "Cache-Control": "no-store" } });
const privateHeaders = { "Cache-Control": "private, no-store" };
const immutableCache = "public, max-age=31536000, immutable";
const publicImages = new Set([
  "/draftopus-logo-small.webp",
  "/draftopus-canvas-mobile.webp",
  "/draftopus-canvas-preview.webp",
]);
function bundledAsset(request, file, cacheControl) {
  const bytes = request.method === "HEAD" ? null : Uint8Array.from(atob(ASSETS[file]), c => c.charCodeAt(0));
  return new Response(bytes, { headers: {
    "Content-Type": MIME[file.split(".").at(-1)] || "application/octet-stream",
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
  } });
}
async function withLibraryPrefetch(response, request, url, account) {
  if (request.method !== "GET" || !["/", "/index.html"].includes(url.pathname) ||
      account?.independent && !account.legacyLibrary || !/^[a-z0-9@._:-]{1,256}$/i.test(account?.id ?? "")) return response;
  const script = `<script data-library-owner="${account.id}">${LIBRARY_PREFETCH_SCRIPT}</script>`;
  const html = (await response.text()).replace("<head>", () => "<head>" + script);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", privateHeaders["Cache-Control"]);
  return new Response(html, { status: response.status, headers });
}
const toPage = path => new Response(null, { status: 303, headers: { ...privateHeaders, Location: path } });
const checkoutCookie = "__Host-draftopus-checkout";
const checkoutCookieOptions = "; Path=/; Secure; HttpOnly; SameSite=Lax";
let publicCapacity;
async function publicSalesOpen(request,env) {
  if (env.PADDLE_ENVIRONMENT!=="live" || !commerceAvailable(env,"lifetime",request) || !commerceAvailable(env,"cloud",request)) return false;
  const key=[env.SUPABASE_URL,env.DRAFTOPUS_CLOUD_CAPACITY_BYTES,env.DRAFTOPUS_CLOUD_EGRESS_BYTES].join("|");
  if(!publicCapacity || publicCapacity.key!==key || publicCapacity.until<=Date.now())
    publicCapacity={key,until:Date.now()+60_000,value:cloudCapacityCanSell(env)};
  return publicCapacity.value;
}

function pendingCheckoutFrom(request) {
  const value = (request.headers.get("Cookie") || "").split(/;\s*/).find(item=>item.startsWith(checkoutCookie+"="))?.slice(checkoutCookie.length+1);
  const parts = /^(lifetime|cloud)(?:\.(txn_[a-z0-9]{26}))?$/.exec(value || "");
  if (!parts) return null;
  const [, offer, transaction] = parts;
  return { offer, path: "/checkout?offer=" + offer + (transaction ? "&_ptxn=" + transaction : "") };
}

async function cloudMaintenanceRun(env) {
  const jobs=await Promise.allSettled([maintainAIConnections(env),maintainProjectCloud(env),maintainCloudRecoveryNotices(env),maintainAccountDeletions(env),
    readCloudCapacity(env).then(stats=>notifyCloudCapacity(env,stats))]);
  if(jobs.some(job=>job.status==='rejected'))throw new Error("Cloud maintenance needs attention.");
}
const sitesWorker = {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(cloudMaintenanceRun(env));
  },
  async fetch(request, env = {}, context) {
    const url = new URL(request.url);
    if (url.pathname === "/support") return draftopusSupport(request,env);
    if (url.pathname==="/api/operations/cloud-maintenance") {
      if (!await authorizeCloudMaintenance(request,env))return new Response(null,{status:401,headers:privateHeaders});
      if (request.method!=="POST")return new Response(null,{status:405,headers:{...privateHeaders,Allow:"POST"}});
      try {await cloudMaintenanceRun(env);return Response.json({ok:true},{headers:privateHeaders});}
      catch {return Response.json({error:"Maintenance did not complete."},{status:503,headers:privateHeaders});}
    }
    if (url.pathname === "/api/sales-availability") {
      const headers = {"Cache-Control":"no-store", Vary:"Origin"};
      const origin = request.headers.get("Origin");
      if (["https://draftopus.com","https://www.draftopus.com"].includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
      if (request.method !== "GET") return new Response(null,{status:405,headers:{...headers,Allow:"GET"}});
      return Response.json({open:await publicSalesOpen(request,env)},{headers});
    }
    if (url.pathname === "/api/paddle/webhook") return paddleCommerceWebhook(request, env);
    if (url.pathname === "/api/github-release" && request.method === "POST") return publishRelease(request, env.BUCKET, DEPLOY_CONFIG);
    if (url.pathname === "/api/deploy-capabilities") return Response.json({ protocol: 1, runtimeHash: DEPLOY_CONFIG.runtimeHash, storageReady: Boolean(env.BUCKET) }, { headers: { "Cache-Control": "no-store" } });
    const publicProtocol = ["/mcp", "/api/app-version", "/app-version.json", "/docs/project-api", "/docs/project-api.html"].includes(url.pathname);
    const legacyEmails = legacyDraftopusEmails(env);
    const keyOwnerAccess = async (principal, checkCloud) => {
      const profileResponse = await accountApi(new Request(new URL("/api/account", url)), env, undefined, principal, true);
      if (!profileResponse.ok) {
        if (profileResponse.status >= 500) throw new Error("Could not verify project owner access.");
        return null;
      }
      const profile = await profileResponse.json();
      const cloudAccess = checkCloud && profile.applicationAccess &&
        (await readAccountCloudEntitlement(env, principal, Date.now(), request)).active;
      return { accountId: principal.id, applicationAccess: profile.applicationAccess, libraryPersistence: profile.libraryPersistence, cloudAccess, principal };
    };
    const resolveKeyOwner = async (accountId, source, ownerKind) => {
      const owner = await env.DB.prepare(`SELECT a.id,a.email,EXISTS (
        SELECT 1 FROM draftopus_identity_accounts i WHERE i.account_id=a.id
      ) AS linked FROM accounts a WHERE a.id=?`).bind(accountId).first();
      if (!owner) return null;
      const independent = ownerKind === "independent";
      if (independent ? !owner.linked : legacyEmails && !legacyEmails.has(owner.email)) return null;
      return keyOwnerAccess({ id: owner.id, email: owner.email, independent }, source === "cloud");
    };
    if (url.pathname.startsWith("/api/v1/projects/")) return readProjectWithApiKey(request, env, resolveKeyOwner);
    if (url.pathname === "/api/mcp") return agentMcp(request, env, resolveKeyOwner,
      (req, bindings, access, externalWrite) => cloudLibraryApi(req, bindings, undefined, access.principal, externalWrite));
    if (url.pathname.startsWith("/.well-known/oauth-") || ["/oauth/register", "/oauth/token", "/oauth/revoke"].includes(url.pathname)) {
      return aiEnabled(env) ? aiOAuthPublic(request, env) : new Response(null,{status:404});
    }
    const config = legacyEmails?.size && env.DB ? draftopusAuthConfig(request, env) : null;
    const appOrigin = config?.origin === "https://app.draftopus.com";
    const readPage = request.method === "GET" || request.method === "HEAD";
    if (appOrigin && readPage && url.pathname === "/robots.txt") {
      const rules = "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /account\nDisallow: /auth/\nDisallow: /checkout\nDisallow: /demo\n";
      return new Response(request.method === "HEAD" ? null : rules, {headers: {"Content-Type": MIME.txt}});
    }
    if (url.pathname === "/auth/email-hook") {
      return config ? sendDraftopusAuthEmail(request, env, config) : new Response("Not found", { status: 404, headers: privateHeaders });
    }
    const publicAsset = (request.method === "GET" || request.method === "HEAD") &&
      (url.pathname.startsWith("/_next/static/") || url.pathname === "/draftopus-logo.png" || publicImages.has(url.pathname));
    const session = config && !publicProtocol && !publicAsset ? openDraftopusAuth(request, config) : null;
    const withSession = response => session ? session.withCookies(response) : response;
    const getProfile = async principal => {
      const response = await accountApi(new Request(new URL("/api/account", url)), env, undefined, principal);
      return response.ok ? { profile: await response.json() } : { error: response };
    };
    const checkoutSignInPage = checkoutOffer => draftopusAuthPage({
      mode: "sign-in", next: "membership", checkoutOffer, checkoutRequiresSwitch: true,
      googleEnabled: config.googleEnabled, providerOrigin: config.providerOrigin,
    });

    if (url.pathname === "/api/website-account" || url.pathname.startsWith("/api/website-account/")) {
      return websiteAccountApi(request, {
        session: appOrigin ? session : null,
        async readAccount() {
          const user = await session.getVerifiedUser();
          if (!user) return null;
          const account = await independentDraftopusAccount(env.DB, config.providerOrigin, user, legacyEmails, accountDeletionEnabled(env), true);
          return {user, account, ...(account ? await getProfile(account) : {})};
        },
        membership: principal => accountApi(new Request(new URL("/api/account?include=membership", url)), env, undefined, principal),
        billing: (principal, action) => accountApi(new Request(new URL("/api/account/billing" + (action === "invoice" ? "?action=invoice" : ""), url),
          action === "invoice" ? {} : {method:"POST",headers:{Origin:url.origin,"Content-Type":"application/json"},body:JSON.stringify({action:"portal"})}), env, undefined, principal),
      });
    }

    if (session && url.pathname.startsWith("/auth/")) {
      const pendingCheckout = pendingCheckoutFrom(request);
      const response = await handleDraftopusAuth(request, session, {
        checkoutOffer: pendingCheckout?.offer,
        async signedInDestination(next, user) {
          const account = await independentDraftopusAccount(env.DB, config.providerOrigin, user, legacyEmails, accountDeletionEnabled(env), next === "website");
          if (next === "website" && appOrigin) return toPage("https://draftopus.com/account");
          if (next === "membership" && pendingCheckout) return account ? pendingCheckout.path : checkoutSignInPage(pendingCheckout.offer);
          if (!account) return "/account";
          if (next === "demo") return "/demo";
          if (next === "account" || next === "membership") return "/account";
          const { profile } = await getProfile(account);
          return profile?.applicationAccess ? "/" : "/demo";
        },
      });
      const destination = response?.headers.get("Location");
      if (response?.status === 303 && (url.pathname === "/auth/logout" && destination === "/auth/sign-in" ||
        url.pathname === "/auth/continue" && destination?.startsWith("/checkout?"))) {
        const result = new Response(response.body, response);
        result.headers.append("Set-Cookie",checkoutCookie+"=; Max-Age=0"+checkoutCookieOptions);
        return withSession(result);
      }
      return withSession(response ?? new Response("Not found", { status: 404, headers: privateHeaders }));
    }

    const user = session ? await session.getVerifiedUser() : null;
    const account = config
      ? user && await independentDraftopusAccount(env.DB, config.providerOrigin, user, legacyEmails, accountDeletionEnabled(env))
      : legacyDraftopusAccount(request, legacyEmails);
    if (url.pathname === "/api/ai-connections") return withSession(await aiConnectionSettings(request, env, account));
    if (["/oauth/authorize", "/oauth/consent"].includes(url.pathname)) {
      if (!aiEnabled(env)) return new Response(null,{status:404});
      return withSession(await aiConsent(request, env, account, account ? await keyOwnerAccess(account, true) : null));
    }
    if (url.pathname === "/api/account/deletion") return withSession(await accountDeletionApi(request, env, session, user, account, context));
    const accountRequest = ["/api/account", "/api/account/billing"].includes(url.pathname) || url.pathname.startsWith("/api/admin/");
    if (url.pathname === "/api/demo-workspace" || url.pathname.startsWith("/api/demo-workspace/files/")) {
      if (!config || !account) return Response.json({error:"Sign in required."},{status:401,headers:privateHeaders});
      const {error} = await getProfile(account);
      return withSession(error ?? await demoWorkspaceData(request, env));
    }
    if (/^\/api\/projects\/[^/]+\/api-keys(?:\/|$)/.test(url.pathname)) {
      if (!account) return withSession(Response.json({error:"Sign in required."},{status:401,headers:privateHeaders}));
      try {
        const access = request.method === "DELETE" ? null : await keyOwnerAccess(account, true);
        return withSession(await manageProjectApiKeys(request, env, access ?? {accountId:account.id, applicationAccess:false}));
      } catch {
        return withSession(Response.json({error:"Could not verify project access. Try again shortly."},{status:503,headers:privateHeaders}));
      }
    }
    if (url.pathname === "/api/admin/cloud-usage" || url.pathname === "/api/admin/cloud-capacity") {
      if (!account) return new Response(null, {status:401, headers:privateHeaders});
      const {profile, error} = await getProfile(account);
      if (error) return withSession(error);
      if (profile.role !== "admin") return new Response(null, {status:403, headers:privateHeaders});
      if (request.method !== "GET") return new Response(null, {status:405, headers:{...privateHeaders, Allow:"GET"}});
      if(url.pathname==="/api/admin/cloud-capacity"){
        try{return withSession(Response.json(await readCloudCapacity(env),{headers:privateHeaders}));}
        catch{return withSession(Response.json({error:"Storage capacity could not be verified."},{status:503,headers:privateHeaders}));}
      }
      const target = url.searchParams.get("account");
      if (!target || target.length > 256) return new Response(null, {status:400, headers:privateHeaders});
      try {
        const exists = await env.DB.prepare("SELECT id,email FROM accounts WHERE id=? AND status<>'deleted'").bind(target).first();
        if (!exists) return new Response(null, {status:404, headers:privateHeaders});
        const cloud = await readAccountCloudEntitlement(env, exists, Date.now(), request);
        const usage = await projectCloudUsage(env, target);
        return withSession(Response.json({subscriptionStatus:cloud.status,active:cloud.active,accessType:cloud.accessType,paidThrough:cloud.paidThrough,recoveryUntil:cloud.recoveryUntil,
          prospectivePolicy:cloud.prospectivePolicy,policyAcceptedAt:cloud.policyAcceptedAt,...await cloudNoticeState(env,exists,cloud),...usage}, {headers:privateHeaders}));
      } catch {
        return withSession(Response.json({error:"Could not read Cloud usage. Retry shortly."}, {status:503,headers:privateHeaders}));
      }
    }
    if (accountRequest) {
      const principal = account?.independent ? {...account, canChangePassword:user?.canChangePassword} : account;
      return withSession(await traceApiRequest(request, measure => accountApi(request, env, measure, principal, false, context)));
    }
    if (url.pathname === "/api/project-cloud" || url.pathname.startsWith("/api/project-cloud/")) {
      if (!account) return Response.json({error:"Sign in required."}, {status:401, headers:privateHeaders});
      const {profile, error} = await getProfile(account);
      if (error) return withSession(error);
      if (profile.accountDeletionAvailable && request.method==="GET" && url.searchParams.get("download")==="account-deletion" &&
          request.headers.get("X-Draftopus-Account")===account.id) {
        return withSession(await projectCloudApi(request,env,{accountId:account.id,recoveryAccess:true}));
      }
      const cloud = await readAccountCloudEntitlement(env, account, Date.now(), request);
      if(url.pathname==="/api/project-cloud/recovery-notice")return withSession(await acknowledgeRecovery(request,env,account,cloud));
      const notice=url.pathname==="/api/project-cloud"&&request.method==="GET"?await cloudNoticeState(env,account,cloud):{};
      return withSession(await projectCloudApi(request, env, {
        accountId: account.id, applicationAccess: profile.applicationAccess ?? profile.license.active,
        cloudAccess: cloud.active, recoveryAccess: cloud.recoveryAccess,
        paidThrough:cloud.paidThrough,scheduledCancelAt:cloud.scheduledCancelAt,prospectivePolicy:cloud.prospectivePolicy,
        policyAcceptedAt:cloud.policyAcceptedAt,policyOrderId:cloud.policyOrderId,recoveryUntil:cloud.recoveryUntil,...notice,
      }));
    }
    if (url.pathname === "/api/library" || url.pathname.startsWith("/api/library/")) {
      return withSession(await traceApiRequest(request, measure => cloudLibraryApi(request, env, measure, account)));
    }

    if (config && !publicProtocol && !publicAsset) {
      if (!account) {
        if (url.pathname === "/checkout" && (!user || readPage)) {
          const offer = url.searchParams.get("offer")==="cloud" ? "cloud" : "lifetime";
          const transaction = url.searchParams.get("_ptxn");
          const result = user ? checkoutSignInPage(offer) : toPage("/auth/sign-up?next=membership");
          // Only the selected offer and a Paddle reference checked for ownership at checkout survive sign-in.
          result.headers.append("Set-Cookie", checkoutCookie+"="+offer+(/^txn_[a-z0-9]{26}$/.test(transaction || "") ? "."+transaction : "")+"; Max-Age=86400"+checkoutCookieOptions);
          return withSession(result);
        }
        if (user) return withSession(draftopusAccountPage({ email: user.email, existingAccount: true }));
        if (appOrigin && readPage && (url.pathname === "/" || url.pathname === "/index.html")) {
          const authenticatedLink = ["settings", "folder-access", "project", "offer", "_ptxn"].some(key => url.searchParams.has(key));
          if (!authenticatedLink) return withSession(draftopusPublicHome(request));
        }
        const next = url.pathname === "/demo" ? "?next=demo" : url.pathname === "/account" ? "?next=account" : "";
        return withSession(toPage("/auth/sign-up" + next));
      }
      if (["/", "/index.html", "/demo", "/account"].includes(url.pathname)) {
        const { profile, error } = await getProfile(account);
        if (error) return withSession(error);
        if (url.pathname === "/demo" && (!readPage || url.searchParams.has("reader"))) {
          return withSession(await readOnlyDemo(request, env));
        }
        if (url.pathname === "/account") {
          if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
          const recoveryAccountId = !profile.applicationAccess &&
            (await readAccountCloudEntitlement(env, account, Date.now(), request)).recoveryAccess ? account.id : undefined;
          return withSession(draftopusAccountPage({ email: profile.email, active: profile.applicationAccess, licensePlan: profile.license.plan,
            billingAvailable: commerceAvailable(env, "lifetime", request), recoveryAccountId,
            deletionAccountId: profile.accountDeletionAvailable ? account.id : undefined }));
        }
        if (url.pathname !== "/demo" && !profile.applicationAccess) return withSession(toPage("/demo"));
      }
    } else if (!config && !account && !publicProtocol && !(!legacyEmails && request.headers.get("oai-authenticated-user-id"))) {
      if (legacyEmails && request.headers.has("oai-authenticated-user-id")) {
        return new Response("Draftopus access requires an invitation.", { status: 403, headers: privateHeaders });
      }
      const next = url.searchParams.get("settings");
      const target = next === "account" || next === "membership" ? "/?settings=" + next : "/";
      return new Response(null, { status: 302, headers: { ...privateHeaders, Location: "/signin-with-chatgpt?return_to=" + encodeURIComponent(target) } });
    }
    // A bundled Next asset is already identified by its immutable URL. Only
    // assets absent from this bundle need the release storage fallback.
    if (publicAsset && Object.hasOwn(ASSETS, url.pathname)) {
      if (url.pathname.startsWith("/_next/static/")) return bundledAsset(request, url.pathname, immutableCache);
      if (publicImages.has(url.pathname)) return bundledAsset(request, url.pathname, "public, max-age=86400");
    }
    let release = await publishedRelease(env.BUCKET);
    if (release?.runtimeHash !== DEPLOY_CONFIG.runtimeHash) release = null;
    const version = release?.version ?? SOURCE_VERSION;
    const buildId = release?.buildId ?? APP_BUILD;
    const UI_URI = uiUri(buildId);
    const TOOL = studioTool(UI_URI);
    if (url.pathname === "/api/app-version") return Response.json({ ...version, buildId, source: "moranabloodline-cloud/katchamak", resourceUri: UI_URI }, { headers: { "Cache-Control": "no-store" } });
    if (url.pathname === "/app-version.json") return Response.json(version, { headers: { "Cache-Control": "no-store" } });
    if (url.pathname === "/mcp") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      let body;
      try { body = await request.json(); } catch { return rpc(null, null, { code: -32700, message: "Invalid JSON" }); }
      const { id = null, method, params = {} } = body;
      if (method?.startsWith("notifications/")) return new Response(null, { status: 202 });
      switch (method) {
        case "server/discover": return rpc(id, { supportedVersions: ["2026-07-28"], capabilities: { tools: {}, resources: {} } });
        case "initialize": return rpc(id, { protocolVersion: params.protocolVersion || "2026-07-28", capabilities: { tools: {}, resources: {} }, serverInfo: { name: "kachamak", version: "0.3.0" } });
        case "ping": return rpc(id, {});
        case "tools/list": return rpc(id, { tools: [TOOL] });
        case "tools/call": return params.name === TOOL.name
          ? rpc(id, { content: [{ type: "text", text: "Draftopus opened from the GitHub codebase. Projects are saved privately to your account." }], structuredContent: { status: "ready", appBuild: buildId, ...version, sharedManuscript: false, automation: { storageReady: Boolean(env.BUCKET), runtimeHash: DEPLOY_CONFIG.runtimeHash, releaseRunId: release?.order?.run ?? null } }, _meta: TOOL._meta })
          : rpc(id, { isError: true, content: [{ type: "text", text: "Unknown tool" }] });
        case "resources/list": return rpc(id, { resources: [{ uri: UI_URI, name: "Draftopus", mimeType: "text/html;profile=mcp-app" }] });
        case "resources/templates/list": return rpc(id, { resourceTemplates: [] });
        case "resources/read": {
          if (!/^ui:\/\/kachamak\/github-[a-f0-9]{64}\.html$/.test(params.uri)) return rpc(id, null, { code: -32602, message: "Unknown resource" });
          const origin = url.origin;
          const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;background:#0d0d0d}iframe{border:0;width:100%;height:100vh;min-height:700px;display:block}</style></head><body><iframe title="Draftopus writing workspace" src="${origin}/" allow="clipboard-read; clipboard-write; fullscreen"></iframe></body></html>`;
          return rpc(id, { contents: [{ uri: UI_URI, mimeType: "text/html;profile=mcp-app", text: html, _meta: { ui: { prefersBorder: true, csp: { connectDomains: [origin], resourceDomains: [origin], frameDomains: [origin] } }, "openai/widgetCSP": { connect_domains: [origin], resource_domains: [origin], frame_domains: [origin] }, "openai/widgetDescription": "Draftopus writing workspace from GitHub. Projects are saved privately to your account." } }] });
        }
        default: return rpc(id, null, { code: -32601, message: "Method not found" });
      }
    }
    if (!["GET", "HEAD"].includes(request.method)) return new Response("Method not allowed", { status: 405 });
    let file;
    try { file = decodeURIComponent(url.pathname); } catch { return new Response("Bad path", { status: 400 }); }
    if (file === "/" || (file === "/demo" && config && account)) file = "/index.html";
    else if (file.endsWith("/")) file += "index.html";
    if (!(file in (release?.paths ?? ASSETS)) && file + ".html" in (release?.paths ?? ASSETS)) file += ".html";
    const hosted = await releaseAsset(env.BUCKET, release, file);
    if (hosted) {
      const type = MIME[file.split(".").at(-1)] || "application/octet-stream";
      const response = new Response(request.method === "HEAD" ? null : hosted.body, { headers: { "Content-Type": type, "Cache-Control": file.startsWith("/_next/static/") ? immutableCache : "no-store", "X-Content-Type-Options": "nosniff" } });
      return withSession(await withLibraryPrefetch(response, request, url, account));
    }
    if (!Object.hasOwn(ASSETS, file)) return new Response("Not found", { status: 404 });
    const response = bundledAsset(request, file, file.startsWith("/_next/static/") ? immutableCache : config ? "private, no-store" : "no-cache");
    return withSession(await withLibraryPrefetch(response, request, url, account));
  },
};


export default sitesWorker;
