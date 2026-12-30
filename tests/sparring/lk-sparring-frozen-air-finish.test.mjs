import assert from 'node:assert/strict';
import test from 'node:test';
import {lkFrozenAirFinish} from '../../packages/combat-core/lk-sparring-frozen-air-finish.mjs';
import {assets} from './combat-assets.mjs';
import {packet} from './openers-fixture.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
const scene=assets.forScene('elder-wally-castle-center-stage4');
const {native,samplers}=await scene.createRuntime();
const {map,profiles,presets,commonBuffs,versions}=scene;

function setup(seed,dir) {
  const actors=['LK','RF'].map((professionId,team)=>({
    id:team?'rf':'lk',professionId,team,lineId:0,facing:dir,position:[dir*(1765+70*team),0,-187],
    loadout:createSparringLoadout(professionId)
  }));
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles.LK,preset:{...presets.LK,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeNasod:native.nasod,nativeCritical:native.critical,nativeManaBreak:native.manaBreak});
  const [lk,rf]=sim.state.actors;
  lk.mp=220;
  lk.awakening.orbs=rf.awakening.orbs=1;
  const key=dir>0?'RIGHT':'LEFT';
  let last=[],prior=[];
  for (let n=0;n<190;n++) {
    // Freeze the escaping dash before the last half-second of Raven's Awakening.
    if (n===108) rf.awakening.remaining=1.38;
    if (n===109) rf.knockdown.now=rf.knockdown.max;
    const run=n===113?[key,'UP']:n===110||n>=112&&n<120?[key]:[];
    const jump=n===0?['AWAKEN']:run;
    const freeze=n===113?['AWAKEN']:[];
    sim.step(1/60,{lk:packet(freeze,last),rf:packet(jump,prior)},{snapshot:false});
    last=freeze;
    prior=jump;
    sim.drainEvents();
    if (lk.state==='RSI_WAIT' && lk.awakening.remaining>0) {
      lk.stats.criticalRate=lk.buffBaseStats.criticalRate=0;
      return {sim,start:sim.snapshot()};
    }
  }
  throw new Error('No screen stop');
}

for (const [seed,side] of [[1621,-1],[2893,1]]) {
  test('LK finishes a frozen air dash before Core expiry, side '+side,()=>{
    const {sim,start}=setup(seed,side);
    for (const [hp,skill] of [[4600,21217],[4601,21204],[5100,21204],[5101,21034],[6600,21034]]) {
      for (const [gap,rise] of [[110,110],[155,skill===21217?140:160],[130,137]]) {
        sim.restore(start);
        const lk=sim.actor('lk'),rf=sim.actor('rf');
        // Vary only the hit geometry and health of the live frozen target.
        rf.x=lk.x+gap*side;
        rf.y=lk.y+rise;
        rf.hp=hp;
        assert.equal(rf.state,'RSI_DASH_JUMP');
        const ai=createSparringAI('LK',{seed,combatProfile:p=>sim.profileFor(p),
          skillAvailability:i=>sim.skillAvailability(lk.id,i)});
        let events=[],started,hit;
        for (let n=0;n<20 && !hit;n++) {
          const x=ai.input(lk,rf,events,map);
          assert.ok(rf.worldStop>0 && rf.awakening.remaining>0);
          sim.step(1/60,{lk:x,rf:packet([],[])},{snapshot:false});
          events=sim.drainEvents();
          for (const e of events) {
            if (e.type==='skillStarted') started=e.skillId;
            if (e.type==='hit' && e.targetId===rf.id && e.amount>0) hit=e;
          }
        }
        const msg=JSON.stringify({side,gap,rise,hp,skill,started});
        assert.equal(started,skill,msg);
        assert.equal(hit?.origin?.skillId,skill,msg);
        assert.ok(hit.critical===false && !hit.guarded && !hit.countered,msg);
        assert.equal(rf.hp,0,msg);
      }
    }
  });
}

test('LK declines an uncertain finish against protection, excess HP or unsafe reach',()=>{
  const {sim}=setup(6421,1);
  const lk=sim.actor('lk'),rf=sim.actor('rf');
  rf.x=lk.x+130;
  rf.y=lk.y+137;
  rf.hp=6357;
  const tryFinish=(foe,self={})=>lkFrozenAirFinish({...lk,...self},{...rf,...foe},
    map,[],['UP'],(_,skill)=>skill);
  assert.equal(tryFinish({}),'mortal');
  for (const change of [
    {professionId:'GM'},{hp:6601},{skillDamageReducePercent:30},{superArmor:true},
    {buffs:[{templateId:18}]},{worldStop:.1},{knockdown:{now:80,max:100}},
    {stats:{...rf.stats,damageReduction:.5}},{stats:{...rf.stats,physicalDefence:500}},
    {stats:{...rf.stats,magicDefence:400}},{pvpModifiers:{receivedMultiplier:.8}},
    {equipmentAttributes:{...rf.equipmentAttributes,physicalDefence:2700}},
    {x:lk.x+109},{x:lk.x+156},{y:lk.y+109},{y:lk.y+161},{grounded:true}
  ]) assert.equal(tryFinish(change),null);
  assert.equal(tryFinish({},{stats:{...lk.stats,physicalAttack:1500}}),null);
  assert.equal(tryFinish({},{buffBaseStats:{...lk.buffBaseStats,physicalAttack:1500}}),null);
});
