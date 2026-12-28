import {Animation} from '@babylonjs/core/Animations/animation.pure.js';
import {Quaternion, Vector3} from '@babylonjs/core/Maths/math.vector.pure.js';

// The character sampler reads the original pose where available. Missing
// channels use glTF values, so deleting those keys or deriving them from the
// pose would break e.g. sibling weapons. Keep the exact decoded frames and
// values, without one Babylon vector and one JS key object per sample.
const packed = new WeakMap();
const processedGroups = new WeakSet();

function expand(array) {
  const row = packed.get(array);
  if (row) {
    const {clock:{frames}, values, stride, proxy} = row;
    const Type = stride === 4 ? Quaternion : Vector3;
    const last = frames.length - 1;
    array[last] = array[1];
    for (let i = 1; i < last; i++) {
      const value = i === 1 && row.paddedStart ? array[0].value :
        i === last - 1 && row.paddedEnd ? array[last].value : Type.FromArray(values, i * stride);
      array[i] = {frame:frames[i], value};
    }
    packed.delete(array);
    packed.delete(proxy);
  }
  return array;
}

// AnimationGroup.clone only reads the first and last keys. Preserve both
// original objects, including glTF's normalization metadata. Other Babylon
// consumers (editing, serialization, playback) can still use the entire array.
// The render loop never samples through this proxy.
const access = {
  get(array, key, receiver) {
    const row = packed.get(array);
    if (row) {
      if (key === 'length') return row.clock.frames.length;
      if (key === '0') return array[0];
      if (key === String(row.clock.frames.length - 1)) return array[1];
      expand(array);
    }
    return Reflect.get(array, key, receiver);
  },
  set: (array, ...args) => Reflect.set(expand(array), ...args),
  has: (array, key) => Reflect.has(expand(array), key),
  defineProperty: (array, ...args) => Reflect.defineProperty(expand(array), ...args),
  deleteProperty: (array, key) => Reflect.deleteProperty(expand(array), key),
  getOwnPropertyDescriptor: (array, key) => Reflect.getOwnPropertyDescriptor(expand(array), key),
  ownKeys: array => Reflect.ownKeys(expand(array)),
  preventExtensions: array => Reflect.preventExtensions(expand(array)),
  setPrototypeOf: (array, proto) => Reflect.setPrototypeOf(expand(array), proto),
};

function eligible(animation) {
  if (!(animation instanceof Animation) || animation.runtimeAnimations.length ||
    !(animation.framePerSecond > 0) || !Number.isFinite(animation.framePerSecond)) return null;
  const property = animation.targetProperty;
  const stride = property === 'rotationQuaternion' ? 4 :
    property === 'position' || property === 'scaling' ? 3 : 0;
  if (!stride) return null;
  const keys = animation.getKeys();
  if (!Array.isArray(keys) || keys.length < 8 || packed.has(keys)) return null;
  const Type = stride === 4 ? Quaternion : Vector3;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i], v = key?.value;
    if (v?.constructor !== Type || !Number.isFinite(key.frame) ||
      key.interpolation != null || key.inTangent != null || key.outTangent != null ||
      (i > 0 && (key.frame < keys[i-1].frame || i < keys.length - 1 && !ordinaryKey(key))) ||
      !exact(v.x) || !exact(v.y) || !exact(v.z) || (stride === 4 && !exact(v.w))) return null;
  }
  return {animation, keys, stride};
}
const exact = n => Number.isFinite(n) && Math.fround(n) === n;
function ordinaryKey(key) {
  for (const name in key) if (name !== 'frame' && name !== 'value') return false;
  return true;
}

function sameFrames(a, b) {
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i].frame, b[i].frame)) return false;
  return true;
}

export function compactCharacterAnimations(container) {
  // One pair of backing buffers per clip, shared by every retargeted clone.
  // No engine prototype or map/FX/summon container is modified.
  for (const group of container.animationGroups ?? []) {
    // Siblings can request the same decoded body during roster preparation.
    if (group.isStarted || processedGroups.has(group)) continue;
    const rows = [], timelineByLength = new Map();
    let frameCount = 0, valueCount = 0;
    for (const {animation} of group.targetedAnimations ?? []) {
      const row = eligible(animation);
      if (!row) continue;
      // Many bones have identical frame times. Compare the actual Float64
      // sequence before sharing, not just the length or endpoints.
      const candidate = timelineByLength.get(row.keys.length);
      if (candidate && sameFrames(row.keys, candidate.keys)) row.timeline = candidate;
      else {
        frameCount += row.keys.length;
        if (!candidate) timelineByLength.set(row.keys.length, row);
      }
      rows.push(row);
      valueCount += row.keys.length * row.stride;
    }
    if (!rows.length) continue;
    const allFrames = new Float64Array(frameCount), allValues = new Float32Array(valueCount);
    let f = 0, v = 0;
    for (const entry of rows) {
      const {animation, keys, stride} = entry;
      const clock = entry.timeline?.clock ?? {frames:allFrames.subarray(f, f += keys.length)};
      entry.clock = clock;
      const values = allValues.subarray(v, v += keys.length * stride);
      for (let i = 0, j = 0; i < keys.length; i++) {
        if (!entry.timeline) clock.frames[i] = keys[i].frame;
        const value = keys[i].value;
        values[j++] = value.x; values[j++] = value.y; values[j++] = value.z;
        if (stride === 4) values[j++] = value.w;
      }
      const array = [keys[0], keys[keys.length - 1]];
      const proxy = new Proxy(array, access);
      const row = {array, proxy, clock, values, stride, channel:null,
        paddedStart:array[0].value === keys[1].value, paddedEnd:array[1].value === keys[keys.length - 2].value};
      packed.set(array, row);
      packed.set(proxy, row);
      animation.setKeys(proxy, true);
    }
    processedGroups.add(group);
  }
  return container;
}

export function characterAnimationChannel(animation) {
  const row = packed.get(animation.getKeys());
  if (!row) return null;
  const {array, clock, values, stride} = row, {frames} = clock;
  // The two real endpoints could have been edited via a retained reference.
  for (let end = 0; end < 2; end++) {
    const {frame, value} = array[end], i = end ? frames.length - 1 : 0, j = i * stride;
    if (!Object.is(frame, frames[i]) || !Object.is(value.x, values[j]) ||
      !Object.is(value.y, values[j+1]) || !Object.is(value.z, values[j+2]) ||
      (stride === 4 && !Object.is(value.w, values[j+3]))) {
      expand(array);
      return null;
    }
  }
  const fps = animation.framePerSecond;
  if (row.channel?.fps !== fps) {
    if (clock.fps !== fps) {
      clock.times = frames.map(frame => frame / fps);
      clock.fps = fps;
    }
    row.channel = {fps, stride, values, times:clock.times};
  }
  return row.channel;
}
