import { spawnSync } from "node:child_process";
import { readdir, readFile, mkdir, writeFile, cp } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { sourceVersion } from "./source-version.mjs";
import { build as bundle } from "esbuild";

export async function previousStaticAssets(workerPath, currentAssets) {
  if (!workerPath) return {};
  const worker = await readFile(workerPath, "utf8");
  const start = "const ASSETS=";
  const end = worker.indexOf(";\nconst APP_BUILD=");
  if (!worker.startsWith(start) || end < 0) throw new Error("Previous Sites Worker asset manifest was not found.");
  const previousAssets = JSON.parse(worker.slice(start.length, end));
  return Object.fromEntries(Object.entries(previousAssets).filter(([file]) =>
    file.startsWith("/_next/static/") && !Object.hasOwn(currentAssets, file)
  ));
}

export async function packageSite(manifest) {
  const version = sourceVersion();
  await writeFile("out/app-version.json", JSON.stringify(version));
  await bundle({
    entryPoints: ["src/lib/kachamak/account-cloud-recovery.ts","src/lib/kachamak/account-deletion-page.ts"],
    outdir: "out",
    bundle: true, minify: true, platform: "browser", target: "es2022",
  });
  const prefetch = await bundle({
    entryPoints: ["src/lib/kachamak/library-prefetch-entry.ts"],
    bundle: true, write: false, format: "iife", minify: true, platform: "browser", target: "es2022",
  });
  const prefetchScript = prefetch.outputFiles[0].text;
  if (/<\/script/i.test(prefetchScript)) throw new Error("The library prefetch is not safe to inline.");
  const assets = {};
  async function visit(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) await visit(file);
      else assets["/" + path.relative("out", file).split(path.sep).join("/")] = (await readFile(file)).toString("base64");
    }
  }
  await visit("out");
  const build = createHash("sha256").update(JSON.stringify(assets)).digest("hex");
  const fallbackAssets = {};
  const previousWorkers = (process.env.KATCHAMAK_PREVIOUS_SITES_WORKER ?? '').split(path.delimiter).filter(Boolean);
  for (const workerPath of previousWorkers) {
    Object.assign(fallbackAssets, await previousStaticAssets(workerPath, {...fallbackAssets, ...assets}));
  }
  const fallback = Object.keys(fallbackAssets).length
    ? "Object.assign(ASSETS," + JSON.stringify(fallbackAssets) + ");\n"
    : "";
  const runtime = (await readFile("scripts/sites-runtime.mjs", "utf8"))
    .replace(/^import .*from "\.\/(?:draftopus-auth-session|draftopus-auth-email|website-account|draftopus-auth-ui|draftopus-identities|read-only-demo|paddle-commerce|project-cloud-runtime|cloud-recovery-notices|project-api-keys|ai-tools|ai-authorization|account-deletion)\.mjs";\r?\n/gm, "");
  const requestTrace = await readFile("scripts/request-trace.mjs", "utf8");
  const accounts = await readFile("scripts/accounts-runtime.mjs", "utf8");
  const membershipSchema = await readFile("drizzle/0006_membership_purchases.sql", "utf8");
  const checkoutSchema = await readFile("drizzle/0007_paddle_checkouts.sql", "utf8");
  const billing = await readFile("scripts/paddle-billing.mjs", "utf8");
  const billingModule = "const checkoutMigration=" + JSON.stringify(checkoutSchema) + ";\n" + billing.replace(/^import .*drizzle\/0007_paddle_checkouts[^\r\n]*(?:\r?\n|$)/m, "").replace(/^export /gm, "");
  const demos = await readFile("scripts/demo-projects.mjs", "utf8");
  const cloud = await readFile("scripts/cloud-library-runtime.mjs", "utf8");
  // Bundle the shared cloud write logic without pulling in the client store.
  const validation = await bundle({
    stdin: {
      contents: `export {validCloudLibrary, validCloudLibraryMetadata} from "./src/lib/kachamak/cloud-write-validation.mjs";
export {applyLibraryNotePatch, validLibraryNotePatch} from "./src/lib/kachamak/cloud-note-patch.mjs";
export {libraryRequestLimit, libraryRequestLimitMiB} from "./src/lib/kachamak/cloud-library-limits.ts";
export {libraryCover, openStoredLibrary, storedProjectCard} from "./scripts/library-storage.mjs";
export {originalImageId,originalImageLimit,originalImageType,validOriginalImageId} from "./src/lib/kachamak/original-image.ts";`,
      resolveDir: process.cwd(),
    },
    bundle: true, write: false, format: "iife", globalName: "projectValidation", platform: "neutral", target: "es2022",
  });
  const projectValidation = validation.outputFiles[0].text + "\nconst {validCloudLibrary, validCloudLibraryMetadata, applyLibraryNotePatch, validLibraryNotePatch, libraryRequestLimit, libraryRequestLimitMiB, libraryCover, openStoredLibrary, storedProjectCard,originalImageId,originalImageLimit,originalImageType,validOriginalImageId} = projectValidation;\n";
  const accountsBundle = await bundle({
    stdin: {
      contents: `export {websiteAccountApi} from "./scripts/website-account.mjs";
export {draftopusAuthConfig, openDraftopusAuth, handleDraftopusAuth} from "./scripts/draftopus-auth-session.mjs";
export {sendDraftopusAuthEmail} from "./scripts/draftopus-auth-email.mjs";
export {draftopusAccountPage, draftopusAuthPage, draftopusPublicHome, draftopusSupport} from "./scripts/draftopus-auth-ui.mjs";
export {legacyDraftopusEmails, legacyDraftopusAccount, independentDraftopusAccount} from "./scripts/draftopus-identities.mjs";
export {paddleCommerceWebhook, commerceAvailable, commerceBilling, commerceReadiness, readAccountCloudEntitlement, readCommerceLifetime} from "./scripts/paddle-commerce.mjs";
export {projectCloudApi, projectCloudUsage, maintainProjectCloud, readCloudCapacity, cloudCapacityCanSell} from "./scripts/project-cloud-runtime.mjs";
export {manageProjectApiKeys, readProjectWithApiKey} from "./scripts/project-api-keys.mjs";
export {agentMcp} from "./scripts/ai-tools.mjs";
export {aiEnabled,aiOAuthPublic,aiConsent,aiConnectionSettings,maintainAIConnections} from "./scripts/ai-authorization.mjs";
export {acknowledgeRecovery, cloudNoticeState, maintainCloudRecoveryNotices, notifyCloudCapacity, authorizeCloudMaintenance} from "./scripts/cloud-recovery-notices.mjs";
export {demoWorkspaceData, readOnlyDemo} from "./scripts/read-only-demo.mjs";
export {accountDeletionApi, accountDeletionEnabled, maintainAccountDeletions} from "./scripts/account-deletion.mjs";
export {adminDeleteAccount} from "./scripts/admin-account-deletion.mjs";
export {getAdminMember, importSitesInvitations, memberKey, normalizeMemberEmail, protectedMember, readAdminActivity, readAdminMember, readAdminMembers, readAdminOverview, validMemberEmail} from "./scripts/administration.mjs";`,
      resolveDir: process.cwd(),
    },
    bundle: true, write: false, format: "iife", globalName: "draftopusAccounts", platform: "browser", target: "es2022", loader:{".sql":"text"},
  });
  const independentAccounts = accountsBundle.outputFiles[0].text + "\nconst {websiteAccountApi, draftopusAuthConfig, openDraftopusAuth, handleDraftopusAuth, sendDraftopusAuthEmail, draftopusAccountPage, draftopusAuthPage, draftopusPublicHome, draftopusSupport, legacyDraftopusEmails, legacyDraftopusAccount, independentDraftopusAccount, demoWorkspaceData, readOnlyDemo, paddleCommerceWebhook, commerceAvailable, commerceBilling, commerceReadiness, readAccountCloudEntitlement, readCommerceLifetime, projectCloudApi, projectCloudUsage, maintainProjectCloud, readCloudCapacity, cloudCapacityCanSell, manageProjectApiKeys, readProjectWithApiKey, agentMcp, aiEnabled, aiOAuthPublic, aiConsent, aiConnectionSettings, maintainAIConnections, acknowledgeRecovery, cloudNoticeState, maintainCloudRecoveryNotices, notifyCloudCapacity, authorizeCloudMaintenance, accountDeletionApi, accountDeletionEnabled, maintainAccountDeletions, adminDeleteAccount, getAdminMember, importSitesInvitations, memberKey, normalizeMemberEmail, protectedMember, readAdminActivity, readAdminMember, readAdminMembers, readAdminOverview, validMemberEmail} = draftopusAccounts;\n";
  const oidc = await readFile("scripts/github-oidc.mjs", "utf8");
  const store = await readFile("scripts/release-store.mjs", "utf8");
  const automation = JSON.parse(await readFile(".openai/automation.json", "utf8"));
  const deployConfig = { repository: automation.repository, branch: automation.branch, origin: automation.origin, workflow: automation.workflow };
  deployConfig.runtimeHash = createHash("sha256").update(requestTrace + accounts + membershipSchema + billingModule + demos + cloud + projectValidation + independentAccounts + oidc + store + runtime + prefetchScript + JSON.stringify(deployConfig) + JSON.stringify(manifest)).digest("hex");
  const modules = projectValidation + requestTrace.replace(/^export /gm, "") + "\n" + demos.replace(/^export /gm, "") + "\n" + cloud.replace(/^(?:import|export \{)[^\r\n]*(?:demo-projects|cloud-(?:write-validation|note-patch|library-limits)|library-storage|original-image|request-trace)[^\r\n]*(?:\r?\n|$)/gm, "").replace(/^export /gm, "") + "\nconst membershipMigration=" + JSON.stringify(membershipSchema) + ";\n" + accounts.replace(/^import[^\r\n]*(?:request-trace|0006_membership_purchases)[^\r\n]*(?:\r?\n|$)/gm, "").replace(/^export /gm, "") + "\n" + oidc.replace(/^export /gm, "") + "\n" + store.replace(/^import[^\r\n]*github-oidc[^\r\n]*(?:\r?\n|$)/m, "").replace(/^export /gm, "");
  await mkdir("dist/server", { recursive: true });
  await mkdir("dist/.openai", { recursive: true });
  // Keep the previous build's extra immutable files out of the active build
  // fingerprint and GitHub manifest. They are available to open tabs only.
  const prefetchModule = "const LIBRARY_PREFETCH_SCRIPT=" + JSON.stringify(prefetchScript) + ";\n";
  await writeFile("dist/server/index.js", "const ASSETS=" + JSON.stringify(assets) + ";\nconst APP_BUILD=" + JSON.stringify(build) + ";\nconst SOURCE_VERSION=" + JSON.stringify(version) + ";\nconst DEPLOY_CONFIG=" + JSON.stringify(deployConfig) + ";\n" + fallback + prefetchModule + independentAccounts + modules.replace(/^import .*(?:paddle-billing|paddle-commerce|project-cloud-runtime|account-deletion|administration)[^\r\n]*(?:\r?\n|$)/gm, "") + "\n" + billingModule + "\n" + runtime);
  const syntax = spawnSync(process.execPath, ["--check", "dist/server/index.js"], { stdio: "inherit" });
  if (syntax.status !== 0) throw new Error("Sites Worker syntax validation failed.");
  await cp(".openai/hosting.json", "dist/.openai/hosting.json");
  await mkdir(".sites-runtime", { recursive: true });
  await writeFile(".sites-runtime/github-release.json", JSON.stringify({ version, buildId: build, runtimeHash: deployConfig.runtimeHash, assets: Object.entries(assets).map(([file, data]) => ({ path: file, data, hash: createHash("sha256").update(Buffer.from(data, "base64")).digest("hex") })) }));
  console.log(`Packaged GitHub application for Sites: ${Object.keys(assets).length} assets, build ${build.slice(0, 12)}`);
  if (fallback) console.log(`Retained ${Object.keys(fallbackAssets).length} immutable assets from the previous Sites Worker.`);
}

