// Record the actions delivered to combat, including sampled double-tap edges.
// Physical bindings, DOM timestamps and account identities are unnecessary.
const fields = ['held','pressed','released','pureDouble','oneDouble'];
const actions = new Set(['LEFT','RIGHT','UP','DOWN','X','Z','A','S','D','C','Q','W','E','R','AWAKEN','SPECIAL','DASH']);
const empty = Object.freeze([]);
const maxFrames = 60 * 330;

function validKeys(keys) {
  return Array.isArray(keys) && keys.length <= actions.size && keys.every(key=>actions.has(key));
}

export function createSparringInputRecorder() {
  let previous = {}, frames = 0, valid = true;
  const changes = [];
  return {
    record(dt, input = {}) {
      if (!valid) return;
      if (dt !== 1/60 || frames >= maxFrames) { valid=false; return; }
      input ??= {};
      let changed = (input.sampledDevice === true) !== Boolean(previous.sampledDevice);
      for (const field of fields) {
        const keys = input[field] ?? empty, prior = previous[field] ?? empty;
        if (!validKeys(keys)) { valid=false; return; }
        if (keys.length !== prior.length || keys.some((key,i)=>prior[i]!==key)) changed=true;
      }
      if (changed) {
        previous = {frame:frames};
        if (input.sampledDevice === true) previous.sampledDevice = true;
        for (const field of fields) if (input[field]?.length) previous[field] = [...input[field]];
        changes.push(previous);
      }
      frames++;
    },
    finish() { return valid ? {hz:60,frames,changes} : null; },
  };
}

export function* sparringReplayInputs(trace) {
  if (trace?.hz !== 60 || !Number.isInteger(trace.frames) || trace.frames < 0 || trace.frames > maxFrames ||
      !Array.isArray(trace.changes) || trace.changes.length > trace.frames) throw Error('Invalid sparring input trace');
  let last = -1;
  for (const change of trace.changes) {
    if (!change || !Number.isInteger(change.frame) || change.frame<=last || change.frame>=trace.frames ||
        (change.sampledDevice !== undefined && typeof change.sampledDevice!=='boolean') ||
        fields.some(field=>change[field]!==undefined && !validKeys(change[field]))) throw Error('Invalid sparring input change');
    last = change.frame;
  }
  let at = 0, packet = {};
  for (let frame=0;frame<trace.frames;frame++) {
    const change = trace.changes[at];
    if (change?.frame === frame) {
      packet = {sampledDevice:change.sampledDevice===true};
      for (const field of fields) if (change[field]?.length) packet[field] = change[field];
      at++;
    }
    yield packet;
  }
}
