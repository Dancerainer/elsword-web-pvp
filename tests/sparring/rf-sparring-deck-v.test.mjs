import assert from 'node:assert/strict';
import test from 'node:test';
import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';

const scene=assets.forScene('sander-garpai-rock-pvp');
const {profiles,presets,map,commonBuffs,versions}=scene;
const {native,samplers}=await scene.createRuntime();
const seed=3741689472;

// Reduced, mirrored Garpai Rock setup. A stationary armored LK is
// two shelves below RF. RF starts without a dash or held directions.
for (const dir of [1,-1]) test('RF reverses four fast falls on the high deck, side '+dir,()=>{
  const shelf=4,lower=2;
  const sim=createSimulation({
    actors:[
      {id:'rf',team:0,professionId:'RF',lineId:shelf,position:[-323*dir,3800,0],facing:dir,loadout:createSparringLoadout('RF')},
      {id:'lk',team:1,professionId:'LK',lineId:lower,position:[-750*dir,3080,0],facing:dir,loadout:createSparringLoadout('LK')},
    ],
    seed,profiles,presets,profile:profiles.RF,preset:{...presets.RF,onlineMatch:true},map,commonBuffs,versions,
    ...samplers,nativeGeometry:native.geometry,nativeCommands:native.commands,nativeSkills:native.skills,
    nativeSkillValues:native.skillValues,nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical,
  });
  const [rf,lk]=sim.state.actors;
  sim.enter(rf,'RSI_WAIT','on high ground');
  sim.enter(lk,'RSI_WAIT','on the low floor');
  rf.mp=262;
  rf.hp=rf.hpMax*.67;
  rf.awakening.orbs=1;
  lk.mp=102;
  sim.grantBuff(lk,lk,18,5);
  const ai=createSparringAI('RF',{seed,skillAvailability:i=>sim.skillAvailability(rf.id,i),
    combatProfile:actor=>sim.profileFor(actor)});
  const idle={held:[],pressed:[],released:[]};
  // Resolve the newly granted buff before asking the AI to observe it.
  sim.step(1/60,{rf:idle,lk:idle},{snapshot:false});
  assert.ok(lk.superArmor && rf.awakening.orbs===1);
  sim.drainEvents();
  const jumps=[],dives=[],touches=[],reversals=[];
  let events=[],peak=rf.y;
  for (let frame=0;frame<120;frame++) {
    const input=ai.input(rf,lk,events,map);
    const wasAir=!rf.grounded;
    const reverse=wasAir && input.pressed.includes('UP');
    if (reverse) {
      // The UP immediately after DOWN cancels the landing. It is
      // distinct from the next dash jump on the floor.
      assert.equal(rf.state,'RSI_DASH_JUMP');
      assert.ok(rf.downForce && rf.vy<0 && input.released.includes('DOWN'));
      assert.ok(input.pressed.includes(rf.facing>0?'LEFT':'RIGHT'));
      reversals.push(frame);
    } else if (input.pressed.includes('UP')) {
      assert.equal(rf.state,'RSI_DASH');
      assert.equal(rf.lineId,shelf);
      jumps.push([frame,rf.facing]);
    }
    if (input.pressed.includes('DOWN')) {
      assert.equal(rf.state,'RSI_DASH_JUMP');
      assert.ok(rf.vy>0);
      dives.push(frame);
    }
    sim.step(1/60,{rf:input,lk:idle},{snapshot:false});
    if (reverse) assert.ok(rf.jumpOnLanding);
    events=sim.drainEvents();
    assert.ok(!events.some(e=>['skillStarted','awakeningStarted','mapBungeeStarted','mapTeleported'].includes(e.type)));
    assert.ok(lk.superArmor);
    peak=Math.max(peak,rf.y);
    if (wasAir && rf.grounded) {
      assert.equal(rf.lineId,shelf);
      assert.equal(rf.state,'RSI_JUMP_LANDING');
      touches.push(rf.x);
      if (touches.length===5) break;
    }
  }
  assert.deepEqual(jumps.map(j=>j[1]),[dir,-dir,dir,-dir,dir]);
  assert.equal(touches.length,5);
  assert.deepEqual(dives,jumps.slice(0,4).map(j=>j[0]+2));
  assert.deepEqual(reversals,dives.map(frame=>frame+1));
  for (let i=1;i<5;i++)assert.equal(jumps[i][0]-jumps[i-1][0],8);
  assert.ok((touches[0]-touches[1])*dir>95 && (touches[2]-touches[3])*dir>95);
  assert.ok(peak>4100 && (touches[4]-touches[3])*dir>250,'leave the short arcs with a full jump');
});
