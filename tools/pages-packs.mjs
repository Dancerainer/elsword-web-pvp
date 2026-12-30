import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {PAGES_SCENES} from '../apps/web/pages-api.mjs';
import {openingSound} from '../apps/web/pages-sounds.mjs';
import measured from '../contracts/pages-preload-v11.json' with {type:'json'};
import {compactPagesGlb} from './pages-glb.mjs';
import {encodePagesPose} from './pages-pose.mjs';

export const sha256 = buffer => createHash('sha256').update(buffer).digest('hex');
const roots = new Set(['rf', 'lk', 'gm', 'ui', 'audio', 'common', 'common-buffs',
  'battle-life', 'cast-display', 'map-mechanics', 'native']);
const limit = 1024 * 1024;

export function pagesAsset(file) {
  const [root, scene] = file.split('/');
  if (root === 'scene') {
    return PAGES_SCENES.includes(scene) && !file.endsWith('/model-evidence.json') && !file.includes('/audio/');
  }
  // Combat feedback and shared skills borrow visual and sound resources
  // from outside the playable roster. Do not ship those classes' bodies.
  if (/^(de|lp|mm|bh|ca|is|rs|bm|vc)\/(fx|audio|feedback-v45|feedback-command-v45)\//.test(file)) return true;
  return roots.has(root) && file !== 'audio/lobby/lobby.ogg'
    && !file.endsWith('.gz') && file !== 'lk/lk.glb';
}

// A measured boot list guides speculative downloads only. An unobserved
// skill, texture or sound remains available through the normal file loader.
export function warmGroup(file) {
  if (/^ui\/lobby\/guild\/|^ui\/pvp-hud\/timenum_\d\.png$/.test(file)
      || file === 'ui/online/pvp-fight.png') return 'common';
  if (file.startsWith('ui/lobby/') || ['audio/lobby/manifest.json','audio/feedback-v26/manifest.json'].includes(file))
    return '';
  if (file.startsWith('scene/')) return /\/(scene\.glb|manifest\.json|collision\.json)$/.test(file) ? file.split('/')[1] : '';
  if (openingSound(file)) return 'common';
  return measured[file]?.join('+') ?? '';
}

function group(file, warm) {
  if (file === 'audio/lobby/click.ogg') return 'meta:audio/lobby';
  const priority = /-runtime\.glb$|\/runtime-pose\.json$/.test(file) ? 'body' : 'other';
  if (warm) return warm + ':' + priority;
  if (file.endsWith('/manifest.json')) return 'meta:' + path.posix.dirname(file);
  return 'lazy:' + path.posix.dirname(file).split('/').slice(0, file.startsWith('ui/') ? 3 : 2).join('/');
}

export async function packAssets(assets, out) {
  const directory = path.join(out, 'packs');
  await mkdir(directory, {recursive:true});
  const entries = {}, packs = [], groups = new Map(), preload = {};
  const paths = [], shared = new Map(), aliases = new Map(), owners = new Map();
  for (const item of await readdir(assets, {recursive:true, withFileTypes:true})) {
    if (!item.isFile()) continue;
    const file = path.relative(assets, path.join(item.parentPath, item.name)).split(path.sep).join('/');
    if (pagesAsset(file)) paths.push(file);
  }
  // The same effect often appears in several class directories. Store its
  // bytes once, preserve all request paths and merge its prefetch audiences.
  for (const file of paths.sort()) {
    const warm = warmGroup(file);
    if (warm && /\/(?:fx|effects|landing-fx|textures|meshes)\//.test(file)) {
      const digest = sha256(await readFile(path.join(assets, file)));
      if (shared.has(digest)) {
        const original = shared.get(digest);
        aliases.set(file, original);
        const union = new Set([...owners.get(original).split('+'), ...warm.split('+')]);
        owners.set(original, union.has('common') || union.size === 3 ? 'common' : [...union].sort().join('+'));
        continue;
      }
      shared.set(digest, file);
    }
    owners.set(file, warm);
  }
  for (const [file, warm] of owners) {
    const key = group(file, warm);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(file);
  }
  let bytes = 0;
  for (const key of [...groups.keys()].sort()) {
    let chunks = [], offset = 0;
    const files = groups.get(key).sort();
    const warm = owners.get(files[0]);
    const batch = warm ? limit : 128 * 1024;
    async function flush() {
      if (!offset) return;
      const raw = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
      const compressed = gzipSync(raw, {level:7});
      const data = compressed.length < raw.length * 0.98 ? compressed : raw;
      const hashes = [];
      for (let i = 0; i < data.length; i += limit) {
        const part = data.subarray(i, i + limit);
        const hash = sha256(part);
        await writeFile(path.join(directory, hash + '.bin'), part);
        hashes.push(hash);
      }
      if (warm) for (const id of warm.split('+')) (preload[id] ??= []).push(packs.length);
      packs.push([hashes, data !== raw, offset, data.length]);
      bytes += data.length;
      chunks = [];
      offset = 0;
    }
    for (const file of files) {
      const webp = /^ui\/(lobby|loading)\/.*\.png$/i.test(file);
      const source = path.join(assets, file);
      let content = webp ? await sharp(source).webp({quality:92}).toBuffer() : await readFile(source);
      const pose = file.endsWith('/runtime-pose.json');
      if (/^(lk|gm|rf)\/\1-runtime\.glb$/.test(file)) {
        const doc = JSON.parse(await readFile(path.join(path.dirname(source), 'runtime-pose.json'), 'utf8'));
        content = compactPagesGlb(content, doc);
      }
      const digest = sha256(content);
      if (pose) content = encodePagesPose(content);
      if (pose || offset + content.length > batch) await flush();
      entries[file] = [digest, packs.length, offset, content.length];
      if (webp) entries[file].push('image/webp');
      if (pose) entries[file].push('application/json', 'pose');
      chunks.push(content);
      offset += content.length;
      if (pose) await flush();
    }
    await flush();
  }
  for (const [alias, original] of aliases) entries[alias] = entries[original];
  for (const name of [...PAGES_SCENES.map(id => 'scene/' + id + '/scene.glb'),
    ...['lk','gm','rf'].map(id => id + '/manifest.json')]) {
    if (!entries[name]) throw Error('Missing Pages resource ' + name);
  }
  console.log(Object.keys(entries).length + ' files in ' + packs.length + ' packs, ' + bytes + ' bytes');
  return {entries, packs, preload};
}
