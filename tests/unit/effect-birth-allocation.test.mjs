import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createEffectRuntime} from '../../packages/effect-runtime/index.mjs';
import {createEffectRuntime as before} from '../fixtures/effect-runtime-before-v95.mjs';

// Frozen earlier Web runtime, never an original-client reference. Feed the
// same source declarations to each implementation independently of rendering.
const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url)));
const index=read('contracts/lp-fx-index.json');
const formation=Object.values(read('packages/combat-core/lp-profile.json').effectSets.EffectSet_AN_Formation_Start.raw)
  .map(e=>index.templates[e.NAME]).filter(t=>t?.kind==='particle'&&
    t.fields.TriggerCount===undefined&&t.fields.TriggerTime===undefined);
const storm=Object.keys(index.templates).filter(name=>/^ADD_PSYCHIC_STORM_L0[1-6]$/.test(name));

function fixture(create,native){
  const calls=[],events=[];
  const log=(kind,p)=>events.push([kind,p.id,p.name,p.position.slice(),p.velocity.slice()]);
  const runtime=create({index,seed:2016,effectQuality:{level:'medium',particleDivisor:8,sourceFamily:'add'},
    onBirth:p=>log('birth',p),onDeath:p=>log('death',p),uvConsumer:()=>true,
    nativeRandom:native?{randomFloat(min,max,word){
      calls.push([min,max,word]);return Math.fround(min+Math.abs(max-min)*word/32768);
    }}:undefined});
  for(let i=0;i<4;i++)for(const t of formation)runtime.add(t.name,{position:[i*100,50,0]});
  return {runtime,calls,events,tick(frame){
    if(frame%86===0)for(let i=0;i<4;i++)for(const name of storm)runtime.add(name,{position:[i*100,50,0]});
    runtime.step(1/60);
  }};
}

for(const native of [false,true])test('four simultaneous ADD formations and Storm bursts preserve particle state and RNG ('+
  (native?'callback':'JS')+')',()=>{
  assert.equal(formation.length,25);assert.equal(storm.length,6);
  const old=fixture(before,native),current=fixture(createEffectRuntime,native);
  let peak=0;
  for(let frame=0;frame<120;frame++){
    old.tick(frame);current.tick(frame);
    assert.deepEqual(current.calls,old.calls);
    assert.deepEqual(current.events,old.events);
    old.calls.length=current.calls.length=old.events.length=current.events.length=0;
    peak=Math.max(peak,current.runtime.count);
    assert.equal(current.runtime.count,old.runtime.count);
    if(frame%15===0||frame===85||frame===86||frame===119){
      assert.deepEqual(current.runtime.emitters,old.runtime.emitters);
      assert.deepEqual(current.runtime.particles,old.runtime.particles);
    }
  }
  assert.ok(peak>=300);
  old.runtime.clear();current.runtime.clear();
  assert.deepEqual(current.events,old.events);assert.equal(current.runtime.count,0);
});

test('a callback-owned velocity vector is never mutated or reused as a particle destination',()=>{
  const velocity=Object.freeze([.1,-0,4.5]);
  const template={kind:'particle',name:'borrowed',unsupported:[],fields:{Lifetime:1,NumParticles:2},
    events:[{property:'Velocity',start:0,end:0,fade:false,value:{random:[0,1]}}]};
  const runtime=createEffectRuntime({index:{templates:{borrowed:template}},nativeRandom:{randomFloat:()=>velocity}});
  const a=runtime.emitParticle('borrowed'),b=runtime.emitParticle('borrowed');
  assert.deepEqual(a.velocity,velocity.map(Math.fround));
  assert.notEqual(a.velocity,a.values.Velocity);
  assert.notEqual(a.velocity,b.velocity);
  for(const key of Object.keys(a.values))if(Array.isArray(a.values[key]))assert.notEqual(a.values[key],b.values[key]);
  runtime.step(1/60);
  assert.deepEqual(velocity,[.1,-0,4.5]);
});
