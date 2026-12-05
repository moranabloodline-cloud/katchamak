import {demoLibraryApi} from './demo-projects.mjs';
import {validCloudLibrary} from '../src/lib/kachamak/cloud-write-validation.mjs';
import {applyLibraryNotePatch, validLibraryNotePatch} from '../src/lib/kachamak/cloud-note-patch.mjs';
import {libraryProjectCard} from '../src/lib/kachamak/library-projects.ts';
import {projectImageSrc} from '../src/lib/kachamak/project-image.ts';
import {originalImageId,originalImageLimit,originalImageType,validOriginalImageId} from '../src/lib/kachamak/original-image.ts';
import { measuredQuery } from './request-trace.mjs';
export {validCloudLibrary} from '../src/lib/kachamak/cloud-write-validation.mjs';

import {librarySaveLimit, librarySaveLimitMiB} from '../src/lib/kachamak/cloud-library-limits.ts';

const projectCopyRequestLimit = 20 * 1024 * 1024;
const libraryGzipType = 'application/vnd.katchamak.snapshot+gzip';
const libraryNotePatchType = 'application/vnd.katchamak.notes+json';
const libraryChangesType = 'application/vnd.katchamak.projects+json';
const libraryProjectId = /^[a-zA-Z0-9_-]{1,128}$/;
const validNoteWriteId = value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
class LibrarySizeError extends Error {}

async function readLibraryBytes(stream, limit = librarySaveLimit) {
  if (!stream) return new ArrayBuffer(0);
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        // Cancellation can also fail when the connection has already closed.
        await reader.cancel().catch(() => {});
        throw new LibrarySizeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return new Blob(chunks).arrayBuffer();
}

async function compressLibrarySnapshot(raw) {
  if (raw.size < 256 * 1024) return;
  try {
    const compressed = await new Response(raw.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    if (compressed.byteLength < raw.size) return compressed;
  } catch {
    // A valid save can still use the uncompressed storage format.
  }
}

async function libraryHash(value) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))].map(b => b.toString(16).padStart(2, '0')).join('');
}

function libraryCover(novel) {
  const src = novel && projectImageSrc(novel.gallery, novel.cover?.image);
  return typeof src === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(src) ? src : '';
}

function projectOverview(data, requested) {
  if (!data.snapshot) return data;
  const {novels, collections, editorAppearance, view, navigation, location} = data.snapshot;
  const include = new Set(requested);
  if (data.demoReplacement && include.has(data.demoReplacement.from)) {
    include.delete(data.demoReplacement.from);
    include.add(data.demoReplacement.to);
  }
  return {
    ...data,
    projectIndex: novels.map(novel => libraryProjectCard(novel,
      libraryCover(novel) ? '/api/library/covers/' + encodeURIComponent(novel.id) + '?v=' + data.revision : '')),
    snapshot: {novels:novels.filter(novel => include.has(novel.id)),collections,editorAppearance,view,navigation,location},
  };
}

async function pendingProjectCopies(bucket, folder) {
  const pending = [];
  let cursor;
  do {
    const page = await bucket.list({prefix:folder, include:['customMetadata'], cursor});
    for (const entry of page.objects) if (entry.customMetadata?.state === 'pending') pending.push(entry.key.slice(folder.length));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return pending;
}

async function projectCopies({ request, url, env, account, prefix, q, json }) {
  const folder = prefix + 'project-copies/';
  const id = url.searchParams.get('id');
  const bucket = env.BUCKET;
  if (id !== null && !/^[a-f0-9]{64}$/.test(id)) return json({error:'Invalid copy ID.'},400);
  if (request.method === 'GET') {
    if (id) {
      const copy = await bucket.get(folder + id);
      return json({novel: copy?.customMetadata?.state === 'pending' ? JSON.parse(await copy.text()) : null});
    }
    return json({pending:await pendingProjectCopies(bucket, folder)});
  }
  if (request.method !== 'POST') return json({error:'Method not allowed.'},405);
  if (id) {
    const copy = await bucket.head(folder + id);
    if (!copy) return json({error:'Project copy not found.'},404);
    if (copy.customMetadata?.state === 'pending') {
      // Keep only the receipt so a retry cannot recreate a delivered copy.
      await bucket.put(folder + id, '', {onlyIf:{etagMatches:copy.etag}, customMetadata:{state:'delivered'}});
    }
    return json({received:true});
  }
  if (account.role !== 'admin') return json({error:'Administrator access required.'},403);
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return json({error:'JSON required.'},415);
  let input;
  try { input = JSON.parse(new TextDecoder().decode(await readLibraryBytes(request.body, projectCopyRequestLimit))); }
  catch (error) { return json({error:'The project copy is invalid or exceeds 20 MB.'},error instanceof LibrarySizeError ? 413 : 400); }
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const source = input?.novel;
  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
      !validCloudLibrary({novels:[source],collections:[]})) return json({error:'Enter a valid account email and choose a Draftopus project.'},400);
  const {results: recipients} = await q(
    "SELECT id FROM accounts WHERE lower(trim(email))=? AND status='active' LIMIT 2", email,
  ).all();
  if (recipients.length !== 1 || recipients[0].id === account.id)
    return json({error:'Choose the exact email of a different active Draftopus account.'},400);
  const target = recipients[0].id;
  const copyId = await libraryHash(JSON.stringify([account.id, source.id, target]));
  const key = 'accounts/' + await libraryHash(target) + '/project-copies/' + copyId;
  const novel = {...source,id:copyId,trash:[],archived:false,createdAt:Date.now(),updatedAt:Date.now()};
  delete novel.demo;
  const written = await bucket.put(key, JSON.stringify(novel), {
    onlyIf:{etagDoesNotMatch:'*'},
    customMetadata:{state:'pending'},
  });
  const status = written ? 'pending' : (await bucket.head(key))?.customMetadata?.state;
  if (status !== 'pending' && status !== 'delivered') return json({error:'The copy could not be confirmed.'},503);
  return json({status,email});
}

// Included in the Sites Worker with accountApi; all keys are private to the authenticated account.
export async function cloudLibraryApi(request, env, measure, principal) {
  const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } });
  try {
    const url = new URL(request.url);
    const gate = await accountApi(new Request(new URL('/api/account', url), { headers: request.headers }), env, measure, principal);
    if (!gate.ok) return gate;
    const account = await gate.json();
    if (principal?.independent && !account.license.active) return json({ error: 'An active Draftopus license is required for the writing workspace.' }, 403);
    const copiesRequest = url.pathname === '/api/library/project-copies';
    const receiveCopies = copiesRequest && request.method === 'POST' && url.searchParams.get('receive') === '1';
    if (!copiesRequest && account.libraryPersistence === 'local' && !['GET','HEAD'].includes(request.method)) {
      return json({error:'This library saves on your device. Select a project in Cloud storage to synchronize it.'}, 403);
    }
    if (!env.BUCKET) return json({ error: 'Cloud storage is unavailable.' }, 503);
    const { id } = account;
    const expected=request.headers.get('X-Katchamak-Account');
    if((expected&&expected!==id)||(request.method!=='GET'&&!expected))return json({error:'Your signed-in account changed. Reopen the library before saving.',accountChanged:true},409);
    const hash = await libraryHash(id);
    const prefix = `accounts/${hash}/`;
    const q = (sql, ...args) => measuredQuery(env.DB, sql, args, measure);
    if (copiesRequest) {
      if (expected !== id || request.method !== 'GET' && request.headers.get('Origin') !== url.origin)
        return json({error:'Invalid project copy request.'},403);
      if (!receiveCopies) return await projectCopies({request,url,env,account,prefix,q,json});
      if (account.libraryPersistence === 'local') return json({error:'Receive copies on your device.'},403);
    }
    const record = await q('SELECT * FROM cloud_libraries WHERE account_id = ?', id).first();
    const revision = record?.revision ?? 0;
    const previousWriteId = record?.snapshot_key?.match(/-note-([0-9a-f-]{36})\.json(?:\.gz)?$/)?.[1];
    const readSnapshot = async () => {
      if (!record?.snapshot_key) return { novels: [], collections: [] };
      const read = () => env.BUCKET.get(record.snapshot_key);
      const object = await (measure ? measure('r2.readSnapshot', read) : read());
      if (!object) throw new Error('The saved library could not be read. Please retry.');
      if (record.snapshot_key.endsWith('.json.gz')) {
        const bytes = await readLibraryBytes(object.body.pipeThrough(new DecompressionStream('gzip')));
        return JSON.parse(new TextDecoder().decode(bytes));
      }
      return JSON.parse(await object.text());
    };
    const overview = url.searchParams.get('overview') === '1';
    const requestedProjects = url.searchParams.get('projects')?.split(',') ?? [];
    if (overview && !requestedProjects.every(projectId => libraryProjectId.test(projectId))) return json({error:'Invalid project ID.'},400);
    const libraryJson = (value, status = 200) => json(overview && status === 200 ? projectOverview(value, requestedProjects) : value, status);
    if (request.method !== 'GET') {
      if (request.headers.get('Origin') !== url.origin) return json({ error: 'Invalid request origin.' }, 403);
    }
    const writeSnapshot=async(value,baseRevision,compressed,writeId)=>{
      if (!record) {
        await q('INSERT INTO cloud_libraries (account_id, revision, updated_at) VALUES (?, 0, 0) ON CONFLICT(account_id) DO NOTHING', id).run();
      }
      const key = prefix + 'library/' + Date.now() + '-' + crypto.randomUUID() + (writeId ? '-note-' + writeId : '') + (compressed ? '.json.gz' : '.json');
      const httpMetadata = compressed ? { contentType: 'application/json', contentEncoding: 'gzip' } : { contentType: 'application/json' };
      const write = () => env.BUCKET.put(key, compressed ?? (typeof value === 'string' ? value : JSON.stringify(value)), { httpMetadata });
      await (measure ? measure('r2.writeSnapshot', write) : write());
      const updatedAt = Date.now();
      const result = await q('UPDATE cloud_libraries SET snapshot_key = ?, revision = revision + 1, updated_at = ? WHERE account_id = ? AND revision = ?', key, updatedAt, id, baseRevision).run();
      if (result.meta.changes !== 1) { await env.BUCKET.delete(key); return null; }
      return {revision:baseRevision+1,updatedAt,...(writeId ? {writeId} : {})};
    };
    if (receiveCopies) {
      const folder = prefix + 'project-copies/';
      const [snapshot, pending] = await Promise.all([readSnapshot(), pendingProjectCopies(env.BUCKET, folder)]);
      const novels = snapshot.novels.slice();
      const receipts = [];
      for (const projectId of pending) {
        if (!/^[a-f0-9]{64}$/.test(projectId)) continue;
        const copy = await env.BUCKET.get(folder + projectId);
        if (copy?.customMetadata?.state !== 'pending') continue;
        if (!novels.some(novel => novel.id === projectId)) {
          const novel = JSON.parse(await copy.text());
          if (novel?.id !== projectId || !validCloudLibrary({novels:[novel],collections:[]})) continue;
          novels.push(novel);
        }
        receipts.push([projectId, copy.etag]);
      }
      let state = {revision};
      const next = {...snapshot, novels};
      if (novels.length !== snapshot.novels.length) {
        const raw = new Blob([JSON.stringify(next)]);
        if (raw.size + 128 > librarySaveLimit) return json({error:'There is not enough space to receive these project copies.'},413);
        state = await writeSnapshot(next, revision, await compressLibrarySnapshot(raw));
        if (!state) return json({error:'A newer library revision is available.',conflict:true},409);
      }
      await Promise.allSettled(receipts.map(([projectId, etag]) =>
        env.BUCKET.put(folder + projectId, '', {onlyIf:{etagMatches:etag},customMetadata:{state:'delivered'}})));
      return libraryJson({...state,snapshot:next});
    }
    if(url.pathname==='/api/library/demo'||url.pathname.startsWith('/api/library/demo/'))return await demoLibraryApi({request,env,account,prefix,revision,readSnapshot,writeSnapshot,json:libraryJson,q});
    const projectResource = url.pathname.match(/^\/api\/library\/(projects|covers)\/([a-zA-Z0-9_-]{1,128})$/);
    if (projectResource && request.method === 'GET') {
      const [,resource,projectId] = projectResource;
      const project = (await readSnapshot()).novels.find(novel => novel.id === projectId);
      if (resource === 'projects') return json({revision, project:project ?? null});
      const src = libraryCover(project);
      if (!src) return json({error:'Cover not found.'},404);
      const comma = src.indexOf(',');
      return new Response(Uint8Array.from(atob(src.slice(comma + 1)), character => character.charCodeAt(0)), {
        headers: {'Content-Type':src.slice(5,src.indexOf(';')), 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'},
      });
    }
    if (url.pathname === '/api/library') {
      if (request.method === 'GET') {
        const knownRevision = url.searchParams.get('revision');
        const state = { revision, updatedAt: record?.updated_at ?? 0, ...(previousWriteId ? { writeId: previousWriteId } : {}) };
        // A lost response can be acknowledged directly from the committed revision pointer.
        if (previousWriteId && knownRevision === String(revision - 1) && url.searchParams.get('writeId') === previousWriteId) {
          return json({ ...state, confirmedWrite: true });
        }
        if (knownRevision === String(revision)) return json({ ...state, unchanged: true });
        return libraryJson({ ...state, snapshot: await readSnapshot() });
      }
      if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
      const contentType = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
      const noteSave = contentType === libraryNotePatchType;
      const projectSave = contentType === libraryChangesType;
      if (contentType !== 'application/json' && contentType !== libraryGzipType && !noteSave && !projectSave) return json({ error: 'Unsupported library encoding.' }, 415);
      const invalidLibrary = () => json({ error: 'Invalid library. Existing data was preserved.' }, 400);
      const libraryTooLarge = () => json({ error: `Your account library exceeds the ${librarySaveLimitMiB} MiB save limit. Export a backup to preserve your unsaved edits.` }, 413);
      let wireBytes;
      try {
        wireBytes = await readLibraryBytes(request.body);
      } catch (error) {
        if (error instanceof LibrarySizeError) return libraryTooLarge();
        throw error;
      }
      let body;
      let compressed;
      try {
        if (contentType === libraryGzipType) {
          const header = request.headers.get('X-Katchamak-Revision') ?? '';
          const baseRevision = Number(header);
          if (!/^\d+$/.test(header) || !Number.isSafeInteger(baseRevision)) return invalidLibrary();
          const overhead = JSON.stringify({ revision: baseRevision, snapshot: null }).length - 4;
          const decoded = new Blob([wireBytes]).stream().pipeThrough(new DecompressionStream('gzip'));
          const bytes = await readLibraryBytes(decoded, librarySaveLimit - overhead);
          body = { revision: baseRevision, snapshot: JSON.parse(new TextDecoder().decode(bytes)) };
          if (wireBytes.byteLength < bytes.byteLength) compressed = wireBytes;
        } else {
          body = JSON.parse(new TextDecoder().decode(wireBytes));
        }
      } catch (error) {
        if (error instanceof LibrarySizeError) return libraryTooLarge();
        return json({ error: 'Invalid library data.' }, 400);
      }
      if (!Number.isSafeInteger(body?.revision) || body.revision < 0) return invalidLibrary();
      if (noteSave || projectSave) {
        if (!validNoteWriteId(body.writeId) || noteSave && !validLibraryNotePatch(body.notePatch)) return invalidLibrary();
      } else if (!validCloudLibrary(body.snapshot)) return invalidLibrary();
      if (body.revision !== revision) return json({ error: 'A newer library revision is available.', conflict: true }, 409);
      let value = body.snapshot;
      if (noteSave || projectSave) {
        const base = await readSnapshot();
        if (noteSave) {
          value = applyLibraryNotePatch(base, body.notePatch);
          if (!value) return json({ error: 'These note changes require a project save.', notePatchUnsupported: true }, 422);
        } else {
          const {upsert, remove, collections, editorAppearance} = body;
          if (!Array.isArray(upsert) || !Array.isArray(remove) || !Array.isArray(collections) ||
              !validCloudLibrary({novels:upsert,collections:[]}) ||
              !remove.every(projectId => typeof projectId === 'string' && libraryProjectId.test(projectId))) return invalidLibrary();
          const deleted = new Set(remove);
          const changes = new Map(upsert.map(novel => [novel.id, novel]));
          if (deleted.size !== remove.length || remove.some(projectId => changes.has(projectId) || !base.novels.some(novel => novel.id === projectId))) return invalidLibrary();
          const novels = [];
          for (const novel of base.novels) {
            if (!deleted.has(novel.id)) novels.push(changes.get(novel.id) ?? novel);
            changes.delete(novel.id);
          }
          value = {...base,novels:[...novels,...changes.values()],collections,editorAppearance};
        }
        for (const field of ['view', 'navigation', 'location']) {
          if (Object.hasOwn(body, field)) value[field] = body[field];
        }
        if (!validCloudLibrary(value)) return invalidLibrary();
        const serialized = JSON.stringify(value);
        const raw = new Blob([serialized]);
        const overhead = JSON.stringify({ revision, snapshot: null }).length - 4;
        if (raw.size + overhead > librarySaveLimit) return libraryTooLarge();
        compressed = await compressLibrarySnapshot(raw);
        value = serialized;
      }
      const saved = await writeSnapshot(value, body.revision, compressed, noteSave || projectSave ? body.writeId : undefined);
      return saved?json(saved):json({error:'A newer library revision is available.',conflict:true},409);
    }
    const match = url.pathname.match(/^\/api\/library\/files\/([a-zA-Z0-9_-]{1,128})(?:\/([a-zA-Z0-9_-]{1,128}))?$/);
    if (!match) return json({ error: 'Not found.' }, 404);
    const [, projectId, fileId] = match;
    if (!(await readSnapshot()).novels.some(n => n.id === projectId)) return json({ error: 'Project not found.' }, 404);
    const filePrefix = prefix + 'files/' + projectId + '/';
    if (request.method === 'GET' && fileId) {
      const object = await env.BUCKET.get(filePrefix + fileId);
      if (!object) return json({ error: 'File not found.' }, 404);
      const type = validOriginalImageId(fileId) ? object.httpMetadata?.contentType : undefined;
      return new Response(await object.arrayBuffer(), { headers: { 'Content-Type': type || 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(object.customMetadata?.name || 'attachment')}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
    }
    if (request.method === 'GET') {
      const files = []; let cursor;
      do { const page = await env.BUCKET.list({ prefix: filePrefix, include: ['customMetadata'], cursor }); files.push(...page.objects.map(o => ({ id: o.key.slice(filePrefix.length), name: o.customMetadata?.name || 'attachment', size: o.size }))); cursor = page.truncated ? page.cursor : undefined; } while (cursor);
      return json({ files });
    }
    if (request.method === 'POST' && !fileId) {
      const data = await request.formData(); const file = data.get('file');
      if (!file || typeof file === 'string' || file.size > 20 * 1024 * 1024) return json({ error: 'Choose a file up to 20 MB.' }, 400);
      if (data.get('galleryOriginal') === '1') {
        if (!file.size || file.size > originalImageLimit) return json({error:'Choose a PNG, JPEG or WebP image up to 20 MB.'},400);
        const bytes = await file.arrayBuffer();
        const contentType = originalImageType(new Uint8Array(bytes,0,Math.min(12,bytes.byteLength)));
        if (!contentType) return json({error:'Choose a PNG, JPEG or WebP image up to 20 MB.'},400);
        const id = await originalImageId(bytes);
        await env.BUCKET.put(filePrefix + id, bytes, {
          onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType},customMetadata:{name:file.name.slice(0,255)},
        });
        return json({id});
      }
      const attachmentId = crypto.randomUUID();
      await env.BUCKET.put(filePrefix + attachmentId, await file.arrayBuffer(), { customMetadata: { name: file.name.slice(0, 255) } });
      return json({ id: attachmentId });
    }
    return json({ error: 'Method not allowed.' }, 405);
  } catch (error) { console.error('Cloud library request failed', error); return json({ error: 'Cloud storage could not complete this request. Your previous save is preserved. Retry saving.' }, 503); }
}
