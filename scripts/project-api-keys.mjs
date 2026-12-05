import { paragraphs } from './note-paragraphs.mjs';
import { projectCloudApi } from './project-cloud-runtime.mjs';
import { openStoredLibrary, savedLibraryKey } from './library-storage.mjs';

const privateHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const productionOrigin = 'https://app.draftopus.com';
const legacyOrigin = 'https://nikola-novel-studio.morana-bloodline.chatgpt.site';
const projectApiOrigins = new Set([productionOrigin, legacyOrigin]);
const projectApiPath = '/api/v1/projects/';
const managementPath = /^\/api\/projects\/([^/]+)\/api-keys(?:\/([0-9a-f-]{36}))?$/;
const readPath = new RegExp('^' + projectApiPath + '([^/]+)$');
const tokenPattern = /^Bearer (dp_[a-f0-9]{64})$/i;
const hashPattern = /^[a-f0-9]{64}$/;
const maxProjectBytes = 20 * 1024 * 1024;
const maxChunkBytes = 4 * 1024 * 1024;
const maxKeysPerProject = 20;
const maxReadsPerMinute = 30;
const keyFields = 'id, name, prefix, created_at AS createdAt';
const syncReason = 'Sync this project to Draftopus Cloud to create an API key.';
const licenseReason = 'An active Draftopus license is required to create a project API key.';
const unavailableReason = 'The saved project could not be read. Try again shortly.';

function json(data, status = 200, headers) {
  return Response.json(data, { status, headers: { ...privateHeaders, ...headers } });
}
class ProjectFault extends Error {
  constructor(message, status = 503) { super(message); this.status = status; }
}
function errorResponse(error, headers) {
  return error instanceof ProjectFault ? json({ error: error.message }, error.status, headers) : json({ error: unavailableReason }, 503, headers);
}
function parseProjectPath(path, pattern) {
  const match = pattern.exec(path);
  if (!match) return null;
  let id;
  try { id = decodeURIComponent(match[1]); } catch { return null; }
  if (!id || id.length > 256 || /[/\\\x00-\x1f\x7f]/.test(id)) return null;
  return { id, keyId: match[2] };
}
function hex(bytes) {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
async function digest(bytes) {
  return hex(await crypto.subtle.digest('SHA-256', bytes));
}
const encode = value => new TextEncoder().encode(value);

async function limitedBytes(stream, limit) {
  if (!stream) throw new ProjectFault(unavailableReason);
  const reader = stream.getReader(), chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new ProjectFault('This request exceeds the project API size limit.', 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
const decodedJson = bytes => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));

async function legacyProject(env, owner, projectId) {
  const row = await env.DB.prepare('SELECT snapshot_key FROM cloud_libraries WHERE account_id=?').bind(owner).first();
  if (!row?.snapshot_key) return null;
  const prefix = 'accounts/' + await digest(encode(owner)) + '/library/';
  const key = row.snapshot_key;
  if (!savedLibraryKey(key, prefix)) throw new ProjectFault(unavailableReason);
  if (key.endsWith('-index.json')) {
    const novel = await openStoredLibrary(env.BUCKET, prefix, key).loadProject(projectId);
    if (novel && new Blob([JSON.stringify(novel)]).size > maxProjectBytes) {
      throw new ProjectFault('This project exceeds the project API size limit.', 413);
    }
    return novel;
  }
  const object = await env.BUCKET?.get(key);
  if (!object?.body) throw new ProjectFault(unavailableReason);
  const stream = key.endsWith('.gz') ? object.body.pipeThrough(new DecompressionStream('gzip')) : object.body;
  const snapshot = decodedJson(await limitedBytes(stream, maxProjectBytes));
  return snapshot.novels.find(novel => novel?.id === projectId) ?? null;
}

export async function cloudProject(request, env, access, projectId, details = false) {
  // Use only paths derived on the server. The private storage gateway checks the owner on every operation.
  async function read(path) {
    const url = new URL('/api/project-cloud' + path, request.url);
    const response = await projectCloudApi(new Request(url), env, { ...access, recoveryAccess: false });
    if (!response.ok) throw new ProjectFault(unavailableReason);
    return response;
  }
  const status = await (await read('')).json();
  if (!status.configured || !status.canRead) return null;
  const head = status.projects.find(item => item.projectId === projectId && !item.deleted);
  if (!head) return null;
  if (!Number.isSafeInteger(head.revision) || head.revision < 1) throw new ProjectFault(unavailableReason);
  const revision = await (await read('/projects/' + encodeURIComponent(projectId) + '/revisions/' + head.revision)).json();
  if (revision.revision !== head.revision || !Array.isArray(revision.blobs)) throw new ProjectFault(unavailableReason);
  const sizes = new Map(revision.blobs.map(blob => [blob.hash, blob.size]));
  function chunkSize(hash) {
    const size = sizes.get(hash);
    if (!hashPattern.test(hash) || !Number.isSafeInteger(size) || size < 1 || size > maxChunkBytes) throw new ProjectFault(unavailableReason);
    return size;
  }
  async function chunk(hash) {
    const size = chunkSize(hash);
    const response = await read('/blobs/' + hash);
    const bytes = await limitedBytes(response.body, size);
    if (bytes.length !== size || await digest(bytes) !== hash) throw new ProjectFault(unavailableReason);
    return bytes;
  }
  const manifest = decodedJson(await chunk(revision.manifestHash));
  if (manifest.version !== 1 || manifest.projectId !== projectId || !Array.isArray(manifest.content) || !manifest.content.length) {
    throw new ProjectFault(unavailableReason);
  }
  // Rehydrate the committed project JSON only. Attachment blobs are never requested.
  const size = manifest.content.reduce((total, hash) => total + chunkSize(hash), 0);
  if (size > maxProjectBytes) throw new ProjectFault('This project exceeds the project API size limit.', 413);
  const content = [];
  const verified = new Map();
  for (const hash of manifest.content) {
    if (!verified.has(hash)) verified.set(hash, await chunk(hash));
    content.push(verified.get(hash));
  }
  const novel = decodedJson(await new Blob(content).arrayBuffer());
  if (novel?.id !== projectId) throw new ProjectFault(unavailableReason);
  return details ? {novel, revision:head.revision, manifest, blobs:revision.blobs} : novel;
}

export async function savedProject(request, env, access, projectId, requiredSource) {
  if (!access.applicationAccess) return { reason: licenseReason };
  let novel, source;
  if ((!requiredSource || requiredSource === 'legacy') && access.libraryPersistence === 'legacy') {
    novel = await legacyProject(env, access.accountId, projectId);
    source = 'legacy';
  }
  if (!novel && (!requiredSource || requiredSource === 'cloud') && access.cloudAccess) {
    novel = await cloudProject(request, env, access, projectId);
    source = 'cloud';
  }
  if (!novel) return { reason: syncReason };
  if (novel.archived || (novel.demo && !novel.demo.source)) {
    return { reason: 'API keys are available for your active original projects.' };
  }
  if (!novel.sections || typeof novel.title !== 'string') throw new ProjectFault(unavailableReason);
  return { novel, source };
}
function projectDocument(novel) {
  const notes = [];
  for (const section of ['binder', 'codex']) {
    if (novel.hiddenSections?.includes(section) || novel.hiddenTabs?.includes(section)) continue;
    const stack = (novel.sections[section] ?? []).map(node => ({ node, parentId: null })).reverse();
    while (stack.length) {
      const { node, parentId } = stack.pop();
      if (!node || node.hidden) continue;
      if (typeof node.id !== 'string' || typeof node.title !== 'string') throw new ProjectFault(unavailableReason);
      notes.push({ id: node.id, section, parentId, title: node.title, text: paragraphs(node.content).join('\n') });
      const children = node.children ?? [];
      for (let i = children.length - 1; i >= 0; i--) stack.push({ node: children[i], parentId: node.id });
    }
  }
  return { id: novel.id, title: novel.title, notes };
}
async function readName(request) {
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ProjectFault('Send the key name as JSON.', 415);
  }
  if (!request.body) throw new ProjectFault('Enter a valid key name.', 400);
  const bytes = await limitedBytes(request.body, 2048);
  let value;
  try { value = decodedJson(bytes); } catch { throw new ProjectFault('Enter a valid key name.', 400); }
  const name = typeof value?.name === 'string' ? value.name.trim() : '';
  if (!name || name.length > 80 || /[\x00-\x1f\x7f]/.test(name)) throw new ProjectFault('Enter a key name of 1 to 80 characters.', 400);
  return name;
}

export async function manageProjectApiKeys(request, env, access) {
  const url = new URL(request.url);
  const route = parseProjectPath(url.pathname, managementPath);
  if (!route) return json({ error: 'Project API route not found.' }, 404);
  if (!access?.accountId) return json({ error: 'Sign in to manage project API keys.' }, 401);
  const { id: projectId, keyId } = route;
  const owner = access.accountId;
  const methods = keyId ? ['DELETE'] : ['GET', 'POST'];
  if (!methods.includes(request.method)) return json({ error: 'Method not allowed.' }, 405, { Allow: methods.join(', ') });
  const assertedOwner = request.headers.get('X-Draftopus-Account');
  if ((assertedOwner !== null && assertedOwner !== owner) ||
      (request.method !== 'GET' && (request.headers.get('Origin') !== url.origin || assertedOwner !== owner))) {
    return json({ error: 'Your account or request origin changed. Reopen Project Settings.' }, 403);
  }
  try {
    if (keyId) {
      const result = await env.DB.prepare('DELETE FROM project_api_keys WHERE account_id=? AND project_id=? AND id=?')
        .bind(owner, projectId, keyId).run();
      return result.meta.changes ? json({ revoked: true }) : json({ error: 'Project key not found.' }, 404);
    }
    if (request.method === 'GET') {
      const { results: keys } = await env.DB.prepare('SELECT ' + keyFields + ' FROM project_api_keys WHERE account_id=? AND project_id=? ORDER BY created_at DESC,id')
        .bind(owner, projectId).all();
      let reason = keys.length >= maxKeysPerProject ? 'Revoke an existing key before creating another.' : '';
      if (!reason) {
        try { reason = (await savedProject(request, env, access, projectId)).reason; }
        catch (error) { reason = error instanceof ProjectFault ? error.message : unavailableReason; }
      }
      // Both published hosts use the same keys and project storage. Keep other environments local to their own data.
      const apiOrigin = projectApiOrigins.has(url.origin) ? productionOrigin : url.origin;
      return json({ keys, endpoint: apiOrigin + projectApiPath + encodeURIComponent(projectId), canCreate: !reason, ...(reason ? { reason } : {}) });
    }
    const name = await readName(request);
    const { source, reason } = await savedProject(request, env, access, projectId);
    if (reason) return json({ error: reason }, 403);
    const secret = 'dp_' + hex(crypto.getRandomValues(new Uint8Array(32)));
    const key = { id: crypto.randomUUID(), name, prefix: secret.slice(0, 11), createdAt: Date.now() };
    const ownerKind = access.libraryPersistence === 'legacy' ? 'legacy' : 'independent';
    const inserted = await env.DB.prepare(
      'INSERT INTO project_api_keys(id,account_id,project_id,owner_kind,source,name,prefix,key_hash,created_at) ' +
      'SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM project_api_keys WHERE account_id=? AND project_id=?) < ?'
    ).bind(key.id, owner, projectId, ownerKind, source, name, key.prefix, await digest(encode(secret)), key.createdAt, owner, projectId, maxKeysPerProject).run();
    if (!inserted.meta.changes) return json({ error: 'Revoke an existing key before creating another.' }, 409);
    return json({ key, secret }, 201);
  } catch (error) { return errorResponse(error); }
}

export async function readProjectWithApiKey(request, env, resolveAccess) {
  const url = new URL(request.url);
  const route = parseProjectPath(url.pathname, readPath);
  const origin = request.headers.get('Origin');
  const allowedOrigin = projectApiOrigins.has(url.origin) && projectApiOrigins.has(origin);
  const preflight = request.method === 'OPTIONS';
  const cors = { Vary: preflight ? 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers' : 'Origin' };
  if (allowedOrigin) {
    cors['Access-Control-Allow-Origin'] = origin;
    cors['Access-Control-Expose-Headers'] = 'Retry-After, WWW-Authenticate';
  }
  const respond = (data, status, headers) => json(data, status, { ...cors, ...headers });
  if (!route) return respond({ error: 'Project API route not found.' }, 404);
  if (preflight && allowedOrigin && request.headers.get('Access-Control-Request-Method') === 'GET') {
    const requested = request.headers.get('Access-Control-Request-Headers');
    if (!requested || requested.split(',').every(header => header.trim().toLowerCase() === 'authorization')) {
      return new Response(null, { status: 204, headers: {
        ...privateHeaders, ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'Authorization',
      } });
    }
  }
  if (request.method !== 'GET') return respond({ error: 'This project API is read-only.' }, 405, { Allow: 'GET' });
  const invalidKey = () => respond({ error: 'A valid project API key is required.' }, 401, { 'WWW-Authenticate': 'Bearer realm="Draftopus"' });
  const token = tokenPattern.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!token) return invalidKey();
  try {
    const row = await env.DB.prepare('SELECT id,account_id,source,owner_kind FROM project_api_keys WHERE project_id=? AND key_hash=?')
      .bind(route.id, await digest(encode(token))).first();
    if (!row) return invalidKey();
    const minute = Math.floor(Date.now() / 60000);
    const used = await env.DB.prepare(
      'UPDATE project_api_keys SET read_count=CASE WHEN read_window=? THEN read_count+1 ELSE 1 END,read_window=? ' +
      'WHERE id=? AND (read_window<>? OR read_count<?)'
    ).bind(minute, minute, row.id, minute, maxReadsPerMinute).run();
    if (!used.meta.changes) return respond({ error: 'Too many project reads. Try again in a minute.' }, 429, { 'Retry-After': '60' });
    const access = await resolveAccess(row.account_id, row.source, row.owner_kind);
    if (!access || access.accountId !== row.account_id || !access.applicationAccess) return invalidKey();
    const { novel } = await savedProject(request, env, access, route.id, row.source);
    if (!novel) return respond({ error: 'The saved project is unavailable.' }, 404);
    const project = projectDocument(novel);
    // During a long storage read the owner may have revoked this key.
    if (!await env.DB.prepare('SELECT id FROM project_api_keys WHERE id=?').bind(row.id).first()) return invalidKey();
    return respond({ project });
  } catch (error) { return errorResponse(error, cors); }
}
