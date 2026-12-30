import {createPoseLibrary} from './assets/character/sample_pose.mjs';

function check(ok) {
  if (!ok) throw Error('Unexpected character GLB layout');
}

// Only for the Pages character bodies loaded with their matching source pose.
// actor-presentation.nativeBindings prefers the pose track by clip, node and
// property. Babylon still needs the target, frame range and both endpoint
// values. Keep every key of the glTF fallback tracks (e.g. fingers, weapons).
// Geometry, skins, textures and other non-animation views keep their indices.
export function compactPagesGlb(glb, pose) {
  const clips = createPoseLibrary(pose).clips;
  check(Buffer.isBuffer(glb) && glb.length >= 28 && glb.readUInt32LE(0) === 0x46546c67 &&
    glb.readUInt32LE(4) === 2 && glb.readUInt32LE(8) === glb.length && glb.toString('ascii', 16, 20) === 'JSON');
  const end = 20 + glb.readUInt32LE(12);
  check(end % 4 === 0 && end + 8 <= glb.length && glb.readUInt32LE(end + 4) === 0x004e4942 &&
    glb.readUInt32LE(end) === glb.length - end - 8);
  const doc = JSON.parse(glb.toString('utf8', 20, end));
  const bin = glb.subarray(end + 8);
  const {accessors, bufferViews, animations, nodes} = doc;
  check(doc.buffers.length === 1 && doc.buffers[0].byteLength === bin.length && !doc.buffers[0].uri);
  const duplicate = new Set(), names = new Set();
  for (const {name} of nodes) {
    if (names.has(name)) duplicate.add(name);
    names.add(name);
  }

  // The pinned converter places every animation accessor in a separate view
  // after the last non-animation byte. Timelines can serve many channels.
  const used = new Set();
  for (const animation of animations) for (const {input, output} of animation.samplers) {
    used.add(input);
    used.add(output);
  }
  const first = accessors.length - used.size, firstView = bufferViews.length - used.size;
  check(used.size && first >= 0 && firstView >= 0);
  for (const index of used) check(Number.isInteger(index) && index >= first && index < accessors.length &&
    accessors[index].bufferView === firstView + index - first);
  for (const a of accessors.slice(0, first)) check(a.bufferView < firstView && !a.sparse);
  for (const image of doc.images ?? []) check(image.bufferView < firstView);
  for (const skin of doc.skins ?? []) check(skin.inverseBindMatrices < first);
  for (const mesh of doc.meshes ?? []) for (const p of mesh.primitives) {
    check(!p.targets && (p.indices == null || p.indices < first) && Object.values(p.attributes).every(index => index < first));
  }
  let offset = bufferViews[firstView].byteOffset;
  check(offset >= 0 && offset % 4 === 0 && offset <= bin.length);
  for (const v of bufferViews.slice(0, firstView)) check(v.byteOffset + v.byteLength <= offset);
  const chunks = [bin.subarray(0, offset)];
  doc.accessors = accessors.slice(0, first);
  doc.bufferViews = bufferViews.slice(0, firstView);
  const copied = new Map();
  function copy(index, type, trim) {
    const a = accessors[index], view = bufferViews[a.bufferView];
    const width = {SCALAR:4, VEC3:12, VEC4:16}[type];
    check(a.type === type && a.componentType === 5126 && !a.sparse && !a.byteOffset && !a.normalized &&
      !view.buffer && !view.byteStride && view.byteOffset >= chunks[0].length && view.byteOffset % 4 === 0 &&
      a.count > 0 && Number.isInteger(a.count) && view.byteLength === a.count * width &&
      view.byteOffset + view.byteLength <= bin.length);
    const pair = trim && a.count > 2;
    const key = index * 2 + Number(pair);
    if (copied.has(key)) return copied.get(key);
    const data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const count = pair ? 2 : a.count;
    if (pair) chunks.push(data.subarray(0, width), data.subarray(-width));
    else chunks.push(data);
    const next = doc.accessors.length;
    doc.accessors.push({...a, count, bufferView:doc.bufferViews.length});
    doc.bufferViews.push({...view, byteOffset:offset, byteLength:count * width});
    offset += count * width;
    copied.set(key, next);
    return next;
  }

  for (const animation of animations) {
    const clip = clips.get(animation.name);
    const shorten = new Map();
    for (const {target, sampler} of animation.channels) {
      const name = nodes[target.node].name;
      const type = {translation:'VEC3', rotation:'VEC4', scale:'VEC3'}[target.path];
      const row = animation.samplers[sampler];
      check(type && row && row.interpolation === 'LINEAR' && accessors[row.input].count === accessors[row.output].count);
      const previous = shorten.get(sampler);
      const source = clip?.tracks.get(name)?.[target.path];
      check(!previous || previous.type === type);
      const trim = previous?.trim !== false && !duplicate.has(name) && !!source?.times?.length &&
        source.values?.length === source.times.length;
      shorten.set(sampler, {type, trim});
    }
    check(shorten.size === animation.samplers.length);
    for (const [index, {type, trim}] of shorten) {
      const row = animation.samplers[index];
      row.input = copy(row.input, 'SCALAR', trim);
      row.output = copy(row.output, type, trim);
    }
  }

  doc.buffers[0].byteLength = offset;
  const json = Buffer.from(JSON.stringify(doc));
  const size = Math.ceil(json.length / 4) * 4;
  const header = Buffer.alloc(28 + size, 32);
  glb.copy(header, 0, 0, 20);
  header.writeUInt32LE(header.length + offset, 8);
  header.writeUInt32LE(size, 12);
  json.copy(header, 20);
  header.writeUInt32LE(offset, 20 + size);
  header.writeUInt32LE(0x004e4942, 24 + size);
  return Buffer.concat([header, ...chunks]);
}
