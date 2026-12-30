import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture,packet} from './openers-fixture.mjs';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createLkBlueReturn} from '../../packages/combat-core/lk-sparring-blue-return.mjs';

// Set up a live Core, then protect the awakening with Iron Body while
// Raven starts a jab. The controller receives all inputs after the cast.
function play(sim,map,start,phase,abandon) {
  sim.restore(start);
  const lk=sim.actor('ai'),rf=sim.actor('foe');
  const ai=createSparringAI('LK',{seed:2016,skillAvailability:i=>sim.skillAvailability(lk.id,i),
    combatProfile:q=>sim.profileFor(q)});
  const escape=sim.skillAvailability(rf.id,rf.loadout.findIndex(slot=>slot.skillId===24217));
  assert.ok(escape.available);
  let events=[],last=[],stop=false,attempts=0,landed=false;
  const hits=[];
  for (let t=0;t<185;t++) {
    if (rf.worldStop>0) stop=true;
    const x=t===0 ? packet(['D']) : t===1 ? packet(['AWAKEN'],['D']) :
      abandon ? packet([]) : ai.input(lk,rf,events,map);
    const press=stop && t%2===phase;
    if (press) attempts++;
    const y=packet(t===0 ? ['Z'] : press ? [escape.key] : [],last);
    if (stop && lk.state==='RSI_WAIT' && !hits.length && rf.worldStop>.5) {
      const plan=createLkBlueReturn();
      assert.equal(plan.keys(lk,{...rf,worldStop:.25},map,t,[],events),null);
      assert.equal(plan.keys(lk,rf,{...map,lines:map.lines.filter(l=>l.lineId===rf.lineId)},t,[],events),null);
    }
    if (stop && lk.grounded && lk.y-rf.y>200) landed=true;
    const owned=rf.worldStop>0 && rf.sourceStopQueues?.world?.at(-1)?.sourceId===lk.id;
    sim.step(1/60,{ai:x,foe:y},{snapshot:false});
    last=y.held;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='skillStarted' && e.actorId===rf.id) return {escape:e.skillId};
      if (e.type==='skillStarted' && stop) assert.fail('LK spent more MP on the pickup');
      if (e.type!=='hit' || e.targetId!==rf.id || !(e.amount>0)) continue;
      assert.ok(!e.guarded && !e.countered);
      if (!hits.length) assert.ok(owned && rf.state==='RSI_DAMAGE_SMALL_BACK');
      if (e.origin?.state) hits.push(e.origin.state);
    }
    if (hits.length>=4) return {hits,landed,attempts,point:lk.wayOfSword.point};
  }
  assert.fail('No escape or conversion');
}

for (const side of [1,-1]) {
  test('LK crosses the frozen Core and lands XXX from behind, side '+side,async()=>{
    const arena=await fixture('elder-wally-castle-roof-stage4',side>0?6:7);
    for (const x of [1290,1320]) {
      const {sim,map,me:lk,target:rf}=arena('LK',x-1375,x,side,65,'RF');
      rf.facing=side;
      rf.mp=224;
      rf.awakening.orbs=1;
      for (let t=0;t<130;t++) sim.step(1/60,{ai:packet([]),foe:packet(t===0?['AWAKEN']:[])},{snapshot:false});
      lk.wayOfSword.point=1088;
      lk.wayOfSword.state=1;
      lk.awakening.orbs=1;
      sim.drainEvents();
      const start=sim.snapshot();
      for (const phase of [0,1]) {
        if (x===1290) assert.equal(play(sim,map,start,phase,true).escape,24217);
        const result=play(sim,map,start,phase,false);
        assert.deepEqual(result.hits,['RSI_JUMP_COMBO_Z','RSI_COMBO_X','RSI_COMBO_XX','RSI_COMBO_XXX']);
        assert.ok(result.landed && result.attempts>55 && result.point>1750);
      }
    }
  });
}
