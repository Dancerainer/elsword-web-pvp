/** Runtime storage only: retain the original double precision keys and times.
 * Packed channels remove one JS array allocation per animation key. Sources on
 * disk remain immutable and the sampler returns the same ordinary vectors. */
export function compactPoseDocument(document) {
  if (document?.schemaVersion !== 1 || !Array.isArray(document.frames) || !Array.isArray(document.clips)) return document;
  for (const clip of document.clips) for (const track of clip.tracks ?? []) {
    for (const property of ['translation', 'rotation', 'scale']) {
      const channel = track[property];
      if (!channel || channel.stride !== undefined) continue;
      const stride = property === 'rotation' ? 4 : 3;
      if (!Array.isArray(channel.times) || !Array.isArray(channel.values) || !channel.times.length
        || channel.times.length !== channel.values.length
        || channel.times.some((n,i) => !Number.isFinite(n) || i > 0 && n < channel.times[i-1])
        || channel.values.some(row => !Array.isArray(row) || row.length !== stride || row.some(n => !Number.isFinite(n)))) {
        throw Error('Invalid runtime pose channel: ' + clip.name + '/' + track.frame_name + '/' + property);
      }
      const values = new Float64Array(channel.values.length * stride);
      for (let i = 0; i < channel.values.length; i++) values.set(channel.values[i], i * stride);
      channel.times = Float64Array.from(channel.times);
      channel.values = values;
      channel.stride = stride;
    }
  }
  return document;
}

/** Worker loading owns the fresh JSON document. Use one transferable backing
 * store, rather than putting tens of thousands of small channel buffers in an
 * IPC transfer list. This function intentionally has no module dependencies:
 * its source is included in the bundled loading worker, not fetched at runtime.
 * Values/times remain Float64; no resampling or precision reduction occurs. */
export function compactPoseDocumentSlab(document) {
  if (document?.schemaVersion !== 1 || !Array.isArray(document.frames) || !Array.isArray(document.clips)) return document;
  let length = 0;
  const channels = [], seen = new Set();
  // Sibling professions append these independently sourced attachment tracks
  // in composeCharacterPose. Leaving them as nested JSON arrays would clone a
  // second large key tree onto the main thread (notably MM's shared ADD clips).
  // They retain their original placement and identity; only numeric storage
  // joins the same slab as this document's own clips.
  const groups = [...document.clips];
  for (const [name, tracks] of Object.entries(document.sharedClipTrackSupplements ?? {})) {
    if (!Array.isArray(tracks)) throw new TypeError('Invalid shared character supplements: ' + name);
    groups.push({name:'shared:' + name, tracks});
  }
  for (const clip of groups) for (const track of clip.tracks ?? []) {
    for (const property of ['translation', 'rotation', 'scale']) {
      const channel = track[property];
      if (!channel || seen.has(channel)) continue;
      seen.add(channel);
      const stride = property === 'rotation' ? 4 : 3;
      const packed = channel.stride !== undefined;
      if (!(Array.isArray(channel.times) || channel.times instanceof Float64Array) || !channel.times.length
        || (packed ? channel.stride !== stride || !(channel.values instanceof Float64Array)
          || channel.values.length !== channel.times.length * stride
          || channel.values.some(n => !Number.isFinite(n))
          : !Array.isArray(channel.values) || channel.times.length !== channel.values.length
          || channel.values.some(row => !Array.isArray(row) || row.length !== stride || row.some(n => !Number.isFinite(n))))
        || channel.times.some((n, i) => !Number.isFinite(n) || i > 0 && n < channel.times[i - 1])) {
        throw Error('Invalid runtime pose channel: ' + clip.name + '/' + track.frame_name + '/' + property);
      }
      channels.push({channel, stride, packed});
      length += channel.times.length * (1 + stride);
    }
  }
  const slab = new Float64Array(length);
  let offset = 0;
  for (const {channel, stride, packed} of channels) {
    const times = slab.subarray(offset, offset += channel.times.length);
    const values = slab.subarray(offset, offset += channel.times.length * stride);
    times.set(channel.times);
    if (packed) values.set(channel.values);
    else for (let i = 0; i < channel.values.length; i++) values.set(channel.values[i], i * stride);
    channel.times = times; channel.values = values; channel.stride = stride;
  }
  return document;
}
