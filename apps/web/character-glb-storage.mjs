import {AssetContainer, Engine} from '@babylonjs/core';

// The 9.29 GLB importer gives many tiny vertex and encoded image views the
// same backing store as the complete file, including the JSON and animation
// chunks. Only touch stopped character libraries before any mesh is cloned.
// Babylon still owns the wrappers, GPU allocations and context restoration.
export function compactCharacterGlb(container) {
  if (Engine.Version !== '9.29.0' || !(container instanceof AssetContainer) ||
      !container.geometries.length || !container.textures.length ||
      !container.animationGroups.length || container.animationGroups.some(group => group.isStarted) ||
      container.morphTargetManagers.length) return container;

  const slots = new Map(), views = new Map();
  let source;
  function collect(owner, key) {
    if (!owner) return false;
    if (slots.has(owner)) return true;
    const slot = Object.getOwnPropertyDescriptor(owner, key), data = slot?.value;
    if (!slot?.writable || !data || Object.getPrototypeOf(data) !== Uint8Array.prototype ||
        !data.byteLength || data.byteOffset % 4) return false;
    source ??= data.buffer;
    if (data.buffer !== source) return false;
    slots.set(owner, {key, data});
    views.set(data, null);
    return true;
  }

  for (const geometry of container.geometries) {
    if (!geometry.meshes.length || geometry.meshes.some(mesh => !container.meshes.includes(mesh))) return container;
    const buffers = geometry.getVertexBuffers();
    if (!buffers) return container;
    for (const vertex of Object.values(buffers)) {
      const buffer = vertex.getWrapperBuffer();
      if (buffer.isUpdatable() || !collect(buffer, '_data')) return container;
    }
  }
  for (const texture of container.textures) {
    const internal = texture.getInternalTexture();
    if (!texture.url?.startsWith('data:') || !collect(texture, '_buffer') ||
        !collect(internal, '_buffer') || internal._buffer !== texture._buffer) return container;
  }

  // Require a single, whole GLB 2.0 with an embedded binary chunk. In
  // particular, a second request for the same cached library is a no-op.
  if (!(source instanceof ArrayBuffer) || source.resizable || source.byteLength < 4 * 1024 * 1024) return container;
  const header = new DataView(source);
  const bin = header.getUint32(12, true) + 28;
  if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 ||
      header.getUint32(8, true) !== source.byteLength || header.getUint32(16, true) !== 0x4e4f534a ||
      bin > source.byteLength || bin % 4 || header.getUint32(bin - 4, true) !== 0x004e4942 ||
      header.getUint32(bin - 8, true) !== source.byteLength - bin) return container;

  // Keep relative offsets between overlapping views and the original alias
  // relationships. Offsets within the packed store stay four-byte aligned.
  const ranges = [];
  let bytes = 0;
  for (const view of [...views.keys()].sort((a, b) => a.byteOffset - b.byteOffset)) {
    const start = view.byteOffset, end = start + view.byteLength;
    if (start < bin) return container;
    let range = ranges.at(-1);
    if (!range || start > range.end) {
      range = {start, end, dest:Math.ceil(bytes / 4) * 4};
      ranges.push(range);
    } else range.end = Math.max(range.end, end);
    views.set(view, range.dest + start - range.start);
    bytes = range.dest + range.end - range.start;
  }
  if (bytes > source.byteLength / 2) return container;
  const packed = new Uint8Array(bytes);
  for (const {start, end, dest} of ranges) packed.set(new Uint8Array(source, start, end - start), dest);
  for (const [view, offset] of views) views.set(view, packed.subarray(offset, offset + view.byteLength));
  // Finish all validation and new allocations before changing any slot.
  for (const [owner, {key, data}] of slots) owner[key] = views.get(data);
  return container;
}
