import {POSE_MAGIC, POSE_HEADER, POSE_LIMIT, poseDecimal, decodePagesPose} from '../apps/web/pages-pose.mjs';

export function encodePagesPose(source) {
  if (!Buffer.isBuffer(source) || source.length > POSE_LIMIT || source.includes(0))
    throw Error('Invalid pose source');
  // Scan in Latin-1 for a 1:1 mapping from string offsets to original bytes.
  // A full match is still checked against the decoder before substitution.
  const text = source.toString('latin1');
  const decimals = /-?\d+\.\d+(?:[eE][+-]?\d+)?/g;
  const packed = Buffer.allocUnsafe(source.length + POSE_HEADER);
  const values = new Float32Array(Math.floor(source.length / 5));
  let start = 0, cursor = POSE_HEADER, count = 0;
  for (let match; (match = decimals.exec(text));) {
    const token = match[0];
    if (token.length < 5) continue;
    const n = Number(token);
    if (!Number.isFinite(n) || Number.isInteger(n) || Math.fround(n) !== n || poseDecimal(n) !== token) continue;
    cursor += source.copy(packed, cursor, start, match.index);
    packed[cursor++] = 0;
    values[count++] = n;
    start = decimals.lastIndex;
  }
  cursor += source.copy(packed, cursor, start);
  packed.writeUInt32BE(POSE_MAGIC, 0);
  packed.writeUInt32BE(source.length, 4);
  packed.writeUInt32BE(count, 8);
  // Group corresponding bytes of successive floats so gzip can exploit runs
  // of repeated exponents without modifying any of the mantissa bits.
  const words = new Uint32Array(values.buffer, 0, count);
  for (let shift = 0; shift < 32; shift += 8) {
    for (let i = 0; i < count; i++) packed[cursor++] = words[i] >>> shift;
  }
  const result = packed.subarray(0, cursor);
  if (!source.equals(decodePagesPose(result))) throw Error('Pose failed byte verification');
  return result;
}
