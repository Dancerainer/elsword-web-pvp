// Pages keeps the original JSON contract for both pose loading paths. Only
// decimal literals that round-trip to precisely the same spelling are packed.
// All other bytes, including explicit signed zero and full-precision clocks,
// remain in the template. NUL cannot appear literally in valid JSON.
export function poseDecimal(value) {
  if (Math.abs(value) >= 1e-4) return String(value);
  const text = value.toExponential();
  // The source serializer pads single-digit negative exponents.
  return text.at(-2) === '-' ? text.slice(0, -1) + '0' + text.at(-1) : text;
}

export const POSE_MAGIC = 0x50534531; // PSE1
export const POSE_HEADER = 12;
export const POSE_LIMIT = 128 * 1024 * 1024;

export function decodePagesPose(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < POSE_HEADER)
    throw Error('Truncated pose header');
  const header = new DataView(bytes.buffer, bytes.byteOffset, POSE_HEADER);
  if (header.getUint32(0) !== POSE_MAGIC) throw Error('Unknown pose encoding');
  const length = header.getUint32(4), count = header.getUint32(8);
  const end = bytes.length - 4 * count;
  if (length > POSE_LIMIT || end < POSE_HEADER + count || length < end - POSE_HEADER)
    throw Error('Invalid pose size');

  const output = new Uint8Array(length);
  const word = new Uint32Array(1), value = new Float32Array(word.buffer);
  let position = 0, number = 0;
  for (let i = POSE_HEADER; i < end; i++) {
    if (bytes[i] !== 0) {
      output[position++] = bytes[i];
      continue;
    }
    if (number >= count) throw Error('Missing pose number');
    const p = end + number++;
    word[0] = bytes[p] | (bytes[p + count] << 8) |
      (bytes[p + 2 * count] << 16) | (bytes[p + 3 * count] << 24);
    if (!Number.isFinite(value[0]) || Number.isInteger(value[0])) throw Error('Invalid pose number');
    const text = poseDecimal(value[0]);
    for (let j = 0; j < text.length; j++) output[position++] = text.charCodeAt(j);
  }
  if (number !== count || position !== length) throw Error('Inconsistent pose payload');
  return output;
}
