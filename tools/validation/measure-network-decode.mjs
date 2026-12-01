// Run with Node.js from any checkout, including a shallow clone. The corpus
// uses artifacts/native/skill-values.wasm (or RF_CODEC_SKILL_VALUES).
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {decodeNetworkBinary, encodeNetworkBinary, networkJsonByteLength} from '../../packages/online/network-binary.mjs';
import {networkCodecCorpus} from '../../tests/helpers/network-codec-v59.mjs';

const repetitions = 100;
const warmupPairs = 3;
const measuredPairs = 9;
const {rows, source} = await networkCodecCorpus();
const packets = rows.map(({value}) => encodeNetworkBinary(value));

// Both paths receive the same bytes and use the installed decoder. The
// baseline reproduces the previous call sites' separate JSON size walk.
function separateSizeWalk(packet) {
  return networkJsonByteLength(decodeNetworkBinary(packet));
}

function decoderMetadata(packet) {
  return decodeNetworkBinary(packet, {returnMetadata: true}).decodedBytes;
}

let expectedTotal = 0;
for (const [index, {name, value}] of rows.entries()) {
  const expected = Buffer.byteLength(JSON.stringify(value));
  assert.equal(separateSizeWalk(packets[index]), expected, name);
  assert.equal(decoderMetadata(packets[index]), expected, name);
  expectedTotal += expected;
}

function measure(readSize) {
  let totalBytes = 0;
  const start = performance.now();
  for (let repeat = 0; repeat < repetitions; repeat++) {
    for (const packet of packets) totalBytes += readSize(packet);
  }
  const elapsedMs = performance.now() - start;
  assert.equal(totalBytes, expectedTotal * repetitions);
  return elapsedMs;
}

const separateWalkMs = [];
const decoderMetadataMs = [];
for (let pair = 0; pair < warmupPairs + measuredPairs; pair++) {
  const first = pair % 2 === 0 ? separateSizeWalk : decoderMetadata;
  const second = first === separateSizeWalk ? decoderMetadata : separateSizeWalk;
  for (const readSize of [first, second]) {
    const elapsedMs = measure(readSize);
    if (pair >= warmupPairs) {
      const samples = readSize === separateSizeWalk ? separateWalkMs : decoderMetadataMs;
      samples.push(elapsedMs);
    }
  }
}

function median(samples) {
  return samples.toSorted((a, b) => a - b)[Math.floor(samples.length / 2)];
}

const separateMedianMs = median(separateWalkMs);
const metadataMedianMs = median(decoderMetadataMs);
console.log(JSON.stringify({
  node: process.version,
  corpus: source,
  packets: packets.length,
  decodesPerSample: repetitions * packets.length,
  warmupPairs,
  measuredPairs,
  separateWalkMs,
  decoderMetadataMs,
  separateMedianMs,
  metadataMedianMs,
  elapsedReductionPercent: 100 * (1 - metadataMedianMs / separateMedianMs),
}, null, 2));
