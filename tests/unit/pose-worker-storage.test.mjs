import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {poseAssetWorkerSourceV94} from '../../apps/web/pose-asset-worker-v94.mjs';
import {sampleChannel, sampleChannelToRef} from '../../tools/assets/character/sample_pose.mjs';

async function runWorker(document) {
  let result;
  const scope = {
    fetch:async () => ({ok:true, json:async () => document}),
    postMessage(message, transfer = []) {
      result = structuredClone(message, {transfer});
      for (const buffer of transfer) assert.equal(buffer.byteLength, 0);
    },
  };
  new Function('globalThis', poseAssetWorkerSourceV94())(scope);
  await scope.onmessage({data:{id:1, kind:'load', url:'local', sourceUrl:'fixture'}});
  return result;
}

function fixture() {
  const track = {
    frame_name:'root',
    translation:{times:[-0,1/30,1/30], values:[[0,-0,1],[1,2,3],[4,5,6]]},
    rotation:{times:[-0,1/30,1/30], values:[[0,0,0,2],[.1,.2,.3,1],[0,1,0,0]]},
    scale:{times:[+0,1/30,1/30], values:[[1,1,1],[1,2,3],[1,1,1]]},
  };
  return {schemaVersion:1, frames:[], clips:[{name:'test', tracks:[track]}],
    sharedClipTrackSupplements:{shared:[{frame_name:'weapon', translation:track.translation,
      scale:{times:[0,1/30,.5], values:[[Number.MIN_VALUE,0,1],[1,1,1],[0,0,1]]}}]}};
}

test('worker keeps exact mixed-precision channels, signed zeros, shared supplements and distinct clocks', async () => {
  const raw = fixture(), result = await runWorker(structuredClone(raw));
  assert.equal(result.kind, 'result', result.message);
  assert.equal(result.transferCount, 1);
  const track = result.document.clips[0].tracks[0], weapon = result.document.sharedClipTrackSupplements.shared[0];
  const {translation, rotation, scale} = track;
  assert.equal(translation, weapon.translation);
  assert.equal(translation.times, rotation.times);
  assert.notEqual(translation.times, scale.times);
  assert.ok(Object.is(translation.times[0], -0));
  assert.ok(Object.is(translation.values[1], -0));
  assert.ok(translation.values instanceof Float32Array);
  assert.ok(scale.values instanceof Float32Array);
  assert.ok(rotation.values instanceof Float64Array);
  assert.ok(weapon.scale.values instanceof Float64Array);
  assert.equal(weapon.scale.values[0], Number.MIN_VALUE);
  assert.equal(result.packedBytes, 320);
  for (const name of ['translation','rotation','scale']) {
    const channel = track[name], original = raw.clips[0].tracks[0][name], quaternion = name === 'rotation';
    assert.ok(channel.times instanceof Float64Array);
    assert.equal(channel.values.buffer, translation.times.buffer);
    for (const time of [-.1, 0, .013, 1/30, .2]) {
      const expected = sampleChannel(original, time, quaternion);
      assert.deepEqual(sampleChannel(channel, time, quaternion), expected);
      assert.deepEqual([...sampleChannelToRef(channel, time, quaternion, new Float64Array(channel.stride))], expected);
    }
  }
});

test('empty, full precision and damaged documents retain validation and transfer semantics', async () => {
  const empty = await runWorker({schemaVersion:1, frames:[], clips:[]});
  assert.equal(empty.transferCount, 0); assert.equal(empty.packedBytes, 0);
  const full = await runWorker({schemaVersion:1, frames:[], clips:[],
    sharedClipTrackSupplements:{x:[{scale:{times:[.1], values:[[.1,.2,.3]]}}]}});
  assert.equal(full.transferCount, 1); assert.equal(full.packedBytes, 32);
  assert.deepEqual([...full.document.sharedClipTrackSupplements.x[0].scale.values], [.1,.2,.3]);
  for (const corrupt of [row => row.times[2] = -1, row => row.values[1].pop(), row => row.values[1][0] = Infinity]) {
    const source = fixture();
    corrupt(source.clips[0].tracks[0].translation);
    const result = await runWorker(source);
    assert.equal(result.kind, 'error'); assert.match(result.message, /Invalid runtime pose channel/);
  }
});

// Independent source-array comparison: digest all times/values as doubles
// and sample the exported channels including independent attachment tracks.
function proof(document) {
  const hash = createHash('sha256');
  let channels = 0, keys = 0, bytes = 0;
  const groups = [...document.clips.map(clip => clip.tracks), ...Object.values(document.sharedClipTrackSupplements ?? {})];
  for (const tracks of groups) for (const track of tracks) for (const property of ['translation','rotation','scale']) {
    const channel = track[property];
    if (!channel) continue;
    const times = Float64Array.from(channel.times);
    const values = Float64Array.from(channel.stride ? channel.values : channel.values.flat());
    const time = times[0] + .37 * (times.at(-1) - times[0]);
    hash.update(times); hash.update(values);
    hash.update(Float64Array.from(sampleChannel(channel, time, property === 'rotation')));
    channels++; keys += times.length; bytes += times.byteLength + values.byteLength;
  }
  return {channels, keys, bytes, sha256:hash.digest('hex')};
}

const root = process.env.WEBPVP_CHARACTER_ASSETS ?? resolve(import.meta.dirname, '../../artifacts');
const file = resolve(root, 'is/runtime-pose.json');
test('IS pose retains every numeric key and interpolated sample in its smaller transferable slab',
  {skip:!existsSync(file) && !process.env.WEBPVP_CHARACTER_ASSETS}, async t => {
    const source = JSON.parse(readFileSync(file));
    const before = proof(source), result = await runWorker(source);
    assert.equal(result.kind, 'result', result.message);
    assert.equal(result.transferCount, 1);
    assert.deepEqual(proof(result.document), before);
    assert.ok(result.packedBytes < before.bytes * .65);
    t.diagnostic(JSON.stringify({...before, packedBytes:result.packedBytes}));
  });
