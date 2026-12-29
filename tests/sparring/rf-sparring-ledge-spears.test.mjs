import assert from 'node:assert/strict';
import test from 'node:test';
import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';

const seed=1431247559;

const scene=assets.forScene('besma-besma-lake-pvpmap');
const {map,profiles,presets,commonBuffs,versions}=scene;
const {native,samplers}=await scene.createRuntime();

// Seed the final part of ZZXX in the Besma Lake simulation. RF's X
// coordinate is the command origin, before the first step samples its
// root motion. GM has already slid off the ledge into the lower lane.
function setup(mp,enemyMP) {
  const actors=['GM','RF'].map((professionId,i)=>({id:i?'practice-model-1':'player',professionId,team:i,facing:1,
    lineId:53,position:[i?209:457,590,0],loadout:createSparringLoadout(professionId)}));
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles.GM,preset:{...presets.GM,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
  const [foe,rf]=sim.state.actors;
  sim.enter(rf,'RSI_COMBO_ZZXX','launch at the edge');
  Object.assign(rf,{x:209,y:590,z:0,vx:0,vy:0,lineId:53,lastTouchLineId:53,grounded:true,
    hp:196300,mp,facing:1,stateTime:15/60,animationTime:15/60*rf.animationPlaybackSpeed});
  rf.awakening.remaining=22;
  sim.enter(foe,'RSI_DAMAGE_AIR_SMALL','sliding past the lower edge');
  Object.assign(foe,{x:457,y:586.67,z:0,vx:314,vy:167,lineId:null,lastTouchLineId:54,grounded:false,
    hp:74500,mp:enemyMP,facing:1,animationTime:7/60,stateTime:7/60});
  foe.knockdown.now=74;
  sim.drainEvents();
  const ai=a=>createSparringAI(a.professionId,{seed,skillAvailability:i=>sim.skillAvailability(a.id,i),combatProfile:b=>sim.profileFor(b)});
  return {sim,rf,foe,attack:ai(rf),defend:ai(foe)};
}

function play({phase=-1,mp=240,enemyMP=97,skip=false}={}) {
  const {sim,rf,foe,attack,defend}=setup(mp,enemyMP);
  const spear=rf.loadout.findIndex(s=>s?.skillId===24008);
  const charge=foe.loadout.findIndex(s=>s?.skillId===28206);
  const hits=[],casts=[],breaks=[],gaps=[];
  let events=[],presses=0;
  for (let t=0;t<(skip?13:phase<0?240:300);t++) {
    const input=attack.input(rf,foe,events,map);
    const held=t>1 && t%2===phase?['S']:[];
    const defense=phase<0?defend.input(foe,rf,events,map):
      {held,pressed:held,released:t>2&&!held.length?['S']:[]};
    if (held.length) presses++;
    if (t===5) {
      assert.equal(rf.lineId,53);
      assert.equal(foe.lastTouchLineId,54);
      assert.equal(foe.state,'RSI_DAMAGE_AIR_UP');
      const w=sim.skillAvailability(rf.id,spear),s=sim.skillAvailability(foe.id,charge);
      assert.ok(w.available && w.key==='W' && w.mpCost===105);
      assert.ok(s.key==='S' && !s.cooldownRemaining && foe.mp>=s.mpCost);
      assert.equal(input.held.includes('W'),!skip);
      if (mp<240) assert.ok(rf.mp-w.mpCost<rf.manaBreak.minimumCharge);
    }
    if (!skip && t>1 && (phase>=0 || t<=193) && (!foe.state.startsWith('RSI_DAMAGE_') ||
        foe.knockdown.activated || sim.skillAvailability(foe.id,charge).available)) gaps.push(t);
    sim.step(1/60,{[rf.id]:input,[foe.id]:defense},{snapshot:false});
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='skillStarted') casts.push([t,e.actorId,e.skillId]);
      if (e.type==='manaBreakConsumed') breaks.push([t,e.actorId]);
      if (e.type!=='hit' || e.amount<=0) continue;
      assert.ok(e.actorId===rf.id && e.targetId===foe.id && !e.countered && !e.guarded);
      hits.push([t,e.origin?.state??e.origin?.skillId]);
    }
    if (t===5 && !skip) assert.ok(rf.mp>=rf.manaBreak.minimumCharge);
    if (t===200 && !skip) assert.equal(rf.lineId,0);
    if (foe.hp<=0) break;
  }
  assert.deepEqual(hits[0],[1,'RSI_COMBO_ZZXX']);
  if (skip) return assert.deepEqual(casts,[]);
  assert.deepEqual(casts[0],[5,rf.id,24008]);
  assert.deepEqual(gaps,[]);
  assert.deepEqual(hits.slice(1,3),[[94,'RSI_JUMP_COMBO_Z'],[100,24008]]);
  assert.deepEqual(hits.find(h=>h[0]>100 && h[1]==='RSI_JUMP_COMBO_Z'),[193,'RSI_JUMP_COMBO_Z']);
  if (phase<0) {
    assert.deepEqual(breaks,[[235,foe.id]]);
    assert.ok(foe.mp<foe.manaBreak.minimumCharge);
  } else {
    assert.ok(presses>125);
    assert.ok(casts.every(c=>c[1]===rf.id));
    assert.equal(foe.hp,0);
  }
}

for (const phase of [0,1])
  test('RF follows ZZXX onto the upper deck against repeated Drastic Charge, phase '+phase,()=>play({phase}));
test('RF forces a paid break after climbing to the upper deck',()=>play());
test('RF preserves his own break reserve at the lip',()=>play({mp:190,skip:true}));
test('RF skips the spear summon against a well-funded GM',()=>play({enemyMP:180,skip:true}));
