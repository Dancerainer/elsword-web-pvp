import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {Animation, AnimationGroup, NullEngine, Quaternion, Scene, TransformNode, Vector3} from '@babylonjs/core';
import {compactCharacterAnimations, characterAnimationChannel} from '../../apps/web/character-animation-storage.mjs';
import {createActorView, evaluateNativeAnimation, sampleAnimation} from '../../apps/web/actor-presentation.mjs';
import {loadProfessionAssets} from '../../apps/web/load-profession-assets.mjs';
import {FEEDBACK_FIXTURE_REFERENCE} from '../helpers/player-feedback-visual-fixture-v45.mjs';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';

function track(property = 'position') {
  const rotation = property === 'rotationQuaternion';
  const animation = new Animation(property, property, 60,
    rotation ? Animation.ANIMATIONTYPE_QUATERNION : Animation.ANIMATIONTYPE_VECTOR3);
  animation.setKeys(Array.from({length:12}, (_, i) => ({
    frame:i / 7,
    value:rotation ? new Quaternion(i / 2, -i, -0, 2) : new Vector3(-0, i, -i / 2),
  })));
  return animation;
}
const library = (...tracks) => ({animationGroups:[{targetedAnimations:tracks.map(animation => ({animation}))}]});

test('profession assembly packs the body and shared groups, retargets clones and leaves the core alone', async () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  function model(name) {
    const group = new AnimationGroup(name, scene), bone = new TransformNode('Bip01', scene);
    group.addTargetedAnimation(track(), bone);
    return {animationGroups:[group], transformNodes:[bone], meshes:[]};
  }
  const body = model('Wait'), shared = model('Walk'), core = model('Core');
  try {
    // The GLB loader can start this source before any sibling is instantiated.
    shared.animationGroups[0].start(true);
    assert.equal(shared.animationGroups[0].isStarted, true);
    await loadProfessionAssets({id:'RF', loadContainer:(_base, file) => ({body, shared, 'core.glb':core})[file],
      data:async url => {
        if (url.endsWith('/manifest.json')) return {
          runtimeGlb:'body', runtimePose:'body.pose.json', effectAssetIndex:'fx.json', visualEffectIndexes:['fx/index.json'],
          sharedCharacterAnimations:{glb:'shared', clips:['Walk']},
          mechanismResources:{ravenNasodCore:{glb:'core.glb'}},
        };
        if (url.endsWith('.pose.json')) return {schemaVersion:1, frames:[], clips:[], helpers:[]};
        return {schemaVersion:1, referenceVersion:FEEDBACK_FIXTURE_REFERENCE, templates:{}};
      }});
    const animation = group => group.targetedAnimations[0].animation;
    assert.ok(characterAnimationChannel(animation(body.animationGroups[0])));
    assert.equal(shared.animationGroups[0].isStarted, false);
    const borrowed = body.animationGroups[1];
    assert.equal(borrowed.targetedAnimations[0].target, body.transformNodes[0]);
    assert.equal(animation(borrowed), animation(shared.animationGroups[0]));
    assert.ok(characterAnimationChannel(animation(borrowed)));
    assert.equal(characterAnimationChannel(animation(core.animationGroups[0])), null);
  } finally { scene.dispose(); engine.dispose(); }
});

test('exact SRT samples, distinct values and timelines, repeated packing and full Babylon key reads', () => {
  const position = track(), scale = track('scaling'), rotation = track('rotationQuaternion');
  rotation.getKeys()[4].frame += 1e-12;
  const body = library(position, rotation, scale), originals = [position, rotation, scale].map(a => a.getKeys());
  const copies = [position, rotation, scale].map(a => a.clone(true));
  compactCharacterAnimations(body);
  const proxies = [position, rotation, scale].map(a => a.getKeys());
  compactCharacterAnimations(body);
  const [p,r,s] = [position, rotation, scale].map(characterAnimationChannel);
  assert.equal(p.times, s.times);
  assert.notEqual(p.times, r.times);
  assert.notEqual(p.values, s.values);
  assert.equal(Object.is(p.values[0], -0), true);
  for (const [i, a] of [position, rotation, scale].entries()) {
    const keys = a.getKeys();
    assert.equal(keys, proxies[i]);
    assert.equal(keys.length, originals[i].length);
    assert.equal(keys[0], originals[i][0]);
    assert.equal(keys[keys.length - 1], originals[i].at(-1));
    for (const t of [-1, 0, .003, .01, .02, .026, 1])
      assert.deepEqual(evaluateNativeAnimation(a, t), evaluateNativeAnimation(copies[i], t));
    assert.ok(characterAnimationChannel(a));
    assert.deepEqual(keys.map(k => k), originals[i]);
    assert.equal(characterAnimationChannel(a), null);
    assert.deepEqual(a.serialize(), copies[i].serialize());
  }
});

test('normalization aliases, endpoint edits, array mutation and independent groups survive lazy expansion', () => {
  const a = track(), b = track(), c = track(), d = track();
  a.getKeys()[0].value = a.getKeys()[1].value;
  a.getKeys().at(-1).value = a.getKeys().at(-2).value;
  compactCharacterAnimations(library(a,b,c,d));
  const keys = a.getKeys();
  keys[0].value.x = -51;
  assert.equal(characterAnimationChannel(a), null);
  assert.equal(keys[1].value.x, -51);
  assert.equal(keys.at(-1).value, keys.at(-2).value);
  b.getKeys().splice(1, 2);
  assert.equal(b.getKeys().length, 10);
  assert.equal(b.getKeys()[1].frame, 3 / 7);
  assert.equal(Object.keys(c.getKeys()).length, 12);
  assert.equal(characterAnimationChannel(c), null);
  assert.ok(characterAnimationChannel(d));
  d.framePerSecond = 30;
  assert.equal(characterAnimationChannel(d).times[5], 5 / 7 / 30);
});

test('unsupported, sparse, active, non-finite and higher precision input remains unmodified', () => {
  const tracks = [track('rotation'), track(), track(), track(), track(), track(), track(), track(), track()];
  tracks[1].getKeys()[1].value.x = 0.1;
  tracks[2].getKeys()[1].value.y = NaN;
  tracks[3].getKeys()[1].frame = -1;
  tracks[4].getKeys()[1].inTangent = Vector3.Zero();
  tracks[5].getKeys()[1].interpolation = 1;
  tracks[6].getKeys()[1].customField = 'extra metadata';
  delete tracks[7].getKeys()[3];
  tracks[8].getKeys().length = 2;
  const original = tracks.map(a => a.getKeys());
  compactCharacterAnimations(library(...tracks));
  for (const [i, a] of tracks.entries()) {
    assert.equal(a.getKeys(), original[i]);
    assert.equal(characterAnimationChannel(a), null);
  }
  const active = track(), playing = library(active);
  playing.animationGroups[0].isStarted = true;
  compactCharacterAnimations(playing);
  assert.equal(characterAnimationChannel(active), null);
});

// Compare the same Web implementation with untouched and packed glTF input.
// Omit source pose deliberately to force every fallback channel on every clip.
function sampleAll(container, scene) {
  const view = createActorView(container, scene, 'actor');
  const hash = createHash('sha256'), row = new Float64Array(10);
  try {
    for (const [name, group] of view.clips) {
      const duration = (group.to - group.from) / group.targetedAnimations[0].animation.framePerSecond;
      for (const fraction of [0, .37, 1]) {
        assert.ok(sampleAnimation(view, name, duration * fraction));
        for (const {target:t} of view.bindPose) {
          t.position.toArray(row, 0); t.scaling.toArray(row, 3); t.rotationQuaternion.toArray(row, 6);
          hash.update(row);
        }
      }
    }
    return hash.digest('hex');
  } finally { view.dispose(); }
}
const root = process.env.WEBPVP_CHARACTER_ASSETS ?? resolve(import.meta.dirname, '../../artifacts');
const lp = resolve(root, 'lp/lp-runtime.glb');
test('real LP model preserves every decoded frame/value and independent actor-clone sample',
  {skip: !existsSync(lp) && !process.env.WEBPVP_CHARACTER_ASSETS}, async t => {
    const engine = new NullEngine(), scene = new Scene(engine);
    try {
      const body = await loadPoseContainer(scene, lp);
      for (const group of body.animationGroups) group.stop();
      const digest = () => {
        const hash = createHash('sha256'), row = new Float64Array(5);
        let packed = 0, total = 0;
        for (const group of body.animationGroups) for (const {animation} of group.targetedAnimations) {
          const keys = animation.getKeys(), channel = characterAnimationChannel(animation);
          total += keys.length;
          if (channel) packed += keys.length;
          for (let i = 0; i < keys.length; i++) {
            if (channel) {
              const {times, values, stride} = channel;
              row[0] = times[i];
              row[1] = values[i*stride]; row[2] = values[i*stride+1]; row[3] = values[i*stride+2];
              row[4] = stride === 4 ? values[i*stride+3] : 0;
            } else {
              const {frame, value} = keys[i];
              row[0] = frame / animation.framePerSecond;
              row[1] = value.x; row[2] = value.y; row[3] = value.z; row[4] = value.w ?? 0;
            }
            hash.update(row);
          }
        }
        return {packed, total, hash:hash.digest('hex')};
      };
      const before = digest(), expected = sampleAll(body, scene);
      const memory = () => {
        global.gc?.(); global.gc?.();
        const {heapUsed, arrayBuffers, rss} = process.memoryUsage();
        return {heapUsed, arrayBuffers, rss};
      };
      const original = memory();
      const start = performance.now();
      compactCharacterAnimations(body);
      const packMs = performance.now() - start;
      assert.equal(sampleAll(body, scene), expected);
      const after = digest();
      assert.equal(after.total, before.total);
      assert.equal(after.hash, before.hash);
      assert.ok(after.packed > .95 * after.total);
      t.diagnostic(JSON.stringify({clips:body.animationGroups.length, ...after, sampleDigest:expected, packMs,
        ...(global.gc ? {original, compact:memory()} : {})}));
      body.dispose();
    } finally { scene.dispose(); engine.dispose(); }
  });
