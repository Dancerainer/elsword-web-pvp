import test from 'node:test';
import assert from 'node:assert/strict';
import {duelParts, createWarmQueue} from '../../apps/web/pages-warm.mjs';
import {openingSound} from '../../apps/web/pages-sounds.mjs';
import {warmGroup} from '../../tools/pages-packs.mjs';

const roof = 'elder-wally-castle-roof-stage4', center = 'elder-wally-castle-center-stage4';
const preload = {RF:[0, 1], LK:[2, 1], GM:[3], [roof]:[4], [center]:[5], common:[6]};
const packs = ['rf', 'shared', 'lk', 'gm', 'roof', 'center', 'base'].map(hash => [[hash], false, 1, 1]);
packs[0] = [['rf', 'rf2'], true, 2000000, 1048580];

test('interleave the selected bodies and arena, including mirror matches and shared parts once', () => {
  const select = (opponent, map) => duelParts({player:'RF', opponent, map}, preload, packs);
  const parts = select('LK', roof);
  assert.deepEqual(parts.map(([hash]) => hash), ['rf','lk','roof','base','shared','rf2']);
  assert.equal(parts.at(-1)[1], 4);
  assert.deepEqual(select('RF', center).map(([hash]) => hash), ['rf','center','base','shared','rf2']);
  assert.deepEqual(select('BM', center), []);
  assert.deepEqual(select('LK', 'RF'), []);
  assert.deepEqual(select('GM', 'toString'), []);
});

test('change priority during an in-flight download and discard the rest of the old plan', async () => {
  const seen = [], states = [];
  let release, notify;
  const first = new Promise(resolve => { notify = resolve; });
  const cached = new Set(['base']);
  const job = createWarmQueue({
    slots:1, cached:async () => cached, report:s => states.push(s),
    async load(hash) {
      seen.push(hash);
      if (hash === 'A') {
        notify();
        await new Promise(resolve => { release = resolve; });
      }
      cached.add(hash);
    }
  });
  const flight = job.set(1, [['A',1],['obsolete',1]]);
  await first;
  job.cancel();
  const next = job.set(2, [['A',1],['base',2],['B',3]]);
  assert.equal(job.set(2, [['B',3]]), next);
  release();
  await Promise.all([flight, next]);
  assert.deepEqual(seen, ['A','B']);
  assert.deepEqual(states.filter(s => s.state === 'ready'), [{state:'ready',id:2,available:6,total:6}]);
});

test('cancel stale work and allow a failed resource to be retried on demand', async () => {
  const loads = [], states = [];
  const job = createWarmQueue({
    cached:async () => new Set(), report:s => states.push(s),
    async load(hash) { loads.push(hash); if (hash === 'fail') throw Error('offline'); }
  });
  const cancelled = job.set(1, [['old',1]]);
  job.cancel();
  await cancelled;
  await job.set(2, [['fail',2], ['ok',3]]);
  assert.deepEqual(loads, ['fail','ok']);
  assert.deepEqual(states.at(-1), {id:2, state:'partial', available:3, total:5});
});

test('load only opening cues, selected models and playable stage files ahead of use', () => {
  assert.equal(warmGroup('scene/' + center + '/scene.glb'), center);
  assert.equal(warmGroup('scene/' + roof + '/collision.json'), roof);
  assert.equal(warmGroup('scene/' + roof + '/textures/unreferenced.png'), '');
  for (const id of ['lk','gm','rf']) {
    assert.equal(warmGroup(id + '/' + id + '-runtime.glb'), id.toUpperCase());
    assert.equal(warmGroup(id + '/runtime-pose.json'), id.toUpperCase());
  }
  assert.equal(openingSound('audio/pvp/Fight.ogg'), true);
  assert.equal(openingSound('audio/RavenVoice_ArcEnemy.ogg'), false);
});

test('show streaming progress without counting retried bytes as completed', async () => {
  const states = [];
  const job = createWarmQueue({
    cached:async () => new Set(['shared']), report:state => states.push(state),
    async load(hash, progress) { progress(50); progress(20); progress(100); }
  });
  await job.set(1, [['shared',10],['body',100]]);
  assert.deepEqual(states.map(s => s.available),[10,60,30,110,110,110]);
  assert.deepEqual(states.filter(s => s.state === 'ready'),[{state:'ready',id:1,total:110,available:110}]);
});
