import path from 'node:path';
import {access, readFile} from 'node:fs/promises';
import {createReadStream, realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {installRuntime} from './install-runtime.mjs';
import {serverSetting} from '../server/environment.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));

async function desktopAssets(directory) {
  let content = path.resolve(directory);
  try { await access(path.join(content, 'client-manifest.json')); }
  catch { content = path.join(content, 'resources', 'content'); }
  const manifest = JSON.parse(await readFile(path.join(content, 'client-manifest.json'), 'utf8'));
  if (!manifest.assets || !Object.hasOwn(manifest.assets, 'native/manifest.json')) {
    throw Error('Incomplete full client manifest');
  }
  const assets = path.join(content, 'assets');
  for (const [name, digest] of Object.entries(manifest.assets)) {
    if (/[\\:\0]/.test(name) || name.split('/').some(s => !s || s === '..' || s === '.') || !/^[a-f0-9]{64}$/.test(digest)) {
      throw Error('Invalid asset manifest');
    }
    const hash = createHash('sha256');
    for await (const bytes of createReadStream(path.join(assets, name))) hash.update(bytes);
    if (hash.digest('hex') !== digest) throw Error('Damaged full client asset: ' + name);
  }
  return assets;
}

export async function resolveFullAssetRoot(args, {root = project, env = process.env} = {}) {
  if (args.length && (args.length !== 2 || args[0] !== '--client')) {
    throw Error('Usage: node apps/arena/start.mjs [--client <desktop folder>]');
  }
  const selected = serverSetting('ASSET_ROOT', env);
  const assets = args.length ? await desktopAssets(args[1]) : path.resolve(selected ?? path.join(root, 'artifacts'));
  await access(path.join(root, 'dist/game.js')).catch(() => { throw Error('Build the web client first with pnpm build.'); });
  const explicit = args.length > 0 || selected !== undefined;
  try {
    await access(path.join(assets, 'native/manifest.json'));
    if (!explicit) {
      // Ignore leftovers from the sample arena and incomplete native builds.
      await access(path.join(assets, 'scene/catalog.json'));
      await access(path.join(assets, 'ui/skills/de/catalog.json'));
    }
  } catch (error) {
    if (explicit || error.code !== 'ENOENT') {
      throw Error('Cannot read native/manifest.json from the selected asset root.', {cause: error});
    }
    return installRuntime({
      cache: path.join(root, '.cache', 'web-pvp'),
      archives: serverSetting('RUNTIME_ARCHIVES', env) ?? null,
    });
  }
  return assets;
}

if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
  const fullAssetRoot = await resolveFullAssetRoot(process.argv.slice(2));
  const {startDevServer} = await import('../server/dev-server.mjs');
  await startDevServer({fullAssetRoot});
}
