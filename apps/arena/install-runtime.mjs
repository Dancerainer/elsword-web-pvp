import {createHash, randomUUID} from 'node:crypto';
import {createReadStream, createWriteStream, realpathSync} from 'node:fs';
import {lstat, mkdir, mkdtemp, readdir, rename, rm} from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {pipeline} from 'node:stream/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import release from './runtime-release.json' with {type: 'json'};
import {serverSetting} from '../server/environment.mjs';

const run = promisify(execFile);
const project = fileURLToPath(new URL('../../', import.meta.url));
const repository = 'https://github.com/Dancerainer/elsword-web-pvp/releases/download/';
const stat = file => lstat(file).catch(error => {
  if (error.code === 'ENOENT') return null;
  throw error;
});

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const bytes of createReadStream(file, {highWaterMark: 1024 * 1024})) hash.update(bytes);
  return hash.digest('hex');
}

async function validArchive(file, archive) {
  const info = await stat(file);
  return info?.isFile() && info.size === archive.bytes && await sha256(file) === archive.sha256;
}

// A completed archive survives interrupted downloads. Never extract a partial or unverified file.
async function download(url, file, archive, request) {
  const temp = file + '.' + randomUUID() + '.part';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await request(url, {signal: AbortSignal.timeout(300_000)});
      if (!response.ok) {
        await response.body?.cancel();
        throw Error('HTTP ' + response.status);
      }
      const sink = createWriteStream(temp, {flags: 'wx'});
      await pipeline(response.body, async function* (stream) {
        let bytes = 0;
        for await (const chunk of stream) {
          bytes += chunk.length;
          if (bytes > archive.bytes) throw Error('Exceeded expected archive size');
          yield chunk;
        }
      }, sink);
      if (!await validArchive(temp, archive)) throw Error('Size or SHA-256 mismatch');
      await rename(temp, file);
      return;
    } catch (error) {
      if (attempt === 3) throw Error('Cannot download ' + archive.name + ' (' + error.message +
        '). Retry or set WEB_PVP_RUNTIME_ARCHIVES to a folder with the release archives.');
      await delay(500 * attempt);
    } finally {
      await rm(temp, {force: true});
    }
  }
}

async function verifyTree(root, manifest) {
  const files = [];
  async function collect(directory) {
    for (const entry of await readdir(path.join(root, directory), {withFileTypes: true})) {
      const file = path.posix.join(directory, entry.name);
      if (entry.isDirectory()) await collect(file);
      else if (entry.isFile()) files.push(file);
      else throw Error('Unexpected link or special file in the runtime');
    }
  }
  await collect('');
  const count = manifest.archives.reduce((sum, item) => sum + item.files, 0);
  if (files.length !== count) throw Error('Unexpected runtime file count');
  const tree = createHash('sha256');
  // Hash a bounded group concurrently and commit digests in filename order.
  files.sort();
  for (let i = 0; i < files.length; i += 8) {
    const group = files.slice(i, i + 8);
    const digests = await Promise.all(group.map(file => sha256(path.join(root, file))));
    group.forEach((file, index) => tree.update(digests[index] + '  ' + file + '\n'));
  }
  if (tree.digest('hex') !== manifest.treeSha256) throw Error('Runtime content SHA-256 mismatch');
}

export async function installRuntime({
  cache = path.join(project, '.cache', 'web-pvp'), archives = serverSetting('RUNTIME_ARCHIVES'),
  manifest = release, request = fetch, log = console.log
} = {}) {
  const base = path.join(cache, manifest.tag);
  const assets = path.join(base, 'assets');
  const downloads = archives ? path.resolve(archives) : path.join(base, 'downloads');
  const cached = await stat(assets);
  if (cached) {
    if (!cached.isDirectory()) throw Error('Expected a regular runtime cache directory.');
    log('Verifying cached Web PvP runtime...');
    try {
      await verifyTree(assets, manifest);
    } catch (error) {
      throw Error(error.message + '. Move the damaged cache directory aside and retry: ' + assets);
    }
    return assets;
  }

  await run('tar', ['--version'], {windowsHide: true}).catch(() => {
    throw Error('Install tar and make sure it is on PATH before preparing the runtime.');
  });
  await mkdir(base, {recursive: true});
  if (!archives) {
    log('Preparing ' + manifest.tag + ' from GitHub Releases. The first download is about 514 MB.');
    await mkdir(downloads, {recursive: true});
  }
  const queue = [...manifest.archives];
  const total = queue.length;
  let done = 0;
  let failure;
  async function worker() {
    while (queue.length && !failure) {
      const archive = queue.shift();
      const file = path.join(downloads, archive.name);
      try {
        if (!await validArchive(file, archive)) {
          if (archives) throw Error('Missing or damaged local archive: ' + archive.name);
          await download(repository + manifest.tag + '/' + archive.name, file, archive, request);
        }
        log('Verified ' + (++done) + '/' + total + ' ' + archive.name);
      } catch (error) {
        failure ??= error;
      }
    }
  }
  await Promise.all(Array.from({length: 4}, worker));
  if (failure) throw failure;

  const staging = await mkdtemp(path.join(base, 'unpack-'));
  try {
    log('Unpacking and verifying the full Web PvP runtime...');
    for (const {name} of manifest.archives) {
      await run('tar', ['-xzf', path.join(downloads, name), '-C', staging], {windowsHide: true});
    }
    await verifyTree(staging, manifest);
    await rename(staging, assets);
  } finally {
    await rm(staging, {recursive: true, force: true});
  }
  if (!archives) {
    for (const {name} of manifest.archives) await rm(path.join(downloads, name), {force: true});
  }
  return assets;
}

if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
  console.log('Verified runtime at ' + await installRuntime());
}
