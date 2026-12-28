import test from 'node:test';
import assert from 'node:assert/strict';
import * as current from '../../packages/effect-runtime/index.mjs';
import * as previous from '../fixtures/effect-runtime-before-v95.mjs';

// Frozen Web evaluator with unconditional stable sorting and nullable ratios.
// Heap sampling is a separate diagnostic because V8 tiering is variable.
const event=(property,start,value,end=start)=>({property,start,end,fade:end>start,value});
const tracks=[
  event('Color',0,[Number.MAX_VALUE,-0,.1,.8]),
  event('Color',.1,[-Number.MAX_VALUE,.2,.3,{random:[1,-1]}],.5),
  event('Size',0,[.123456789,1,-0]),event('Scale',.1,{random:[.5,.9]},.4),
  event('SIZE',.1,[.3,.7,-1],.6),event('Scale',.4,-.5),
  event('Texture',.25,'later'),event('Texture',.05,'first'),event('Texture',.05,'tie'),
  event('Rotate',.3,[1,,3]),event('Tex0UV',0,[.2,.3],.6),
  event('Unknown',.2,[1,,3]),event('Unknown',.3,[1,2],.6),
];

function sample(api,events){
  const rng=api.seededRandom(2016),draws=[];
  rng.nativeRandom={randomFloat(lo,hi,word){
    draws.push([lo,hi,word]);return Math.fround(lo+Math.abs(hi-lo)*word/32768);
  }};
  const channels=api.compileEvents({events},rng),values=api.createEventSample(channels);
  const samples=[];
  for(const age of [.1,.4,.6,.5,.3,.05,-1,0,.1,NaN]){
    values.Size=new Float32Array([1,2,3]);
    const size=values.Size;
    assert.equal(api.sampleEventsToRef(channels,age,values),values);
    assert.equal(values.Size,size);
    samples.push(structuredClone(values));
  }
  return {samples,channels,draws,next:rng()};
}

test('sorted, tied and reversed channels keep native ids, RNG order, sparse values and exact fade boundaries',()=>{
  for(const events of [tracks,[...tracks].reverse()]){
    const actual=sample(current,events);
    assert.deepEqual(actual,sample(previous,events));
    assert.equal(actual.draws.length,2);
  }
  const {samples,channels}=sample(current,tracks);
  assert.ok(Number.isNaN(samples[0].Color[0])); // Overflow multiplied by zero.
  assert.deepEqual(channels.get('Texture').map(e=>e.nativeTextureId),[7,8,6]);
});

test('non-numeric starts retain sort coercion order and exceptions',()=>{
  function run(api,fail){
    const calls=[];
    const start=n=>({valueOf(){calls.push(n);if(fail&&n===2)throw Error('bad start');return n;}});
    const events=[0,start(2),start(1),'2',undefined,NaN].map((time,i)=>
      ({property:'Texture',start:time,value:String(i)}));
    try{return {calls,ids:api.compileEvents({events}).get('Texture').map(e=>e.nativeTextureId)};}
    catch(error){return {calls,error:[error.name,error.message]};}
  }
  for(const fail of [false,true]){
    const result=run(current,fail);
    assert.deepEqual(result,run(previous,fail));
    assert.equal(!!result.error,fail);
  }
});

test('intermediate destination writes and exceptions stay observable on absolute, fade and Scale events',()=>{
  function run(api,failAt){
    const channels=api.compileEvents({events:tracks}),values=api.createEventSample(channels);
    const writes=[],target=[0,0,0];
    values.Size=new Proxy(target,{set(array,key,value){
      writes.push([key,value]);
      if(writes.length===failAt)throw RangeError('write stopped');
      array[key]=value;return true;
    }});
    try{api.sampleEventsToRef(channels,.5,values);return {target,writes};}
    catch(error){return {target,writes,error:[error.name,error.message]};}
  }
  for(const failAt of [0,5,9]){
    const result=run(current,failAt);
    assert.deepEqual(result,run(previous,failAt));
    assert.equal(result.writes.length,failAt||12);
  }
});
