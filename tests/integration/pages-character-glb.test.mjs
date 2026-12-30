import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {NullEngine, Scene} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {compactPagesGlb} from '../../tools/pages-glb.mjs';
import {compactCharacterAnimations} from '../../apps/web/character-animation-storage.mjs';
import {createActorView, sampleAnimation, getActorNativePoints} from '../../apps/web/actor-presentation.mjs';

async function sampleBody(file, pose) {
  const engine = new NullEngine(), scene = new Scene(engine);
  engine.getCaps().maxVertexUniformVectors = 1024;
  try {
    const container = compactCharacterAnimations(await loadPoseContainer(scene, file));
    const view = createActorView(container, scene, 'fighter', .01, pose);
    const samples = new Map();
    let prior;
    for (const [name, group] of view.clips) {
      const duration = view.sourceDurations.get(name);
      const hash = createHash('sha256');
      hash.update(JSON.stringify([group.from, group.to, group.targetedAnimations.length]));
      for (const fraction of [0, .013, .347, .601, .99, 1]) {
        const blend = prior && fraction === .601 ? {enabled:true, fromName:prior, fromSpeed:1,
          fromTime:.076, fromLoop:false, elapsedSeconds:.032, durationSeconds:.124} : null;
        assert.equal(sampleAnimation(view, name, duration * fraction, false, blend), true);
        hash.update(JSON.stringify(view.sample));
        const values = [];
        for (const {target} of view.bindPose) {
          values.push(...target.position.asArray(), ...target.scaling.asArray(), ...target.rotationQuaternion.asArray());
        }
        for (const point of getActorNativePoints(view, view.nodesBySourceName.keys()).values()) values.push(...point);
        hash.update(new Float64Array(values));
      }
      samples.set(name, hash.digest('hex'));
      prior = name;
    }
    view.dispose();
    return samples;
  } finally { scene.dispose(); engine.dispose(); }
}

const assets = process.env.WEB_PVP_ASSET_ROOT;
for (const id of ['rf', 'lk', 'gm']) test('Pages preserves sampled poses on the real ' + id + ' body', {
  skip: !assets && 'Set WEB_PVP_ASSET_ROOT to the extracted assets directory'
}, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'pages-glb-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const full = join(assets, id, id + '-runtime.glb'), slim = join(dir, 'body.glb');
  const pose = JSON.parse(await readFile(join(assets, id, 'runtime-pose.json')));
  const original = await readFile(full);
  const reduced = compactPagesGlb(original, pose);
  assert.ok(gzipSync(reduced).length < .7 * gzipSync(original).length);
  await writeFile(slim, reduced);
  const reference = await sampleBody(full, pose);
  assert.equal(reference.size, pose.clips.length);
  assert.deepEqual(await sampleBody(slim, pose), reference);
});
