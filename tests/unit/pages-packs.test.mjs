import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {packAssets, pagesAsset, sha256} from '../../tools/pages-packs.mjs';
import {PAGES_SCENES} from '../../apps/web/pages-api.mjs';

test('Pages keeps shared effects and all portraits without enabling extra classes or costumes', () => {
  for (const file of ['ui/lobby/portraits/vc.png', 'lp/fx/meshes/ADE_PE04.pose.json',
    'de/fx/meshes/ADE_PS01.glb', 'lk/lk-runtime.glb', 'rf/runtime-pose.json', 'gm/manifest.json'])
    assert.equal(pagesAsset(file), true, file);
  for (const file of ['vc/manifest.json', 'lp/lp-runtime.glb', 'costumes/manifest.json',
    'costumes/raven/officer/body.glb', 'scene/eltreedown/manifest.json', 'audio/lobby/lobby.ogg',
    'scene/' + PAGES_SCENES[0] + '/model-evidence.json', 'credentials.json'])
    assert.equal(pagesAsset(file), false, file);
});

test('each selected scene is isolated and all pack offsets reproduce the exact source bytes', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'pages-test-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const assets = path.join(dir, 'assets');
  const samples = {
    'lk/lk-runtime.glb':randomBytes(1100000), 'lk/manifest.json':'{}', 'rf/manifest.json':'{}', 'gm/manifest.json':'{}',
    'lk/fx/meshes/a.json':'abc'.repeat(2000), 'lk/fx/meshes/b.json':'tail',
    ['scene/' + PAGES_SCENES[0] + '/scene.glb']:'roof',
    ['scene/' + PAGES_SCENES[1] + '/scene.glb']:'center'
  };
  for (const [file, data] of Object.entries(samples)) {
    const dest = path.join(assets, file);
    await mkdir(path.dirname(dest), {recursive:true});
    await writeFile(dest, data);
  }
  const {entries, packs} = await packAssets(assets, dir);
  assert.notEqual(...PAGES_SCENES.map(id => entries['scene/' + id + '/scene.glb'][1]));
  assert.equal(entries['lk/fx/meshes/b.json'][2], 6000);
  for (const [file, expected] of Object.entries(samples)) {
    const [digest, index, start, length] = entries[file];
    const [hashes, zipped, bytes] = packs[index];
    const data = Buffer.concat(await Promise.all(hashes.map(async hash => {
      const part = await readFile(path.join(dir, 'packs', hash + '.bin'));
      assert.ok(part.length <= 1024 * 1024);
      assert.equal(sha256(part), hash);
      return part;
    })));
    const raw = zipped ? gunzipSync(data) : data;
    assert.equal(raw.length, bytes);
    assert.equal(digest, sha256(expected));
    assert.deepEqual(raw.subarray(start, start + length), Buffer.from(expected));
  }
});
