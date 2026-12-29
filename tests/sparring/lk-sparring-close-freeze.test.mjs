import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {assets} from './combat-assets.mjs';
import {createLkFreezeCatch} from '../../packages/combat-core/lk-sparring-freeze-catch.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';

const {profiles,presets,map,commonBuffs,versions,createRuntime}=assets.forScene('elder-wally-castle-center-stage4');
const {native,samplers}=await createRuntime();

// First actionable sample after LK awakens against an incoming dash jump.
function arena(side,gap,height,duration=32) {
  const seed=4023429721,y=0,lineId=0,x=-256*side;
  const actor=(id,team,x)=>({id,team,professionId:'LK',lineId,
    position:[x,y,-187],facing:team?-side:side,loadout:createSparringLoadout('LK')});
  const actors=[actor('lk',0,x),actor('foe',1,x+side*gap)];
  const sim=createSimulation({actors,seed,map,commonBuffs,versions,profiles,presets,...samplers,
    profile:profiles.LK,preset:{...presets.LK,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeNasod:native.nasod,nativeCritical:native.critical,nativeManaBreak:native.manaBreak});
  const [lk,foe]=sim.state.actors;
  sim.enter(foe,'RSI_DASH_JUMP','frozen jump');
  Object.assign(foe,{grounded:false,lineId:null,lastTouchLineId:lineId,y:y+height,
    vy:688,vx:-side*1124,worldStop:duration/60,mp:243,hp:23321,animationTime:.118666667});
  foe.awakening.remaining=15;
  foe.wayOfSword.state=-1;
  sim.enter(lk,'RSI_WAIT','awakening recovery');
  Object.assign(lk,{mp:97,hp:62451});
  lk.awakening.remaining=30;
  lk.wayOfSword.state=1;
  sim.drainEvents();
  const ai=createSparringAI('LK',{seed,combatProfile:a=>sim.profileFor(a),skillAvailability:i=>sim.skillAvailability(lk.id,i)});
  return {sim,lk,foe,ai,lineId};
}
function run(side,gap,height,opts={}) {
  const {sim,lk,foe,ai,lineId}=arena(side,gap,height,opts.duration);
  const hits=[],casts=[],gaps=[];
  let peak=0;
  let events=[],prevFoe=[],caught=false,tries=0;
  const keys=(held,prior)=>({held,pressed:held.filter(k=>!prior.includes(k)),released:prior.filter(k=>!held.includes(k))});
  for(let i=0;i<(opts.stop?190:84);i++) {
    let input=ai.input(lk,foe,events,map);
    if(caught && opts.stop) input=keys([],[]);
    // Repeated down/up edges cover both phases of the first free sample.
    const mash=(opts.phase??0)===i%2?[opts.skill]:[];
    if(mash.length)tries++;
    if(caught&&!foe.state.startsWith('RSI_DAMAGE_'))gaps.push(i);
    if(!caught) peak=Math.max(peak,lk.y);
    sim.step(1/60,{lk:input,foe:keys(mash,prevFoe)},{snapshot:false});
    prevFoe=mash;
    events=sim.drainEvents();
    for(const e of events) {
      if(e.type==='hit'&&e.amount>0&&!e.guarded&&!e.countered&&e.origin?.kind==='character'){
        hits.push([i,e.actorId,e.origin?.state,lk.lineId]);
        if(e.actorId===lk.id)caught=true;
      }
      if(e.type==='skillStarted')casts.push([i,e.actorId,e.skillId]);
    }
    if(opts.stop&&casts.length || hits.length>=3)break;
  }
  return {hits,gaps,casts,peak,tries,lineId};
}

for (const side of [-1,1]) {
  test('LK catches a close frozen dash jump with 82X, then Z and ZZ, direction '+side,()=>{
    for (const [skill,id] of [['A',21217],['Q',21204]]) {
      const peaks=[];
      for (const [gap,height] of [[8,90],[36,171],[44,210]]) {
        for (const phase of [0,1]) {
          const duration=phase?26:32;
          const {hits,gaps,casts,tries,peak,lineId}=run(side,gap,height,{skill,phase,duration});
          assert.ok(tries>=5);
          assert.deepEqual(gaps,[]);
          assert.deepEqual(casts,[]);
          assert.deepEqual(hits.map(h=>h.slice(1)),[
            ['lk','RSI_JUMP_COMBO_X',null],['lk','RSI_COMBO_Z',lineId],['lk','RSI_COMBO_ZZ',lineId]]);
          assert.ok(hits[0][0]<duration);
          if (!phase) peaks.push(peak);
        }
      }
      assert.ok(peaks[1]>peaks[0]);
      // Stopping after the first strike must let the same defender cast.
      const control=run(side,36,171,{skill,stop:true});
      assert.deepEqual(control.casts[0]?.slice(1),['foe',id]);
    }
  });

  test('LK rejects unsafe point-blank pickups, direction '+side,()=>{
    const {lk,foe,lineId}=arena(side,36,171);
    const check=(target,actor=lk)=>createLkFreezeCatch().keys(actor,target,map,[],0,[]);
    assert.deepEqual(check(foe),['UP']);
    assert.equal(check({...foe,worldStop:25/60}),null);
    assert.equal(check({...foe,superArmor:true}),null);
    assert.equal(check({...foe,x:lk.x}),null);
    assert.equal(check({...foe,vy:-75}),null);
    assert.equal(check({...foe,vx:side*950}),null);
    const floor=map.lines.find(l=>l.lineId===lineId);
    const x=(side>0?floor.start[0]:floor.end[0])+side*35;
    assert.equal(check({...foe,x:x+36*side},{...lk,x}),null);
  });
}
