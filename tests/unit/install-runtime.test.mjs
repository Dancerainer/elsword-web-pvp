import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {hash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {installRuntime} from '../../apps/arena/install-runtime.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'pvp runtime '));
  t.after(() => rm(root, {recursive: true, force: true}));
  const archives = path.join(root, 'archives');
  await mkdir(archives);
  const cache = path.join(root, 'cache');
  const name = 'native.tar.gz';
  const payload = 'test data';
  const file = 'native/manifest.json';
  await mkdir(path.join(root, 'native'));
  await writeFile(path.join(root, file), payload);
  execFileSync('tar', ['-czf', path.join(archives, name), file], {cwd: root, windowsHide: true});
  const bytes = await readFile(path.join(archives, name));
  const manifest = {
    tag: 'local-fixture',
    treeSha256: hash('sha256', hash('sha256', payload) + '  ' + file + '\n'),
    archives: [{name, bytes: bytes.length, sha256: hash('sha256', bytes), files: 1}]
  };
  const request = () => assert.fail('Unexpected network access');
  return {options: {cache, archives, manifest, request, log() {}}, bytes, name, file, payload};
}

test('verified archives install atomically and re-open offline, damaged files are detected', async t => {
  const {options, file, payload} = await fixture(t);
  const assets = await installRuntime(options);
  assert.equal(await readFile(path.join(assets, file), 'utf8'), payload);
  await rm(options.archives, {recursive: true});
  assert.equal(await installRuntime(options), assets);
  await writeFile(path.join(assets, file), 'corrupted');
  await assert.rejects(installRuntime(options), /content SHA-256 mismatch/);
});

test('a wrong digest stops before unpacking and a wrong tree is never activated', async t => {
  const {options, bytes, name} = await fixture(t);
  const archive = path.join(options.archives, name);
  await writeFile(archive, Buffer.alloc(bytes.length));
  await assert.rejects(installRuntime(options), /damaged local archive/);
  await writeFile(archive, bytes);
  options.manifest.treeSha256 = '0'.repeat(64);
  await assert.rejects(installRuntime(options), /content SHA-256 mismatch/);
  await assert.rejects(readFile(path.join(options.cache, options.manifest.tag, 'assets', 'native', 'manifest.json')),
    {code: 'ENOENT'});
});

test('resume an interrupted installation using only verified archives', async t => {
  const {options, bytes, name, file, payload} = await fixture(t);
  options.archives = null;
  const downloads = path.join(options.cache, options.manifest.tag, 'downloads');
  await mkdir(downloads, {recursive: true});
  await writeFile(path.join(downloads, name), bytes);
  options.manifest.treeSha256 = 'bad';
  await assert.rejects(installRuntime(options), /content SHA-256 mismatch/);
  options.manifest.treeSha256 = hash('sha256', hash('sha256', payload) + '  ' + file + '\n');
  await writeFile(path.join(downloads, name), 'incomplete');
  let calls = 0;
  options.request = async url => {
    assert.ok(url.endsWith('/local-fixture/' + name));
    return new Response(++calls === 1 ? Buffer.alloc(bytes.length) : bytes);
  };
  const assets = await installRuntime(options);
  assert.equal(calls, 2);
  assert.equal(await readFile(path.join(assets, file), 'utf8'), payload);
});
