import {demoLibraryApi} from './demo-projects.mjs';
import {validCloudLibrary, validCloudLibraryMetadata} from '../src/lib/kachamak/cloud-write-validation.mjs';
import {applyLibraryNotePatch, validLibraryNotePatch} from '../src/lib/kachamak/cloud-note-patch.mjs';
import {libraryCover, openStoredLibrary, storedProjectCard} from './library-storage.mjs';
import {originalImageId,originalImageLimit,originalImageType,validOriginalImageId} from '../src/lib/kachamak/original-image.ts';
import { measuredQuery, measuredBatch } from './request-trace.mjs';
export {validCloudLibrary} from '../src/lib/kachamak/cloud-write-validation.mjs';

import {libraryRequestLimit, libraryRequestLimitMiB} from '../src/lib/kachamak/cloud-library-limits.ts';

const projectCopyRequestLimit = 20 * 1024 * 1024;
const libraryGzipType = 'application/vnd.katchamak.snapshot+gzip';
const libraryNotePatchType = 'application/vnd.katchamak.notes+json';
const libraryChangesType = 'application/vnd.katchamak.projects+json';
const libraryProjectId = /^[a-zA-Z0-9_-]{1,128}$/;
const validNoteWriteId = value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
class LibrarySizeError extends Error {}

async function readLibraryBytes(stream, limit = libraryRequestLimit) {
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

function projectEntry(novel) {
  return {card: storedProjectCard(novel), novel};
}

function projectOverview(snapshot, projects, revision) {
  const {novels, collections, editorAppearance, view, navigation, location} = snapshot;
  return {
    snapshot: {novels, collections, editorAppearance, view, navigation, location},
    projectIndex: projects.map(({card}) => ({
      ...card, coverImage: card.coverImage ? card.coverImage + '?v=' + revision : '',
    })),
  };
}

function mergeProjectEntries(projects, upsert, remove = []) {
  const remaining = new Map(upsert.map(novel => [novel.id, novel]));
  const deleted = new Set(remove);
  const entries = [];
  for (const entry of projects) {
    const id = entry.card.id;
    if (!deleted.has(id)) entries.push(remaining.has(id) ? projectEntry(remaining.get(id)) : entry);
    remaining.delete(id);
  }
  return [...entries, ...Array.from(remaining.values(), projectEntry)];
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
export async function cloudLibraryApi(request, env, measure, principal, externalWrite) {
  const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } });
  try {
    const url = new URL(request.url);
    const gate = await accountApi(new Request(new URL('/api/account', url), { headers: request.headers }), env, measure, principal);
    if (!gate.ok) return gate;
    const account = await gate.json();
    if (principal?.independent && !principal.legacyLibrary && !account.license.active) return json({ error: 'An active Draftopus license is required for the writing workspace.' }, 403);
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
    const previousWriteId = record?.snapshot_key?.match(/-note-([0-9a-f-]{36})(?:-index)?\.json(?:\.gz)?$/)?.[1];
    const storage = openStoredLibrary(env.BUCKET, prefix + 'library/', record?.snapshot_key, measure);
    const overview = url.searchParams.get('overview') === '1';
    const requestedProjects = new Set((url.searchParams.get('projects') ?? '').split(',').filter(Boolean));
    if (overview && [...requestedProjects].some(projectId => !libraryProjectId.test(projectId))) return json({error:'Invalid project ID.'},400);
    const readEntries = (projects, predicate) => storage.readProjects(predicate ? projects.filter(predicate) : projects);
    async function libraryResponse(state, metadata, projects) {
      if (overview) {
        const novels = await readEntries(projects, entry => requestedProjects.has(entry.card.id));
        return json({...state, ...projectOverview({...metadata, novels}, projects, state.revision)});
      }
      // Compatibility responses stream projects without assembling the whole library in memory.
      async function* parts() {
        const savedMetadata = JSON.stringify(metadata);
        yield JSON.stringify(state).slice(0, -1) + ',"snapshot":' +
          savedMetadata.slice(0, -1) + (savedMetadata.length > 2 ? ',' : '') + '"novels":[';
        for (let i = 0; i < projects.length; i++) {
          const {current} = await storage.project(projects[i]);
          yield (i ? ',' : '') + JSON.stringify(current);
        }
        yield ']}}';
      }
      const iterator = parts();
      const encoder = new TextEncoder();
      return new Response(new ReadableStream({
        async pull(controller) {
          const {value, done} = await iterator.next();
          if (done) controller.close();
          else controller.enqueue(encoder.encode(value));
        },
        async cancel() { await iterator.return(); },
      }), {headers:{'Content-Type':'application/json','Cache-Control':'private, no-store',Vary:'Cookie'}});
    }
    if (request.method !== 'GET') {
      if (request.headers.get('Origin') !== url.origin) return json({ error: 'Invalid request origin.' }, 403);
    }
    const writeSnapshot=async(value,baseRevision,compressed,writeId,{staged,index,beforeCommit}={})=>{
      if (!record) {
        await q('INSERT INTO cloud_libraries (account_id, revision, updated_at) VALUES (?, 0, 0) ON CONFLICT(account_id) DO NOTHING', id).run();
      }
      const key = prefix + 'library/' + Date.now() + '-' + crypto.randomUUID() + (writeId ? '-note-' + writeId : '') + (index ? '-index.json' : compressed ? '.json.gz' : '.json');
      const httpMetadata = compressed ? { contentType: 'application/json', contentEncoding: 'gzip' } : { contentType: 'application/json' };
      const write = () => env.BUCKET.put(key, compressed ?? (typeof value === 'string' ? value : JSON.stringify(value)), { httpMetadata });
      await (measure ? measure('r2.writeSnapshot', write) : write());
      staged?.push(key);
      const updatedAt = Date.now();
      beforeCommit?.();
      const change = externalWrite
        ? q(`UPDATE cloud_libraries SET snapshot_key=?,revision=revision+1,updated_at=? WHERE account_id=? AND revision=?
            AND EXISTS(SELECT 1 FROM ai_connections c WHERE c.id=? AND c.account_id=? AND c.revoked_at IS NULL AND c.expires>?
              AND c.scope LIKE '%projects:write%' AND EXISTS(SELECT 1 FROM json_each(c.projects) p WHERE json_extract(p.value,'$.id')=?))`,
          key,updatedAt,id,baseRevision,externalWrite.connectionId,id,Date.now(),externalWrite.result.projectId)
        : q('UPDATE cloud_libraries SET snapshot_key = ?, revision = revision + 1, updated_at = ? WHERE account_id = ? AND revision = ?', key, updatedAt, id, baseRevision);
      // A scoped agent receipt and the existing revision pointer commit together.
      // The internal gateway supplies this option; HTTP request bodies cannot enable it.
      const result = externalWrite && externalWrite.requestId === writeId
        ? (await measuredBatch(env.DB,[change,q(`UPDATE ai_operations SET receipt=? WHERE connection_id=? AND id=?
            AND EXISTS(SELECT 1 FROM ai_connections c WHERE c.id=connection_id AND c.account_id=?)
            AND EXISTS(SELECT 1 FROM cloud_libraries l WHERE l.account_id=? AND l.snapshot_key=? AND l.revision=?)`,
          JSON.stringify({...externalWrite.result,revision:baseRevision+1,requestId:writeId}),externalWrite.connectionId,writeId,id,id,key,baseRevision+1)],measure))[0]
        : await change.run();
      if (result.meta.changes !== 1) return null;
      return {revision:baseRevision+1,updatedAt,...(writeId ? {writeId} : {})};
    };
    async function writeIndex(metadata, entries, writeId, patchEntries) {
      const staged = [];
      let committing = false;
      const clearStaged = () => Promise.allSettled(staged.map(key => env.BUCKET.delete(key)));
      const put = async (value, kind) => {
        const serialized = JSON.stringify(value);
        const raw = new Blob([serialized]);
        const compressed = await compressLibrarySnapshot(raw);
        const key = prefix + 'library/' + crypto.randomUUID() + '-' + kind + (compressed ? '.json.gz' : '.json');
        const write = () => env.BUCKET.put(key, compressed ?? serialized, {httpMetadata:{
          contentType:'application/json', ...(compressed ? {contentEncoding:'gzip'} : {}),
        }});
        await (measure ? measure('r2.writeSnapshot', write) : write());
        staged.push(key);
        return key;
      };
      try {
        const projects = patchEntries ? await patchEntries(put) : entries;
        const index = await storage.prepareIndex(metadata, projects, put);
        const saved = await writeSnapshot(index, revision, undefined, writeId, {
          staged, index:true, beforeCommit:() => { committing = true; },
        });
        if (!saved) await clearStaged();
        return saved;
      } catch (error) {
        // A lost database acknowledgement may have left a committed pointer.
        if (!committing) await clearStaged();
        throw error;
      }
    }
    if (receiveCopies) {
      const folder = prefix + 'project-copies/';
      const [{metadata, projects}, pending] = await Promise.all([storage.state(), pendingProjectCopies(env.BUCKET, folder)]);
      let entries = projects;
      const additions = [];
      const receipts = [];
      for (const projectId of pending) {
        if (!/^[a-f0-9]{64}$/.test(projectId)) continue;
        const copy = await env.BUCKET.get(folder + projectId);
        if (copy?.customMetadata?.state !== 'pending') continue;
        if (!projects.some(entry => entry.card.id === projectId)) {
          const novel = JSON.parse(await copy.text());
          if (novel?.id !== projectId || !validCloudLibrary({novels:[novel],collections:[]})) continue;
          additions.push(novel);
        }
        receipts.push([projectId, copy.etag]);
      }
      let state = {revision};
      if (additions.length) {
        entries = mergeProjectEntries(projects, additions);
        state = await writeIndex(metadata, entries);
        if (!state) return json({error:'A newer library revision is available.',conflict:true},409);
      }
      await Promise.allSettled(receipts.map(([projectId, etag]) =>
        env.BUCKET.put(folder + projectId, '', {onlyIf:{etagMatches:etag},customMetadata:{state:'delivered'}})));
      return await libraryResponse(state, metadata, entries);
    }
    if(url.pathname==='/api/library/demo'||url.pathname.startsWith('/api/library/demo/')) {
      if (url.pathname === '/api/library/demo' && request.method === 'GET') {
        return await demoLibraryApi({request,env,account,prefix,revision,json,q});
      }
      const {metadata, projects} = await storage.state();
      let before;
      let entries = projects;
      const readSnapshot = async sourceId => {
        const novels = await readEntries(projects, overview || sourceId
          ? entry => entry.card.demo || requestedProjects.has(entry.card.id) || entry.card.id === sourceId
          : undefined);
        before = new Map(novels.map(novel => [novel.id, novel]));
        return {...metadata, novels};
      };
      const saveDemo = async snapshot => {
        const {novels, ...nextMetadata} = snapshot;
        entries = mergeProjectEntries(projects, novels.filter(novel => before.get(novel.id) !== novel));
        return await writeIndex(nextMetadata, entries);
      };
      const demoJson = (value, status = 200) => {
        if (!overview || status !== 200 || !value.snapshot) return json(value, status);
        const {snapshot, ...state} = value;
        const include = new Set(requestedProjects);
        if (state.demoReplacement && include.delete(state.demoReplacement.from)) include.add(state.demoReplacement.to);
        return json({...state, ...projectOverview({
          ...snapshot, novels: snapshot.novels.filter(novel => include.has(novel.id)),
        }, entries, state.revision)}, status);
      };
      return await demoLibraryApi({request,env,account,prefix,revision,readSnapshot,writeSnapshot:saveDemo,json:demoJson,q});
    }
    const projectResource = url.pathname.match(/^\/api\/library\/(projects|covers)\/([a-zA-Z0-9_-]{1,128})$/);
    if (projectResource && request.method === 'GET') {
      const [,resource,projectId] = projectResource;
      const project = await storage.loadProject(projectId);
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
        const {metadata, projects} = await storage.state();
        return await libraryResponse(state, metadata, projects);
      }
      if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
      const contentType = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
      const noteSave = contentType === libraryNotePatchType;
      const projectSave = contentType === libraryChangesType;
      if (contentType !== 'application/json' && contentType !== libraryGzipType && !noteSave && !projectSave) return json({ error: 'Unsupported library encoding.' }, 415);
      const invalidLibrary = () => json({ error: 'Invalid library. Existing data was preserved.' }, 400);
      const libraryTooLarge = () => json({ error: `This save request exceeds ${libraryRequestLimitMiB} MiB. Your previous version is still available.` }, 413);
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
          const bytes = await readLibraryBytes(decoded, libraryRequestLimit - overhead);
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
      const conflict = () => json({error:'A newer library revision is available.',conflict:true},409);
      if (!noteSave && !projectSave && !record?.snapshot_key?.endsWith('-index.json')) {
        // Existing clients can continue sending self-contained snapshots.
        const staged = [];
        const saved = await writeSnapshot(body.snapshot, revision, compressed, undefined, {staged});
        if (!saved) await Promise.allSettled(staged.map(key => env.BUCKET.delete(key)));
        return saved ? json(saved) : conflict();
      }
      const stored = await storage.state();
      const results = saved => saved ? json(saved) : conflict();
      if (!noteSave && !projectSave) {
        const {novels, ...metadata} = body.snapshot;
        return results(await writeIndex(metadata, novels.map(projectEntry)));
      }
      const metadata = {...stored.metadata};
      for (const field of ['view', 'navigation', 'location']) {
        if (Object.hasOwn(body, field)) metadata[field] = body[field];
      }
      if (projectSave) {
        const {upsert, remove, collections, editorAppearance} = body;
        if (!Array.isArray(upsert) || !Array.isArray(remove) || !Array.isArray(collections) ||
            !validCloudLibrary({novels:upsert,collections:[]}) ||
            !remove.every(projectId => typeof projectId === 'string' && libraryProjectId.test(projectId))) return invalidLibrary();
        const before = new Set(stored.projects.map(entry => entry.card.id));
        const changed = new Set(upsert.map(novel => novel.id));
        if (new Set(remove).size !== remove.length || remove.some(id => changed.has(id) || !before.has(id))) return invalidLibrary();
        const entries = mergeProjectEntries(stored.projects, upsert, remove);
        Object.assign(metadata, {collections, editorAppearance});
        if (!validCloudLibraryMetadata(metadata, new Set(entries.map(entry => entry.card.id)))) return invalidLibrary();
        return results(await writeIndex(metadata, entries, body.writeId));
      }
      const updates = new Map();
      const incoming = new Map();
      for (const project of body.notePatch.projectTimes) incoming.set(project.projectId, {notes: [], projectTimes: [project]});
      for (const edit of body.notePatch.notes) incoming.get(edit.projectId).notes.push(edit);
      const unsupported = () => json({error:'These note changes require a project save.',notePatchUnsupported:true},422);
      for (const entry of stored.projects) {
        const patch = incoming.get(entry.card.id);
        if (!patch) continue;
        const {base, current} = await storage.project(entry);
        const value = applyLibraryNotePatch({novels:[current]}, patch);
        if (!value) return unsupported();
        if (!validCloudLibrary({...value,collections:[]})) return invalidLibrary();
        updates.set(entry.card.id, {patch, base, current, next:value.novels[0]});
      }
      if (updates.size !== incoming.size) return unsupported();
      const updateNotes = async put => {
        const entries = [];
        for (const entry of stored.projects) {
          const edit = updates.get(entry.card.id);
          entries.push(edit ? await storage.patchProject(entry, edit.patch, edit.next, edit.base, edit.current, put) : entry);
        }
        return entries;
      };
      return results(await writeIndex(metadata, null, body.writeId, updateNotes));
    }
    const match = url.pathname.match(/^\/api\/library\/files\/([a-zA-Z0-9_-]{1,128})(?:\/([a-zA-Z0-9_-]{1,128}))?$/);
    if (!match) return json({ error: 'Not found.' }, 404);
    const [, projectId, fileId] = match;
    if (!(await storage.state()).projects.some(entry => entry.card.id === projectId)) return json({ error: 'Project not found.' }, 404);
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
