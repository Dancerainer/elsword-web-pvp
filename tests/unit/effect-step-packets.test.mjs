import test from 'node:test';
import assert from 'node:assert/strict';
import {createEffectRuntime} from '../../packages/effect-runtime/index.mjs';
import {createEffectRuntime as previousRuntime} from '../fixtures/effect-runtime-before-v95.mjs';

// Compare against the frozen Web evaluator, including observations made
// during the packet before the next set of emitters can be processed.
const particle=(name,fields={},events=[])=>({name,kind:'particle',unsupported:[],events,
  fields:{Lifetime:.0625,NumParticles:1,Emitrate:64,TriggerCount:1,...fields}});
const event=(property,start,value,end=start)=>({property,start,end,value,fade:end>start});
const index={templates:{
  spark:{...particle('spark',{Gravity:[{random:[-2,2]},-9,0]},[
    event('Velocity',0,[{random:[-1,2]},1,0]),event('Velocity',.015625,[-1,2,3],.04),
    event('Color',0,[1,.5,.25,1]),event('Color',.01,[0,1,.2,0],.0625),
    event('EventTimer',.03125,.0078125),
  ]),repeated:{TraceParticleList:['child'],FinalParticleList:['tail']}},
  child:particle('child',{Lifetime:.03125}),tail:particle('tail'),
  mesh:{name:'mesh',kind:'mesh',unsupported:[],events:[],fields:{LifeTime:.0625,LifeType:'LT_TIME'}},
}};
const anchor=state=>state.anchor;

function fixture(create){
  const log=[];
  const record=(type,p)=>log.push([type,p.name,p.id,p.age,p.position.slice(),p.values.Color.slice()]);
  const fx=create({index,seed:2016,nativeRandom:{randomFloat(lo,hi,word){
    log.push(['draw',lo,hi,word]);return Math.fround(lo+(hi-lo)*word/32768);
  }},onBirth:p=>record('birth',p),onDeath:p=>record('death',p)});
  return {fx,log};
}

test('emitter growth, shrinkage and reuse preserve float expiry, next-packet children and RNG order',()=>{
  const expected=fixture(previousRuntime),actual=fixture(createEffectRuntime);
  const times=[.015625,.015625,-0,.03125,.015625,.015625,.0625,0];
  for(const count of [9,1,5]){
    for(const {fx} of [actual,expected]){
      fx.clear();
      for(let i=0;i<count;i++)fx.emitParticle('spark',{anchor,traceMore:true,position:[i,0,0]});
      fx.add('mesh');
    }
    for(const [frame,dt] of times.entries()){
      const state={anchor:[frame+.25,2,-1]};
      expected.fx.step(dt,state);actual.fx.step(dt,state);
      assert.deepEqual(actual.log,expected.log);
      assert.deepEqual(actual.fx.emitters,expected.fx.emitters);
      assert.deepEqual(actual.fx.particles,expected.fx.particles);
      if(frame===3){
        const live=[...actual.fx.particles.values()];
        assert.deepEqual(live.map(p=>p.name),['mesh']);
        assert.equal(live[0].age,.0625);
        assert.equal([...actual.fx.emitters.values()].filter(e=>e.name==='tail'&&e.age===0).length,count);
      }
      if(frame===4)assert.equal([...actual.fx.particles.values()].filter(p=>p.name==='tail').length,count);
    }
    assert.equal(actual.fx.count,0);
    assert.equal(actual.fx.emitters.size,0);
  }
});

test('movement reads a custom array iterator once and closes it on the third component',()=>{
  function run(create,inherited){
    const fx=create({index}),p=fx.emitParticle('child',{axisRotate:[45,-18,30]});
    const calls=[],vector=[-1,-2,-3];
    const target=inherited?Object.create(Array.prototype):vector;
    if(inherited)Object.setPrototypeOf(vector,target);
    Object.defineProperty(target,Symbol.iterator,{get(){
      calls.push('read');
      return function*(){
        assert.equal(this,vector);calls.push('enter');
        try{yield 1;yield -0;yield Math.PI;calls.push('extra');}
        finally{calls.push('close');}
      };
    }});
    p.velocityAccum=vector;fx.step(.015625);
    assert.deepEqual(calls,['read','enter','close']);
    assert.equal(p.velocityAccum,vector);
    return {move:p.move,position:p.position,age:p.age};
  }
  for(const inherited of [false,true])
    assert.deepEqual(run(createEffectRuntime,inherited),run(previousRuntime,inherited));
});

test('failed iterator access propagates the original exception after clock advancement',()=>{
  const fx=createEffectRuntime({index}),p=fx.emitParticle('child');
  const error=new Error('bad movement packet');
  Object.defineProperty(p.velocityAccum,Symbol.iterator,{get(){throw error;}});
  assert.throws(()=>fx.step(.015625),value=>value===error);
  assert.equal(p.age,.015625);assert.deepEqual(p.position,[0,0,0]);
  p.velocityAccum=Object.assign([1,2,3],{[Symbol.iterator]:null});
  assert.throws(()=>fx.step(0),TypeError);
});
