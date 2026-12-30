// Build one deduplicated, interleaved list. Give each body, its pose
// library, the selected scene and shared resources a turn on a slow link.
export function duelParts({player, opponent, map}, preload, packs) {
  if (![player, opponent].every(id => ['RF','LK','GM'].includes(id)) ||
      !Object.hasOwn(preload, map) || !map.startsWith('elder-')) return [];
  const buckets = [];
  for (const key of new Set([player, opponent, map, 'common'])) {
    const indices = [...(preload[key] ?? [])].sort((a,b) => packs[b][3] - packs[a][3]);
    const bucket = [];
    for (let i = 0; ; i++) {
      const start = bucket.length;
      for (const index of indices) {
        const [parts,,, length] = packs[index];
        if (i < parts.length) bucket.push([parts[i], Math.min(1048576, length - i * 1048576)]);
      }
      if (bucket.length === start) break;
    }
    buckets.push(bucket);
  }
  const parts = new Map();
  for (let i = 0; buckets.some(b => i < b.length); i++)
    for (const bucket of buckets) if (i < bucket.length) parts.set(...bucket[i]);
  return [...parts];
}

// One queue per tab. Replacing a selection drops all unstarted work and
// keeps the same three download slots. In-flight parts stay shareable with
// real game requests and finish in the content cache even after a switch.
export function createWarmQueue({load, cached, report, slots = 3}) {
  let next, running;
  async function run() {
    while (next) {
      const job = next;
      const known = await cached();
      if (job !== next) continue;
      let available = 0, total = 0, cursor = 0, failed = false;
      const queue = [];
      for (const [hash, bytes] of job.parts) {
        total += bytes;
        if (known.has(hash)) available += bytes;
        else queue.push([hash, bytes]);
      }
      // Keep in-flight bytes separate from verified completions. A retry
      // replaces the partial count for its own part, never adding it twice.
      const partial = new Map();
      const update = state => report({state, id:job.id, total,
        available:available + [...partial.values()].reduce((sum, n) => sum + n, 0)});
      update('loading');
      async function worker() {
        while (job === next && cursor < queue.length) {
          const [hash, bytes] = queue[cursor++];
          try {
            await load(hash, received => {
              if (job !== next) return;
              partial.set(hash, Math.min(bytes, received));
              update('loading');
            });
            available += bytes;
          } catch { failed = true; }
          finally {
            partial.delete(hash);
            if (job === next) update('loading');
          }
        }
      }
      await Promise.all(Array.from({length:slots}, worker));
      if (job === next) {
        next = null;
        update(failed ? 'partial' : 'ready');
      }
    }
  }
  return {
    set(id, parts) {
      if (next?.id !== id) next = {id, parts};
      if (!running) running = run().finally(() => { running = null; });
      return running;
    },
    cancel() { next = null; }
  };
}
