import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync, gunzipSync} from 'node:zlib';
import {encodePagesPose} from '../../tools/pages-pose.mjs';
import {decodePagesPose} from '../../apps/web/pages-pose.mjs';

const text = Buffer.from('[0.15625,-0.3125,0.10000000149011612]');
// The three IEEE 754 words are 3e200000, bea00000 and 3dcccccd, arranged
// by byte plane from least significant to most significant.
const packed = Buffer.from([
  0x50, 0x53, 0x45, 0x31, 0, 0, 0, text.length, 0, 0, 0, 3,
  91, 0, 44, 0, 44, 0, 93,
  0, 0, 0xcd, 0, 0, 0xcc, 0x20, 0xa0, 0xcc, 0x3e, 0xbe, 0x3d
]);

test('Pages pose byte layout matches independent float words even in a sliced buffer', () => {
  const input = Buffer.concat([Buffer.from([7]), packed, Buffer.from([2])]).subarray(1, -1);
  assert.ok(text.equals(decodePagesPose(input)));
  assert.deepEqual(encodePagesPose(text), packed);
});

test('the original numeric spellings, signed zero, UTF-8 and fractional clocks survive gzip', () => {
  const source = Buffer.from('{"clip":"Rush · 0.15625","times":[0.0,0.03333333333333333,0.1],\n' +
    '"values":[-0.0,-0,1.0000,0.10000000149011612,6.103515625e-05,6.103515625e-5,0.00006103515625]}');
  const encoded = encodePagesPose(source);
  assert.equal(encoded.readUInt32BE(8), 3);
  const result = Buffer.from(decodePagesPose(gunzipSync(gzipSync(encoded))));
  assert.deepEqual(result, source);
  const parsed = JSON.parse(result);
  assert.equal(parsed.times[1], 1/30);
  assert.ok(Object.is(parsed.values[0], -0));
  assert.equal(parsed.values[4], 2**-14);
});

test('unpacked decimals and integers without any eligible tokens remain intact', () => {
  const source = Buffer.from('{"times":[1,0.1,0.2,-0.0],"literal":"\\u0000"}');
  assert.ok(source.equals(decodePagesPose(encodePagesPose(source))));
});

test('invalid pose layouts fail before publishing JSON to the original loader', () => {
  assert.throws(() => encodePagesPose(Buffer.from([0])), /Invalid pose source/);
  assert.throws(() => decodePagesPose(packed.subarray(0, 11)), /Truncated/);
  const change = (index, byte) => {
    const result = Buffer.from(packed);
    result[index] = byte;
    return result;
  };
  assert.throws(() => decodePagesPose(change(0, 0)), /Unknown/);
  assert.throws(() => decodePagesPose(change(4, 128)), /Invalid pose size/);
  assert.throws(() => decodePagesPose(change(11, 16)), /Invalid pose size/);
  assert.throws(() => decodePagesPose(change(12, 0)), /Missing pose number/);
  assert.throws(() => decodePagesPose(change(13, 32)), /Inconsistent/);
  assert.throws(() => decodePagesPose(change(7, 9)), /Inconsistent/);
  assert.throws(() => decodePagesPose(change(packed.length - 1, 0x7f)), /Invalid pose number/);
});
