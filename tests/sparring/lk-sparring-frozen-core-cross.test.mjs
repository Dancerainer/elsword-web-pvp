import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createLkFrozenCoreCross} from '../../packages/combat-core/lk-sparring-frozen-core-cross.mjs';
import {arena,packet} from './openers-fixture.mjs';

// Let RF summon the Core, then freeze his incoming dash. The live
// controller takes over on the first actionable frame after Awakening.
function prepare(side,gap) {
  const {sim,map,me:lk,target:rf}=arena('LK',gap,600,side,210,'RF');
  rf.awakening.orbs=1;
  lk.awakening.orbs=3;
  rf.mp=rf.mpMax;
  const toward=side>0?'LEFT':'RIGHT';
  let prior=[],last=[];
  for (let t=0;t<210;t++) {
    const dash=t===110 || t>=112 && t<=120;
    const approach=t===0?['AWAKEN']:dash?[toward]:[];
    const cast=t===113?['AWAKEN']:[];
    sim.step(1/60,{ai:packet(cast,last),foe:packet(approach,prior)},{snapshot:false});
    last=cast;
    prior=approach;
    sim.drainEvents();
    if (lk.state==='RSI_WAIT' && lk.awakening.remaining>0) {
      assert.ok(rf.core.level>0 && rf.state==='RSI_DASH' && rf.worldStop>.5);
      const response=patch=>createLkFrozenCoreCross().keys(lk,{...rf,...patch},map,t,[]);
      assert.deepEqual(response({}),[side>0?'RIGHT':'LEFT']);
      for (const patch of [{facing:side},{core:{level:0,phase:'idle'}},{grounded:false},
        {worldStop:.25},{superArmor:true},{lineId:null},{sourceStopQueues:null}])
        assert.equal(response(patch),null);
      return {sim,map,snapshot:sim.snapshot()};
    }
  }
  assert.fail('No frozen dash');
}

function challenge({sim,map,snapshot},phase,frontal) {
  sim.restore(snapshot);
  const lk=sim.actor('ai'),rf=sim.actor('foe');
  const ai=createSparringAI('LK',{seed:2016,combatProfile:p=>sim.profileFor(p),
    skillAvailability:i=>sim.skillAvailability(lk.id,i)});
  const escape=sim.skillAvailability(rf.id,1);
  assert.equal(escape.skillId,24204);
  const roll=sim.skillAvailability(lk.id,0);
  assert.equal(roll.skillId,21217);
  let events=[],last=[],prior=[],crossed=false,guard=false;
  const hits=[];
  for (let n=0;n<120;n++) {
    const move=frontal?packet(n===0?[roll.key]:[],last):ai.input(lk,rf,events,map);
    const keys=n%2===phase?[escape.key]:[];
    const frozen=rf.worldStop>0;
    if (frozen && !lk.grounded && (lk.x-rf.x)*rf.facing<0) crossed=true;
    sim.step(1/60,{ai:move,foe:packet(keys,prior)},{snapshot:false});
    last=move.held;
    prior=keys;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='coreGuardStarted' && e.actorId===rf.id) guard=true;
      if (e.type==='skillStarted') {
        if (!frontal) assert.fail('Unexpected cast '+e.skillId);
        if (e.actorId===rf.id) {
          assert.ok(guard);
          assert.equal(e.skillId,escape.skillId);
          return;
        }
      }
      if (frontal || e.type!=='hit' || e.actorId!==lk.id || e.targetId!==rf.id ||
          !(e.amount>0) || e.origin?.kind!=='character') continue;
      assert.ok(!guard && !e.guarded && !e.countered);
      if (!hits.length) assert.ok(frozen && crossed && lk.grounded && lk.facing===rf.facing);
      hits.push(e.origin.state);
    }
    if (hits.length>=4) {
      assert.deepEqual(hits,['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ','RSI_DASH_COMBO_X']);
      return;
    }
  }
  assert.fail('Missing rear pickup or frontal counter');
}

for (const side of [-1,1]) test('LK crosses a frozen Core instead of rolling into it, side '+side,()=>{
  for (const gap of [210,250,265]) {
    const start=prepare(side,gap);
    for (const phase of [0,1]) {
      challenge(start,phase,false);
      if (gap===250) challenge(start,phase,true);
    }
  }
});
