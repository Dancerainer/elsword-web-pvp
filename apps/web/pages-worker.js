import {canonicalAssetRequest} from '../server/asset-path-aliases.mjs';
import {entries, packs, preload, battle} from 'pages:registry';
import {decodePagesPose} from './pages-pose.mjs';
import {createWarmQueue, duelParts} from './pages-warm.mjs';

// Requests from this scope include Babylon XHR, CSS, audio and pose workers.
// Files in the Pages project directory are always left to the browser.
const scope = self.registration.scope;
const cacheName = 'sparring-packs-v1:' + scope;
const battleURL = new URL(battle, scope).href;
const indexURL = new URL('inventory.json', scope).href;
const media = {png:'image/png', ogg:'audio/ogg', wav:'audio/wav', json:'application/json',
  glb:'model/gltf-binary', ttf:'font/ttf', wasm:'application/wasm'};
const pending = new Map(), recent = new Map();
let resident = 0;

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
  try {
    const cache = await caches.open(cacheName);
    const keep = new Set(packs.flatMap(([hashes]) => hashes.map(packURL)));
    for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request);
  } catch { /* Private mode can restrict persistent caches. */ }
})()));

const packURL = hash => new URL('packs/' + hash + '.bin', scope).href;
const transfers = new Map();
// Count only the response bytes delivered for this tab. The engine's
// percentage records initialization stages and can stay still during I/O.
async function readTransfer(response, hash, clientId, progress) {
  const client = clientId && await self.clients.get(clientId);
  if (!client || !response.body) return response.arrayBuffer();
  let received = 0, last = 0;
  function report() {
    progress?.(received);
    client.postMessage({kind:'sparring-bytes', hash, received});
    last = performance.now();
  }
  const stream = response.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (performance.now() - last >= 350) report();
      controller.enqueue(chunk);
    },
    flush:report
  }));
  return new Response(stream).arrayBuffer();
}

async function download(hash, url, clientId, priority, progress) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, {priority, cache:attempt ? 'reload' : 'force-cache'});
      if (!response.ok) throw Error('HTTP ' + response.status + ' for pack ' + hash);
      const data = await readTransfer(response, hash, clientId, progress);
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      if (Array.from(digest, n => n.toString(16).padStart(2, '0')).join('') !== hash)
        throw Error('Corrupt resource pack ' + hash);
      return new Blob([data]);
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 500));
    }
  }
}

async function loadPack(hash, clientId, priority, progress) {
  const url = packURL(hash);
  let cache;
  try {
    cache = await caches.open(cacheName);
    const cached = await cache.match(url);
    if (cached) return await cached.blob();
  } catch { /* Use the HTTP cache if site storage is restricted. */ }
  const blob = await download(hash, url, clientId, priority, progress);
  if (cache) await cache.put(url, new Response(blob)).catch(() => {});
  return blob;
}

function part(hash, clientId, priority, progress) {
  if (!transfers.has(hash)) transfers.set(hash, loadPack(hash, clientId, priority, progress).finally(() => transfers.delete(hash)));
  return transfers.get(hash);
}

async function transfer(index, clientId, priority = 'auto') {
  const [hashes] = packs[index];
  if (hashes.length === 1) return part(hashes[0], clientId, priority);
  // One active fetch per large library leaves room for map and UI requests.
  const pieces = [];
  for (const hash of hashes) pieces.push(await part(hash, clientId, priority));
  return new Blob(pieces);
}

async function cachedParts() {
  try {
    const cache = await caches.open(cacheName);
    return new Set((await cache.keys()).map(request => request.url.split('/').pop().slice(0,-4)));
  } catch { return new Set(); }
}

const jobs = new Map();
self.addEventListener('message', event => {
  const client = event.source;
  if (!client?.id) return;
  const {kind, id} = event.data ?? {};
  if (kind === 'cancel-sparring') return jobs.get(client.id)?.cancel();
  if (kind !== 'prepare-sparring') return;
  const parts = duelParts(event.data, preload, packs);
  if (!parts.length) return;
  if (!jobs.has(client.id)) jobs.set(client.id, createWarmQueue({
    cached:cachedParts,
    load:(hash, progress) => part(hash, client.id, 'low', progress),
    report:state => client.postMessage({kind:'sparring-progress', ...state})
  }));
  const job = jobs.get(client.id);
  event.waitUntil(job.set(id, parts).finally(() => {
    if (jobs.get(client.id) === job) jobs.delete(client.id);
  }));
});

async function decode(index, clientId) {
  const [, zipped, bytes] = packs[index];
  const source = await transfer(index, clientId);
  const blob = zipped ? await new Response(source.stream().pipeThrough(new DecompressionStream('gzip'))).blob() : source;
  if (blob.size !== bytes) throw Error('Incomplete resource pack ' + index);
  if (bytes <= 2 ** 20) {
    recent.set(index, blob);
    resident += bytes;
    while (resident > 32 * 2 ** 20) {
      const oldest = recent.keys().next().value;
      resident -= recent.get(oldest).size;
      recent.delete(oldest);
    }
  }
  return blob;
}

async function readAsset(file, range, clientId) {
  const entry = entries[file];
  if (!entry || !Array.isArray(entry)) return new Response('Unknown resource', {status:404});
  const [, index, offset, length, type, format] = entry;
  let raw = recent.get(index);
  if (!raw) {
    if (!pending.has(index)) pending.set(index, decode(index, clientId).finally(() => pending.delete(index)));
    raw = await pending.get(index);
  }
  if (format === 'pose') raw = new Blob([decodePagesPose(new Uint8Array(await raw.arrayBuffer()))]);
  const size = format === 'pose' ? raw.size : length;
  const headers = {'Content-Type':type ?? media[file.split('.').pop()] ?? 'application/octet-stream',
    'Accept-Ranges':'bytes'};
  let start = 0, end = size;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (match) {
    if (!match[1]) start = Math.max(0, size - Number(match[2]));
    else {
      start = Number(match[1]);
      if (match[2]) end = Math.min(size, Number(match[2]) + 1);
    }
    if (start >= end) return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + size}});
    headers['Content-Range'] = 'bytes ' + start + '-' + (end - 1) + '/' + size;
  }
  headers['Content-Length'] = String(end - start);
  return new Response(raw.slice(offset + start, offset + end), {status:match ? 206 : 200, headers});
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.href === battleURL) {
    // esbuild embeds the full dependency hash in the engine filename.
    event.respondWith(fetch(request, {cache:'force-cache'}));
  } else if (url.href === indexURL) {
    event.respondWith(Response.json(Object.fromEntries(Object.entries(entries).map(([name, row]) => [name, row[0]]))));
  } else if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    const file = canonicalAssetRequest(decodeURIComponent(url.pathname.slice(8)));
    event.respondWith(readAsset(file, request.headers.get('range'), event.clientId));
  }
});