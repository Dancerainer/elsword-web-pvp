import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {PAGES_SCENES} from '../apps/web/pages-api.mjs';

export const sha256 = buffer => createHash('sha256').update(buffer).digest('hex');
const roots = new Set(['rf', 'lk', 'gm', 'ui', 'audio', 'common', 'common-buffs',
  'battle-life', 'cast-display', 'map-mechanics', 'native']);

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

// Keep small, related requests together. Never mix maps, player bodies, or
// the menu portraits with larger backgrounds and match-only assets.
function group(file) {
  if (file.endsWith('/manifest.json')) return path.posix.dirname(file) + ':meta';
  return path.posix.dirname(file).split('/').slice(0, file.startsWith('ui/') ? 3 : 2).join('/');
}

export async function packAssets(assets, out) {
  const directory = path.join(out, 'packs');
  await mkdir(directory, {recursive:true});
  const entries = {}, packs = [], groups = new Map();
  for (const item of await readdir(assets, {recursive:true, withFileTypes:true})) {
    if (!item.isFile()) continue;
    const file = path.relative(assets, path.join(item.parentPath, item.name)).split(path.sep).join('/');
    if (!pagesAsset(file)) continue;
    const key = group(file);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(file);
  }
  let bytes = 0;
  for (const key of [...groups.keys()].sort()) {
    let chunks = [], offset = 0;
    async function flush() {
      if (!offset) return;
      const raw = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
      const compressed = raw[0] === 31 && raw[1] === 139 ? raw : gzipSync(raw, {level:6});
      const data = compressed.length < raw.length * 0.98 ? compressed : raw;
      // Split after compression so a lossy connection retries at most one MiB
      // and can reuse every verified part when the player reloads the page.
      const hashes = [], limit = 1024 * 1024;
      for (let i = 0; i < data.length; i += limit) {
        const part = data.subarray(i, i + limit);
        const hash = sha256(part);
        await writeFile(path.join(directory, hash + '.bin'), part);
        hashes.push(hash);
      }
      packs.push([hashes, data !== raw, offset]);
      bytes += data.length;
      chunks = [];
      offset = 0;
    }
    for (const file of groups.get(key).sort()) {
      // Preserve the original lobby artwork and dimensions. Only the presentation
      // images use WebP. Raw combat data and textures remain byte-for-byte intact.
      const webp = /^ui\/(lobby|loading)\/.*\.png$/i.test(file);
      const source = path.join(assets, file);
      const content = webp ? await sharp(source).webp({quality:92}).toBuffer() : await readFile(source);
      if (offset + content.length > 1024 * 1024) await flush();
      entries[file] = [sha256(content), packs.length, offset, content.length];
      if (webp) entries[file].push('image/webp');
      chunks.push(content);
      offset += content.length;
    }
    await flush();
  }
  for (const name of [...PAGES_SCENES.map(id => 'scene/' + id + '/scene.glb'),
    ...['lk','gm','rf'].map(id => id + '/manifest.json')]) {
    if (!entries[name]) throw Error('Missing Pages resource ' + name);
  }
  console.log(Object.keys(entries).length + ' files in ' + packs.length + ' packs, ' + bytes + ' bytes');
  return {entries, packs};
}
