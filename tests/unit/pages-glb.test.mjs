import test from 'node:test';
import assert from 'node:assert/strict';
import {compactPagesGlb} from '../../tools/pages-glb.mjs';

const pose = {schemaVersion:1, frames:[], clips:[{name:'swing', durationSeconds:1, tracks:[
  {frame_name:'hand', translation:{times:[0, .5, 1], values:[[0, 0, 0], [1, 2, 3], [4, 5, 6]]}}
]}]};

// Both channels share the clock, but only the hand has a source pose. The
// weapon needs the complete glTF curve and a separate, unshortened timeline.
function fixture(edit = () => {}) {
  const data = [[0, .5, 1], [0, 0, 0, 1, 2, -3, 4, 5, -6], [1, 2, 3, -1, 9, 4, 5, 6, 7]];
  const bin = Buffer.from(new Float32Array(data.flat()).buffer);
  let offset = 0;
  const model = {
    asset:{version:'2.0'}, buffers:[{byteLength:bin.length}], nodes:[{name:'hand'}, {name:'sword'}],
    bufferViews:data.map(row => {
      const view = {buffer:0, byteOffset:offset, byteLength:row.length * 4};
      offset += view.byteLength;
      return view;
    }),
    accessors:data.map((_, i) => ({bufferView:i, componentType:5126, count:3, type:i ? 'VEC3' : 'SCALAR'})),
    animations:[{name:'swing',
      channels:[0, 1].map(node => ({sampler:node, target:{node, path:'translation'}})),
      samplers:[1, 2].map(output => ({input:0, output, interpolation:'LINEAR'}))
    }]
  };
  edit(model);
  const json = Buffer.from(JSON.stringify(model)), size = Math.ceil(json.length / 4) * 4;
  const header = Buffer.alloc(size + 28, 32);
  header.write('glTF');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + bin.length, 8);
  header.writeUInt32LE(size, 12);
  header.write('JSON', 16);
  json.copy(header, 20);
  header.writeUInt32LE(bin.length, 20 + size);
  header.write('BIN\0', 24 + size);
  return Buffer.concat([header, bin]);
}

function channels(optimized) {
  const jsonEnd = 20 + optimized.readUInt32LE(12);
  const doc = JSON.parse(optimized.toString('utf8', 20, jsonEnd));
  function floats(index) {
    const a = doc.accessors[index], view = doc.bufferViews[a.bufferView];
    const start = jsonEnd + 8 + view.byteOffset;
    return Array.from({length:view.byteLength / 4}, (_, i) => optimized.readFloatLE(start + i * 4));
  }
  return doc.animations[0].samplers.map(s => [floats(s.input), floats(s.output)]);
}

test('Pages preserves animation endpoints and every key of fallback weapon channels', () => {
  assert.deepEqual(channels(compactPagesGlb(fixture(), pose)), [
    [[0, 1], [0, 0, 0, 4, 5, -6]],
    [[0, .5, 1], [1, 2, 3, -1, 9, 4, 5, 6, 7]]
  ]);
});

test('unmatched clips or duplicate bone names keep all animation keys', () => {
  for (const input of [fixture(doc => {doc.nodes[1].name = 'hand';}),
    fixture(doc => {doc.animations[0].name = 'unknown';})])
    assert.deepEqual(channels(compactPagesGlb(input, pose)), channels(input));
});

test('corrupt GLB chunks and unsupported sampling layouts stop the Pages build', () => {
  for (const input of [fixture().subarray(0, 20), fixture().subarray(0, -1),
    fixture(doc => {doc.bufferViews[1].byteOffset = 8000;}),
    fixture(doc => {doc.accessors[1].count = 1;}),
    fixture(doc => {doc.animations[0].samplers[0].interpolation = 'CUBICSPLINE';})])
    assert.throws(() => compactPagesGlb(input, pose), /Unexpected character GLB layout/);
});
