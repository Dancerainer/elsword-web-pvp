import {compactPoseDocumentSlab} from '../../packages/combat-assets/compact-pose.mjs';

// Only the large character libraries use this lane. Small indexes/effect poses
// keep their existing concurrent loader; custom/injected data is opt-in only.
export function isLargeProfessionPoseV94(url) {
  try { return /^\/assets\/[a-z0-9-]+\/runtime-pose\.json$/.test(new URL(url, 'http://pose.local').pathname); }
  catch { return false; }
}

/** Self-contained so the ordinary application bundle also contains its worker.
 * No extra distribution asset, dynamic import or server route is required. */
export function poseAssetWorkerMainV94(compact, scope = globalThis) {
  // The worker owns a freshly validated Float64 slab. Keep original times
  // (e.g. 1/30), and only narrow an entire value channel if every number,
  // including signed zero, survives the round trip. The source document is
  // immutable after publication, as with borrowed character clips.
  function packChannels(trackGroups) {
    const entries = new Map();
    let slab = null, read = 0, write = 0;
    for (const tracks of trackGroups) {
      const clocks = new Map();
      for (const track of tracks) for (const property of ['translation', 'rotation', 'scale']) {
        const channel = track[property];
        if (!channel || entries.has(channel)) continue;
        const {times, values} = channel;
        slab ??= times.buffer;
        // compactPoseDocumentSlab writes once per distinct channel in this
        // order. Never overwrite an unread interval, even on malformed input.
        if (times.buffer !== slab || values.buffer !== slab || times.byteOffset !== read ||
          values.byteOffset !== read + times.byteLength) throw Error('Invalid pose worker slab');
        read += times.byteLength + values.byteLength;
        let clock = clocks.get(times.length);
        if (!clock || !times.every((n, i) => Object.is(n, clock.view[i]))) {
          const view = new Float64Array(slab, write, times.length);
          view.set(times);
          clock = {view, offset:write, length:times.length};
          if (!clocks.has(times.length)) clocks.set(times.length, clock);
          write += times.byteLength;
        }
        const Type = values.every(n => Object.is(Math.fround(n), n)) ? Float32Array : Float64Array;
        entries.set(channel, {clock, Type, offset:write, length:values.length});
        // TypedArray.set handles overlapping ranges. Align the next channel
        // for Float64 even when a vector has an odd number of components.
        const view = new Type(slab, write, values.length);
        view.set(values);
        write += Math.ceil(view.byteLength / 8) * 8;
      }
    }
    if (!slab) return null;
    const buffer = write === slab.byteLength ? slab :
      slab.transferToFixedLength ? slab.transferToFixedLength(write) : slab.slice(0, write);
    for (const [channel, {clock, Type, offset, length}] of entries) {
      if (clock.view.buffer !== buffer) clock.view = new Float64Array(buffer, clock.offset, clock.length);
      channel.times = clock.view;
      channel.values = new Type(buffer, offset, length);
    }
    return buffer;
  }

  scope.onmessage = async ({data}) => {
    if (data?.kind !== 'load') return;
    try {
      const response = await scope.fetch(data.url);
      if (!response.ok) throw Error(`${data.sourceUrl}: HTTP ${response.status}`);
      const document = compact(await response.json());
      if (document?.schemaVersion !== 1 || !Array.isArray(document.frames) || !Array.isArray(document.clips)) {
        throw Error('Invalid runtime pose document: ' + data.sourceUrl);
      }
      const trackGroups = [...document.clips.map(clip => clip.tracks ?? []), ...Object.values(document.sharedClipTrackSupplements ?? {})];
      const buffer = packChannels(trackGroups);
      scope.postMessage({kind:'result',id:data.id,document,transferCount:buffer ? 1 : 0,packedBytes:buffer?.byteLength ?? 0}, buffer ? [buffer] : []);
    } catch (error) {
      scope.postMessage({kind:'error',id:data.id,name:error.name,message:error.message});
    }
  };
}

export function poseAssetWorkerSourceV94() {
  return `(${poseAssetWorkerMainV94.toString()})(${compactPoseDocumentSlab.toString()});`;
}

/** One worker, one active large JSON parse. Queued messages contain URLs only.
 * Transport failure falls back to the supplied loader; asset/validation errors
 * retain their normal rejection/retry semantics. Disposal never starts a
 * fallback fetch. A worker result is never used by a combat/render frame. */
export function createPoseAssetWorkerV94({
  workerFactory = source => {
    const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
    try { const worker = new Worker(url, {name:'profession-pose-v94'}); return {worker,release:() => URL.revokeObjectURL(url)}; }
    catch (error) { URL.revokeObjectURL(url); throw error; }
  },
  maximumQueued = 16, timeoutMs = 120000, idleTimeoutMs = 250,
  setTimer = setTimeout, clearTimer = clearTimeout,
} = {}) {
  if (!Number.isSafeInteger(maximumQueued) || maximumQueued < 1 || !Number.isFinite(timeoutMs) || timeoutMs <= 0
    || !Number.isFinite(idleTimeoutMs) || idleTimeoutMs < 0) throw Error('Invalid pose worker limits');
  const queue = [], metrics = {requests:0,completed:0,fallbacks:0,dataFailures:0,workerFailures:0,workerStarts:0,idleRetires:0,transfers:0,packedBytes:0,peakQueued:0,peakActive:0};
  let handle = null, active = null, idleTimer = null, idleGeneration = 0, serial = 0, disposed = false, disabled = false;
  const closed = () => Error('Profession asset cache disposed');
  function release() {
    idleGeneration++;
    if (idleTimer !== null) { clearTimer(idleTimer); idleTimer = null; }
    const current = handle; handle = null;
    if (!current) return;
    if (current.worker) {
      current.worker.onmessage = current.worker.onerror = current.worker.onmessageerror = null;
      try { current.worker.terminate?.(); } catch { /* a failed worker is already retired */ }
    }
    try { current.release?.(); } catch { /* disposal must still settle every waiter */ }
  }
  function fallback(job) {
    if (disposed) { job.reject(closed()); return; }
    metrics.fallbacks++;
    Promise.resolve().then(() => { if (disposed) throw closed(); return job.fallback(); }).then(job.resolve, job.reject);
  }
  function failTransport() {
    if (disposed || disabled) return;
    disabled = true; metrics.workerFailures++;
    const jobs = active ? [active, ...queue] : [...queue];
    if (active) clearTimer(active.timeout);
    active = null; queue.length = 0; release();
    for (const job of jobs) fallback(job);
  }
  function pump() {
    if (disposed || disabled || active) return;
    if (!queue.length) {
      // The transferred slab belongs to the page. Retire the idle parsing
      // isolate too, so its large dead JSON heap does not live through battle.
      const owner = handle;
      if (owner && idleTimer === null) {
        const generation = ++idleGeneration;
        idleTimer = setTimer(() => {
          if (disposed || disabled || active || queue.length || handle !== owner || idleGeneration !== generation) return;
          metrics.idleRetires++; release();
        }, idleTimeoutMs);
      }
      return;
    }
    active = queue.shift();
    metrics.peakActive = 1;
    active.timeout = setTimer(failTransport, timeoutMs);
    try { handle.worker.postMessage({kind:'load',id:active.id,url:active.url,sourceUrl:active.sourceUrl}); }
    catch { failTransport(); }
  }
  function initialize() {
    if (handle) {
      if (idleTimer !== null) { clearTimer(idleTimer); idleTimer = null; idleGeneration++; }
      return true;
    }
    try {
      handle = workerFactory(poseAssetWorkerSourceV94());
      if (!handle?.worker?.postMessage || !handle.worker.terminate) throw Error('Invalid pose worker');
      metrics.workerStarts++;
      handle.worker.onerror = event => { event?.preventDefault?.(); failTransport(); };
      handle.worker.onmessageerror = failTransport;
      handle.worker.onmessage = ({data}) => {
        if (disposed || disabled) return;
        if (!active || data?.id !== active.id || !['result','error'].includes(data.kind)) { failTransport(); return; }
        const job = active;
        if (data.kind === 'result' && (!data.document || ![0,1].includes(data.transferCount)
          || !Number.isSafeInteger(data.packedBytes) || data.packedBytes < 0)) { failTransport(); return; }
        clearTimer(job.timeout); active = null;
        if (data.kind === 'error') {
          metrics.dataFailures++;
          const error = Error(data.message); error.name = data.name ?? 'Error'; job.reject(error);
        } else {
          metrics.completed++; metrics.transfers += data.transferCount; metrics.packedBytes += data.packedBytes;
          job.resolve(data.document);
        }
        pump();
      };
      return true;
    } catch { disabled = true; metrics.workerFailures++; release(); return false; }
  }
  return {
    load(url, fallbackLoad, sourceUrl = url) {
      if (disposed) return Promise.reject(closed());
      if (typeof fallbackLoad !== 'function') return Promise.reject(Error('Pose worker fallback required'));
      metrics.requests++;
      return new Promise((resolve, reject) => {
        const job = {id:++serial,url,sourceUrl,fallback:fallbackLoad,resolve,reject};
        if (disabled || !initialize() || queue.length >= maximumQueued) { fallback(job); return; }
        queue.push(job); metrics.peakQueued = Math.max(metrics.peakQueued, queue.length); pump();
      });
    },
    proof() { return {...metrics,active:active ? 1 : 0,queued:queue.length,liveWorkers:handle ? 1 : 0,disabled,disposed}; },
    dispose() {
      if (disposed) return; disposed = true;
      if (active) { clearTimer(active.timeout); active.reject(closed()); active = null; }
      for (const job of queue) job.reject(closed()); queue.length = 0; release();
    },
  };
}
