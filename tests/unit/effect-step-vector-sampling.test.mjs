import test from 'node:test';
import assert from 'node:assert/strict';
import * as current from '../../packages/effect-runtime/index.mjs';
import * as previous from '../fixtures/effect-runtime-before-v95.mjs';

// The oracle is the earlier Web implementation. This compares presentation
// state only and makes no claim about native-client timing.
const event=(property,start,value,end=start)=>({property,start,end,value,fade:end>start});
const tracks=[
  event('Color',0,[.3,.1,.5,-0]),event('Color',.01,[.3,.1,.5,.7],.1),event('Color',.1,[.3,.1,.5,0],.25),
  event('Size',.015,[1.3,1.3,1.3]),event('Scale',.02,.8,.11),event('Size',.1,[4,5,-0],.25),
  event('Rotate',0,[1,1,1]),event('Rotate',.05,[-.1,100,-360],.2),
  event('TEX0UV',0,[2,2],.2),event('Tex1UV',0,[0,-0]),event('Tex2UV',0,[.1,.9],.25),
  event('Velocity',0,[.1,2,-1],.1),event('Texture',0,'light.dds'),
];

test('repeated and reversed samples write the current particle vectors without caching stale destinations',()=>{
  const channels=current.compileEvents({events:tracks}),before=previous.compileEvents({events:tracks});
  const values=current.createEventSample(channels),expected=previous.createEventSample(before);
  for(const age of [.25,.1,.01,-.001,.05,.1,.1,0,.25]){
    const refs={};
    for(const key of ['Color','Size','Rotate','Velocity','Tex0UV','Tex1UV','Tex2UV']){
      expected[key]=expected[key].slice().fill(-23);
      refs[key]=values[key]=values[key].slice().fill(-23);
    }
    assert.equal(current.sampleEventsToRef(channels,age,values),values);
    assert.deepEqual(values,previous.sampleEventsToRef(before,age,expected));
    for(const [key,ref] of Object.entries(refs))assert.equal(values[key],ref);
  }
});

function nestedStep(api){
  const lifecycle=[],draws=[];
  const template={name:'spark',kind:'particle',unsupported:[],fields:{
    Lifetime:.22,NumParticles:4,Trace:true,UseLand:true,Gravity:[{random:[-5,5]},-120,{random:[-2,2]}],
  },events:[...tracks,event('EventTimer',.09,.01),event('Crash',.01,[{random:[-1,1]},0,0],.18)]};
  const record=(type,p)=>lifecycle.push([type,p.id,p.age,p.position.slice(),p.values.Color.slice()]);
  let reenter=false;
  const runtime=api.createEffectRuntime({index:{templates:{spark:template}},seed:2016,uvConsumer:()=>true,
    onBirth:p=>record('birth',p),onDeath:p=>record('death',p),
    nativeRandom:{randomFloat(lo,hi,word){
      draws.push([lo,hi,word]);
      if(reenter){
        reenter=false;
        runtime.step(1/240);
        record('nested',first);
      }
      return Math.fround(lo+(hi-lo)*word/32768);
    }}});
  const first=runtime.emitParticle('spark',{position:[0,.01,0],landPosition:0});
  runtime.emitParticle('spark',{position:[1,.2,0],landPosition:0,traceMore:true});
  return {runtime,lifecycle,draws,tick(i){
    reenter=i===1;
    for(const e of runtime.emitters.values()){e.axis[1]=i*3;e.position[0]=i*.125;}
    runtime.step(1/60);
  }};
}

test('gravity callback reentry preserves event clocks, RNG, positions and lifecycle order',()=>{
  const expected=nestedStep(previous),actual=nestedStep(current);
  for(let frame=0;frame<16;frame++){
    expected.tick(frame);actual.tick(frame);
    assert.deepEqual(actual.draws,expected.draws);
    assert.deepEqual(actual.lifecycle,expected.lifecycle);
    assert.deepEqual(actual.runtime.emitters,expected.runtime.emitters);
    assert.deepEqual(actual.runtime.particles,expected.runtime.particles);
  }
  assert.deepEqual(actual.lifecycle.map(row=>row[0]),['birth','birth','nested','death','death']);
});
