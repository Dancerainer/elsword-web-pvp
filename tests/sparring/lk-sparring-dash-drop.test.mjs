import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {requestActorStop,advanceActorStops} from '../../packages/combat-core/source-stop-queues-v53.mjs';
import {assets} from './combat-assets.mjs';

const scene=assets.forScene('sander-garpai-rock-pvp');
const {map,profiles,presets,commonBuffs,versions}=scene;
const {native,samplers}=await scene.createRuntime();

// A descending GM is still above LK but the next landing is a level below.
function run(button,phase,control=false,gap=266,height=106) {
  const seed=2016;
  const actors=['LK','GM'].map((professionId,i)=>({id:i?'gm':'lk',team:i,professionId,
    lineId:i?2:5,position:i?[901,3080,0]:[1167,3320,0],facing:-1,mp:i?180:103,
    loadout:createSparringLoadout(professionId)}));
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles.LK,preset:{...presets.LK,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
  const [lk,gm]=sim.state.actors;
  sim.enter(lk,'ESSI_SWORD_WAIT','end of Awakening');
  lk.awakening.remaining=30;
  sim.enter(gm,'RSI_JUMP_DOWN','descending under the next shelf');
  Object.assign(gm,{grounded:false,lineId:null,lastTouchLineId:2,x:lk.x-gap,y:lk.y+height,
    z:0,vx:-585,vy:-165,animationTime:.04});
  requestActorStop(gm,'world',32/60,lk.id);
  advanceActorStops(gm,0);
  const ai=createSparringAI('LK',{seed,skillAvailability:s=>sim.skillAvailability(lk.id,s),combatProfile:a=>sim.profileFor(a)});
  const hits=[],casts=[];
  let events=[],prior=[];
  for (let tick=0;tick<150;tick++) {
    if (!control && hits.length) assert.match(gm.state,/^RSI_DAMAGE_/);
    const input=control&&hits.length?{}:ai.input(lk,gm,events,map);
    if (!tick) assert.deepEqual(input.pressed,['LEFT']);
    const held=tick%2===phase?[button]:[];
    sim.step(1/60,{lk:input,gm:{held,pressed:held,released:prior}},{snapshot:false});
    prior=held;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='skillStarted') casts.push([e.actorId,e.skillId]);
      if (e.type!=='hit') continue;
      assert.equal(e.actorId,'lk');
      assert.ok(e.amount>0 && !e.guarded && !e.countered);
      if (!e.origin?.state) continue;
      if (!hits.length) assert.ok(tick<32);
      else assert.equal(lk.lineId,2);
      hits.push(e.origin.state);
    }
    if (casts.length || hits.length>=3) break;
  }
  if (button==='W') {
    // Strong Iron Body can break out even during continuous hitstun.
    assert.equal(hits[0],'RSI_DASH_JUMP_COMBO_Z');
    assert.deepEqual(casts,[['gm',28218]]);
    return;
  }
  assert.deepEqual(casts,control?[['gm',{A:28217,S:28206,Q:28036}[button]]]:[]);
  assert.deepEqual(hits,control?['RSI_DASH_JUMP_COMBO_Z']:
    ['RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ']);
}

test('LK catches GM above an open lip and lands two jabs on the lower floor',()=>{
  for (const key of ['A','S','Q']) {
    run(key,0,true);
    for (const phase of [0,1]) run(key,phase);
  }
  run('A',1,false,240,90);
  run('A',1,false,290,120);
});

test('GM can still pay for Strong Iron Body during the transfer',()=>{
  for (const phase of [0,1]) run('W',phase);
});
