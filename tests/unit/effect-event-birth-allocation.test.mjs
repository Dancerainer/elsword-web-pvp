import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as current from '../../packages/effect-runtime/index.mjs';
import * as previous from '../fixtures/effect-runtime-before-v95.mjs';

// The frozen Web runtime is the oracle for allocation-only changes. Heap
// deltas depend on the JS engine and are measured outside these assertions.
function compileTwice(api,template){
  const rng=api.seededRandom(2016),calls=[];
  rng.nativeRandom={randomFloat(lo,hi,word){
    calls.push([lo,hi,word]);
    return Math.fround(lo+Math.abs(hi-lo)*word/32768);
  }};
  const first=api.compileEvents(template,rng),second=api.compileEvents(template,rng);
  const samples=[];
  for(const channels of [first,second]){
    for(const plan of channels.samplingPlan)assert.equal(plan.events,channels.get(plan.property));
    const values=api.createEventSample(channels);
    for(const age of [0,.0125,.125,.5,.8,.05]){
      api.sampleEventsToRef(channels,age,values);
      samples.push(structuredClone(values));
    }
  }
  for(const [key,events] of first){
    for(const [i,event] of events.entries()){
      const other=second.get(key)[i];
      assert.notEqual(event,other);
      if(Array.isArray(event.value))assert.notEqual(event.value,other.value);
    }
  }
  return {first,second,samples,calls,next:rng()};
}

test('random ADD lines and Stardust births keep distinct tracks, exact plans, draws and samples',()=>{
  for(const [job,names] of [
    ['lp',['ADD_Effect_Line05_2','ADD_Effect_Line12_5']],
    ['de',['ATT_Stardust_Shower_Ball_P05','ATT_Stardust_Shower_Ball_P06']],
  ]){
    const index=JSON.parse(readFileSync(new URL(`../../contracts/${job}-fx-index.json`,import.meta.url)));
    for(const name of names){
      const template={events:index.templates[name].events.filter(e=>e.property.toUpperCase()!=='VELOCITY')};
      const original=structuredClone(template),actual=compileTwice(current,template);
      assert.deepEqual(template,original);
      assert.ok(actual.calls.length>0);
      assert.deepEqual(actual,compileTwice(previous,original));
    }
  }
});

test('custom map getters keep the original receiver and callback arity across nested RNG calls',()=>{
  function run(api){
    const calls=[],nested=()=>{calls.push('inner');return .75;};
    const rng=()=>{calls.push('outer');return .25;};
    rng.nativeRandom={randomFloat(lo,hi,word){
      calls.push([lo,hi,word]);
      return api.resolveValue([[{random:[4,8]}]],nested)[0][0];
    }};
    const source=[{random:[0,1]},,[{random:[-1,1]}]];
    Object.defineProperty(source,'map',{get(){
      calls.push('get');
      return function(callback){
        calls.push([this===source,arguments.length,callback.length]);
        return Array.prototype.map.call(this,x=>callback.call('foreign',x));
      };
    }});
    const result=api.resolveValue([source,{random:[1,2]}],rng);
    assert.equal(1 in result[0],false);
    assert.deepEqual(calls.slice(0,2),['get',[true,1,1]]);
    assert.equal(calls.filter(x=>x==='get').length,1);
    return {result,calls};
  }
  assert.deepEqual(run(current),run(previous));
});

test('compilation snapshots fields before a reentrant draw and preserves Scale and Texture records',()=>{
  function run(api){
    const declaration={property:'sCaLe',start:0,end:0,fade:false,value:{random:[1,3]},tag:'before'};
    const rng=()=>{
      declaration.tag='after';declaration.start=7;declaration.property='Rotate';
      return .25;
    };
    const channels=api.compileEvents({events:[
      declaration,{property:'Texture',start:0,value:'same.dds'},
      {property:'Texture',start:0,value:'same.dds'},{property:'Unknown',start:0},
      {property:'Color',start:0,end:1,fade:true,value:[1,2]},
    ]},rng);
    const scale=channels.get('Scale')[0],size=channels.get('Size')[0];
    assert.equal(scale.tag,'before');assert.equal(scale.start,0);
    assert.notEqual(size,scale);assert.equal(size.scaleOperation,true);
    assert.deepEqual(channels.get('Texture').map(e=>e.nativeTextureId),[1,2]);
    assert.ok(Object.hasOwn(channels.get('Unknown')[0],'value'));
    assert.equal(channels.unsupported.length,1);
    return {channels,values:api.createEventSample(channels)};
  }
  assert.deepEqual(run(current),run(previous));
});
