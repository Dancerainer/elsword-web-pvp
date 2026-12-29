import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringInputRecorder,sparringReplayInputs} from '../../packages/combat-core/sparring-input-replay.mjs';

test('replay preserves same-frame edges, held-key ordering and sampled double taps without DOM data',()=>{
  const recorder=createSparringInputRecorder();
  recorder.record(1/60,{});
  const input={held:['RIGHT','LEFT','X'],pressed:['X'],pureDouble:['RIGHT'],oneDouble:['X'],sampledDevice:true,
    edges:[{key:'X',time:12345}],account:'private'};
  recorder.record(1/60,input);
  recorder.record(1/60,input);
  input.held.reverse();
  recorder.record(1/60,{released:['LEFT','RIGHT','X'],sampledDevice:true});
  recorder.record(1/60,{});
  const trace=recorder.finish();
  assert.deepEqual(trace.changes.map(x=>x.frame),[1,3,4]);
  assert.doesNotMatch(JSON.stringify(trace),/private|12345/);
  const decoded=[...sparringReplayInputs(trace)];
  assert.equal(decoded.length,5);
  assert.deepEqual(decoded[1],{held:['RIGHT','LEFT','X'],pressed:['X'],pureDouble:['RIGHT'],oneDouble:['X'],sampledDevice:true});
  assert.deepEqual(decoded[1],decoded[2]);
  assert.deepEqual(decoded[3],{released:['LEFT','RIGHT','X'],sampledDevice:true});
  assert.deepEqual(decoded[4],{sampledDevice:false});
});

test('incompatible inputs fall back to a result without a replay and invalid traces are rejected',()=>{
  for(const [dt,input] of [[.05,{}],[1/60,{held:['private text']}]]) {
    const recorder=createSparringInputRecorder();
    recorder.record(dt,input);
    assert.equal(recorder.finish(),null);
  }
  for(const changes of [[{frame:0},{frame:0}],[{frame:2}],[{frame:0,held:['other']}]]){
    assert.throws(()=>[...sparringReplayInputs({hz:60,frames:2,changes})]);
  }
});
