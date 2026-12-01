// All access uses the application's verified internal account, including non-Supabase identities.
// The private Storage bucket and RPCs have no grants for browser clients.
const bucket = 'draftopus-project-cloud';
const chunkLimit = 4 * 1024 * 1024;
export const cloudQuotaBytes = 10_000_000_000;
const sha256 = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const objectPath = /^[a-f0-9-]{36}\/[a-f0-9-]{36}$/;
const noCache = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const failures = {
  unauthorized: [401, 'Sign in to your Draftopus account.'],
  forbidden: [403, 'Your account does not have access to this Cloud operation.'],
  subscription_required: [403, 'An active Draftopus Cloud subscription is required to synchronize.'],
  account_changed: [403, 'Your signed-in account has changed. Reopen your local workspace.'],
  invalid: [400, 'The Cloud request is invalid.'],
  not_found: [404, 'This Cloud item is unavailable.'],
  conflict: [409, 'Another revision was saved. Keep your local changes and review the remote version.'],
  busy: [409, 'Another project is synchronizing. Retry shortly.'],
  maintenance_backlog: [503, 'Cloud is reclaiming space from earlier uploads. Your last revision is available. Retry shortly.'],
  rate_limit: [429, 'Cloud has received too many requests. Retry shortly.'],
  reservation_expired: [409, 'The upload expired. Prepare this revision again.'],
  incomplete: [409, 'The revision is incomplete. Retry the missing chunks.'],
  quota: [413, 'This change would exceed your account storage allowance. Your previous version is still available.'],
  too_large: [413, 'This request exceeds the transfer limit. Split the upload into smaller chunks.'],
  unavailable: [503, 'Project Cloud is currently unavailable. Your local project is preserved.'],
};
class CloudFault extends Error {
  constructor(code) { super(code); this.code = code; }
}
function fail(code) { throw new CloudFault(code); }
function json(value, status = 200, headers) {
  return Response.json(value, {status, headers: {...noCache, ...headers}});
}
function configuration(env) {
  const keepVersions = Number(env.DRAFTOPUS_CLOUD_HISTORY_VERSIONS);
  const gatewayKey=env.DRAFTOPUS_CLOUD_GATEWAY_KEY;
  if (env.DRAFTOPUS_CLOUD_STORAGE_ENABLED !== '1' || (!gatewayKey && !env.DRAFTOPUS_CLOUD_SERVICE_KEY)
      || !Number.isInteger(keepVersions) || keepVersions < 2 || keepVersions > 50) return null;
  let url;
  try { url = new URL(env.SUPABASE_URL); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
  const key = env.DRAFTOPUS_CLOUD_SERVICE_KEY;
  if (gatewayKey && !/^dcw_[a-f0-9]{64}$/.test(gatewayKey)) return null;
  const headers = gatewayKey ? {'X-Draftopus-Cloud-Key':gatewayKey} : {apikey:key};
  if (!gatewayKey && !key.startsWith('sb_secret_')) headers.Authorization = 'Bearer ' + key;
  const requestLimit=Number(env.DRAFTOPUS_CLOUD_WRITE_REQUESTS_PER_MINUTE || 240);
  if (!Number.isInteger(requestLimit) || requestLimit<20 || requestLimit>1200) return null;
  return { url: url.origin + (gatewayKey?'/functions/v1/draftopus-cloud':''), headers, keepVersions, requestLimit };
}
export function projectCloudConfigured(env) { return Boolean(configuration(env)); }
export function deletionConfigured(env) {
  return Boolean(configuration(env) && env.DRAFTOPUS_CLOUD_GATEWAY_KEY &&
    /^dad_[a-f0-9]{64}$/.test(env.DRAFTOPUS_ACCOUNT_DELETE_KEY || ''));
}

export async function eraseAccountIdentity(env, issuer, subject) {
  const config = configuration(env);
  if (!deletionConfigured(env) || config.url !== issuer+'/functions/v1/draftopus-cloud' ||
      (subject && !uuid.test(subject))) fail('unavailable');
  const result = await fetch(config.url + (subject ? '/auth/v1/admin/users/'+subject : '/account-deletion'), {
    method:subject?'DELETE':'HEAD',headers:{...config.headers,'X-Draftopus-Account-Delete-Key':env.DRAFTOPUS_ACCOUNT_DELETE_KEY},
    redirect:'manual',signal:AbortSignal.timeout(30_000),
  });
  if (result.status!==204) fail('unavailable');
}

export async function eraseAccountCloud(env, accountId, freeze) {
  const config = configuration(env);
  if (!deletionConfigured(env) || (accountId===null ? freeze : typeof accountId!=='string'||!accountId.length||accountId.length>256)) fail('unavailable');
  const paths = await rpc(config,'draftopus_erase_account',{owner_id:accountId,freeze_account:freeze});
  if (freeze) return false;
  if (!Array.isArray(paths) || !paths.every(path=>objectPath.test(path))) fail('unavailable');
  if (!paths.length) return true;
  const response = await fetch(config.url+'/storage/v1/object/'+bucket, {
    method:'DELETE',headers:{...config.headers,'Content-Type':'application/json'},body:JSON.stringify({prefixes:paths}),
    redirect:'manual',signal:AbortSignal.timeout(30_000),
  });
  if (!response.ok) fail('unavailable');
  return false;
}
export async function readCloudCapacity(env) {
  const config=configuration(env);
  if (!config) return {configured:false};
  const stats=await rpc(config,'draftopus_cloud_capacity',{});
  const capacityBytes=Number(env.DRAFTOPUS_CLOUD_CAPACITY_BYTES || 1_000_000_000);
  const egressBudget=Number(env.DRAFTOPUS_CLOUD_EGRESS_BYTES || 5_000_000_000);
  if (![capacityBytes,egressBudget].every(n=>Number.isSafeInteger(n)&&n>0)) fail('unavailable');
  const transferWarning=stats.projectDownloads30d>=egressBudget*.85;
  const historyBytes=Math.max(0,stats.versionBytes-stats.currentBytes);
  const growthBytes=stats.previousDayStorageBytes===null?null:stats.storageBytes-stats.previousDayStorageBytes;
  const growthWarning=growthBytes!==null && growthBytes>=capacityBytes*.1;
  const historyWarning=historyBytes>=capacityBytes*.25;
  return {...stats,configured:true,capacityBytes,egressBudget,warningPercent:85,transferWarning,
    historyBytes,growthBytes,growthWarning,historyWarning,
    warning:stats.storageBytes>=capacityBytes*.85||transferWarning||growthWarning||historyWarning};
}
export async function cloudCapacityCanSell(env) {
  try {
    const state=await readCloudCapacity(env);
    return state.configured && !state.warning && Number.isFinite(state.storageBytes) &&
      state.capacityBytes-state.storageBytes >= 2*cloudQuotaBytes;
  } catch {return false;}
}
// Called only from the existing administrator-authorized account details handler.
export async function projectCloudUsage(env,accountId) {
  const config=configuration(env);
  if (!config) return {configured:false,usedBytes:null,historyBytes:null,projectCount:null,lastCommitAt:null};
  const summary=await rpc(config,'draftopus_cloud_op',{owner_id:accountId,operation:'summary',params:{}});
  return {configured:true,usedBytes:summary.usedBytes,historyBytes:summary.historyBytes,
    projectCount:summary.projectCount,lastCommitAt:summary.lastCommitAt};
}
async function rpc(config, name, body) {
  const res = await fetch(config.url + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: {...config.headers, 'Content-Type':'application/json'},
    body: JSON.stringify(body), redirect: 'manual', signal: AbortSignal.timeout(20_000),
  });
  if (res.ok) return res.status===204 ? null : res.json();
  const fault = await res.json().catch(() => null);
  fail(Object.hasOwn(failures, fault?.message) ? fault.message : 'unavailable');
}
function integer(value) { return Number.isSafeInteger(value) && value >= 0; }
async function readBytes(request, max) {
  if (Number(request.headers.get('content-length')) > max) fail('too_large');
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > max) { await reader.cancel(); fail('too_large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of chunks) { bytes.set(part, offset); offset += part.byteLength; }
  return bytes;
}
async function readJson(request) {
  const bytes = await readBytes(request, 6 * 1024 * 1024);
  try { return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes)); } catch { fail('invalid'); }
}
function prepareData(body) {
  if (!body || !uuid.test(body.writeId) || !integer(body.baseRevision) || !sha256.test(body.manifestHash)
      || !Array.isArray(body.blobs) || !body.blobs.length || body.blobs.length > 50_000) fail('invalid');
  const catalog = Object.create(null);
  for (const item of body.blobs) {
    if (!item || !sha256.test(item.hash) || !integer(item.size) || item.size > chunkLimit
      || (Object.hasOwn(catalog,item.hash) && catalog[item.hash] !== item.size)) fail('invalid');
    catalog[item.hash] = item.size;
  }
  if (!Object.hasOwn(catalog,body.manifestHash)) fail('invalid');
  return {writeId:body.writeId,baseRevision:body.baseRevision,manifestHash:body.manifestHash,catalog,
    title:typeof body.title === 'string' ? body.title.slice(0,512) : ''};
}
function storageUrl(config,path,reading = false) {
  if (!objectPath.test(path)) fail('unavailable');
  return config.url + '/storage/v1/object/' + (reading ? 'authenticated/' : '') + bucket + '/' + path;
}
const hexDigest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  n=>n.toString(16).padStart(2,'0')).join('');
async function verifyRevisionManifest(config,projectId,item) {
  const stored = await fetch(storageUrl(config,item.objectPath,true),{
    headers:config.headers,redirect:'manual',signal:AbortSignal.timeout(45_000),
  });
  if (!stored.ok) fail('incomplete');
  const bytes = await readBytes(stored,chunkLimit);
  if (bytes.length!==item.size || await hexDigest(bytes)!==item.hash) fail('incomplete');
  let data;
  try { data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)); } catch { fail('invalid'); }
  if (data?.version!==1 || data.projectId!==projectId || !Array.isArray(data.content)
      || !data.content.length || !Array.isArray(data.files)) fail('invalid');
  const seen=new Set([item.hash]), ids=new Set();
  function checkParts(parts) {
    if (!Array.isArray(parts)) fail('invalid');
    for (const hash of parts) {
      if (!sha256.test(hash) || hash===item.hash || !Object.hasOwn(item.catalog,hash)) fail('incomplete');
      seen.add(hash);
    }
  }
  checkParts(data.content);
  for (const file of data.files) {
    if (typeof file?.id!=='string' || !file.id || ids.has(file.id)
       || typeof file.name!=='string' || typeof file.type!=='string') fail('invalid');
    ids.add(file.id); checkParts(file.chunks);
  }
  if (seen.size!==Object.keys(item.catalog).length) fail('invalid');
}
// Run on the worker's scheduled handler (or an operator-triggered maintenance job).
// Storage DELETE removes the actual bytes; SQL never deletes provider object metadata.
export async function maintainProjectCloud(env) {
  const config = configuration(env);
  if (!config) return {configured:false};
  const paths = await rpc(config,'draftopus_cloud_maintenance',{acknowledged:[]});
  if (!Array.isArray(paths) || !paths.every(path=>objectPath.test(path))) fail('unavailable');
  if (!paths.length) {
    await rpc(config,'draftopus_cloud_metric',{downloaded:null});
    return {configured:true,processed:0};
  }
  const response = await fetch(config.url+'/storage/v1/object/'+bucket, {
    method:'DELETE',headers:{...config.headers,'Content-Type':'application/json'},body:JSON.stringify({prefixes:paths}),
    redirect:'manual',signal:AbortSignal.timeout(30_000),
  });
  if (!response.ok) fail('unavailable');
  await rpc(config,'draftopus_cloud_maintenance',{acknowledged:paths});
  await rpc(config,'draftopus_cloud_metric',{downloaded:null});
  return {configured:true,processed:paths.length};
}
export async function projectCloudApi(request, env, access) {
  try {
    if (!access?.accountId) fail('unauthorized');
    const url = new URL(request.url);
    const path = url.pathname.slice('/api/project-cloud'.length).replace(/^\//,'');
    const parts = path.split('/').map(decodeURIComponent);
    const write = !['GET','HEAD'].includes(request.method);
    const asserted = request.headers.get('X-Draftopus-Account');
    if ((write || asserted !== null) && asserted !== access.accountId) fail('account_changed');
    if (write && request.headers.get('Origin') !== url.origin) fail('forbidden');
    const config = configuration(env);
    const canRead = Boolean(config && (access.recoveryAccess || (access.applicationAccess && access.cloudAccess)));
    const canWrite = Boolean(config && access.applicationAccess && access.cloudAccess);
    const canDelete = canRead;
    const call = (operation,params={}) => rpc(config,'draftopus_cloud_op',{
      owner_id:access.accountId,operation,params:{...params,requestLimit:config.requestLimit},
    });
    if (!path && request.method==='GET') {
      const received = canRead ? await call('status') : {usedBytes:0,historyBytes:0,projects:[]};
      const warn = Number(env.DRAFTOPUS_CLOUD_WARNING_PERCENT || 85);
      return json({...received,configured:Boolean(config),canRead,canWrite,canDelete,
        quotaBytes:cloudQuotaBytes,remainingBytes:Math.max(0,cloudQuotaBytes-received.usedBytes),
        historyVersions:config?.keepVersions??10,syncIntervalSeconds:30,paidThrough:access.paidThrough??null,
        prospectivePolicy:access.prospectivePolicy??null,scheduledCancelAt:access.scheduledCancelAt??null,
        recoveryUntil:access.recoveryUntil??null,policyAcceptedAt:access.policyAcceptedAt??null,policyOrderId:access.policyOrderId??null,
        noticeDeliveredAt:access.noticeDeliveredAt??null,deleteNotBefore:access.deleteNotBefore??null,
        warningPercent:Number.isFinite(warn) && warn>0 && warn<=100 ? warn : 85});
    }
    if (!config) fail('unavailable');
    if (write && request.method!=='DELETE' && access.applicationAccess && !access.cloudAccess) fail('subscription_required');
    if (request.method==='DELETE' ? !canDelete : write ? !canWrite : !canRead) fail('forbidden');
    const [group,id,action,rev] = parts;
    if (group==='projects' && id && id.length<=256 && !/[\/\\\x00-\x1f]/.test(id)) {
      if (parts.length===3 && action==='history' && request.method==='GET') return json(await call('history',{projectId:id}));
      if (parts.length===4 && action==='revisions' && /^[1-9]\d{0,14}$/.test(rev) && request.method==='GET')
        return json(await call('revision',{projectId:id,revision:Number(rev)}));
      if (parts.length===3 && action==='prepare' && request.method==='POST')
        return json(await call('prepare',{projectId:id,...prepareData(await readJson(request)),quotaBytes:cloudQuotaBytes}));
      if (parts.length===3 && action==='commit' && request.method==='POST') {
        const body = await readJson(request);
        if (!uuid.test(body?.writeId)) fail('invalid');
        const proof = await call('check_manifest',{projectId:id,writeId:body.writeId});
        if (proof.revision!==undefined) return json(proof);
        await verifyRevisionManifest(config,id,proof);
        return json(await call('commit',{projectId:id,writeId:body.writeId,keepVersions:config.keepVersions,quotaBytes:cloudQuotaBytes}));
      }
      if (parts.length===2 && request.method==='DELETE') {
        const body = await readJson(request);
        if (!integer(body?.baseRevision)) fail('invalid');
        return json(await call('delete',{projectId:id,baseRevision:body.baseRevision}));
      }
    }
    if (group==='uploads' && parts.length===3 && request.method==='PUT' && uuid.test(id) && sha256.test(action)) {
      const bytes = await readBytes(request,chunkLimit);
      const digest = await hexDigest(bytes);
      if (digest!==action) fail('invalid');
      const slot = await call('upload',{writeId:id,hash:action});
      if (bytes.length!==slot.size) fail('invalid');
      const stored = await fetch(storageUrl(config,slot.objectPath),{method:'POST',headers:{
        ...config.headers,'Content-Type':'application/octet-stream','x-upsert':'false',
      },body:bytes,redirect:'manual',signal:AbortSignal.timeout(45_000)});
      if (!stored.ok) {
        const error = await stored.json().catch(()=>null);
        if (!['Duplicate','ResourceAlreadyExists','KeyAlreadyExists'].includes(error?.code ?? error?.error)) fail('unavailable');
      }
      return json({hash:action,size:bytes.length});
    }
    if (group==='blobs' && parts.length===2 && request.method==='GET' && sha256.test(id)) {
      const item = await call('read',{hash:id});
      const stored = await fetch(storageUrl(config,item.objectPath,true),{
        headers:config.headers,redirect:'manual',signal:AbortSignal.timeout(45_000),
      });
      if (!stored.ok) fail('unavailable');
      return new Response(stored.body,{headers:{...noCache,'Content-Type':'application/octet-stream',
        'Content-Disposition':'attachment','Content-Length':String(item.size)}});
    }
    fail('not_found');
  } catch (error) {
    const code = error instanceof CloudFault ? error.code : 'unavailable';
    const [status,message] = failures[code];
    return json({code,error:message},status,['busy','rate_limit'].includes(code) ? {'Retry-After':'5'} : {});
  }
}
