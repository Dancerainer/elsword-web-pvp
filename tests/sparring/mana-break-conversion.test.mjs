import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {arena,fixture,packet} from './openers-fixture.mjs';

function controller(sim,actor) {
  return createSparringAI(actor.professionId,{seed:2016,combatProfile:p=>sim.profileFor(p),
    skillAvailability:i=>sim.skillAvailability(actor.id,i)});
}

// Start a dash with real direction edges and tap Z through the third slash.
// LK then chooses every follow-up. Raven takes control after the first hit.
function crossing(sim,map,side,mode) {
  const raven=sim.actor('ai'),lord=sim.actor('foe');
  raven.facing=-side;
  if (mode==='danger') raven.hp=raven.hpMax*.24;
  lord.mp=15;
  const attack=controller(sim,lord),defend=controller(sim,raven);
  const toward=side>0?'LEFT':'RIGHT';
  let before=[],previous=[],events=[],first,trigger;
  for(let t=-3;t<205;t++) {
    const tap=t===0 || (t>=10 && t<=18 && t%2===0) || (t>=27 && t<=37 && t%2===1);
    const held=t<0 ? (t===-2?[]:[toward]) : t<44 ? (tap?['Z']:[]) : attack.input(lord,raven,events,map).held;
    const keys=defend.input(raven,lord,events,map);
    // A late hold mimics waiting until the third hit has actually funded
    // the ordinary threshold. Neither side's MP or charge is overwritten.
    const wait=t<10 || mode==='late' && raven.mp<raven.mpMax*.60;
    const reply=wait?[]:keys.held;
    if (!first && reply.includes('Z')) first={t,attack:lord.state};
    if (first && !trigger && mode==='danger') assert.ok(reply.includes('Z'),'keep holding in danger');
    const mp=raven.mp;
    sim.step(1/60,{ai:packet(reply,previous),foe:packet(held,before)},{snapshot:false});
    before=held;previous=reply;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.actorId!==raven.id) continue;
      if (e.type==='manaBreakTriggered') trigger={t,cost:e.cost,attack:lord.state};
      if (e.type==='manaBreakConsumed') {
        assert.ok(Math.abs(mp-raven.mp-trigger.cost)<.1,'the reserved MP was actually spent');
        return {first,...trigger,mp:raven.mp};
      }
    }
  }
  assert.fail('No Mana Break payment');
}

for(const side of [-1,1]) test('RF anticipates a crossing dash slash and protects a critical hold, side '+side,()=>{
  const {sim,map}=arena('RF',160,550,side,183,'LK');
  const start=sim.snapshot();
  const live=crossing(sim,map,side,'live');
  sim.restore(start);
  const late=crossing(sim,map,side,'late');
  sim.restore(start);
  const panic=crossing(sim,map,side,'danger');
  assert.equal(live.first.attack,'ESSI_KNIGHT_DASH_COMBO_Z3');
  assert.equal(live.attack,'RSI_COMBO_ZZZ');
  assert.ok(live.cost>=100 && live.cost<=110);
  assert.ok(live.t<late.t && live.cost+20<late.cost && live.mp>late.mp);
  assert.equal(panic.first.attack,'RSI_DASH_COMBO_Z');
  assert.ok(panic.t<live.t);
});

function risingLoop(sim,map,delay) {
  const lord=sim.actor('ai'),raven=sim.actor('foe');
  sim.prepareWayOfSword(lord.id,2);
  const defend=controller(sim,lord),attack=controller(sim,raven);
  let events=[],previous=[],first=false,startMp,cost;
  for(let t=0;t<265;t++) {
    const input=attack.input(raven,lord,events,map);
    const choice=defend.input(lord,raven,events,map);
    const hold=first && (!delay || lord.mp>=lord.manaBreak.minimumCharge);
    const reply=packet(hold?choice.held:[],previous);
    previous=reply.held;
    if (reply.held.includes('Z')) startMp??=lord.mp;
    const mp=lord.mp;
    sim.step(1/60,{ai:reply,foe:input},{snapshot:false});
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='hit' && e.actorId===raven.id && e.amount>0) first=true;
      if (e.actorId!==lord.id) continue;
      if (e.type==='manaBreakTriggered') cost={t,mp:e.cost,attack:raven.state};
      if (e.type==='manaBreakConsumed') {
        assert.ok(Math.abs(mp-lord.mp-cost.mp)<.1);
        return {startMp,...cost};
      }
    }
  }
  assert.fail('No Vitality break');
}

for(const side of [-1,1]) test('LK braces for the uphill Raven loop while preserving the flat timing, side '+side,async()=>{
  const spawn=await fixture('elder-wally-castle-roof-stage4',side>0?5:1);
  const {sim,map}=spawn('LK',90,1000,side,46,'RF');
  const start=sim.snapshot();
  const live=risingLoop(sim,map,false);
  sim.restore(start);
  const late=risingLoop(sim,map,true);
  assert.ok(live.startMp<100 && late.startMp>=100);
  assert.equal(live.attack,'RSI_COMBO_ZZXX');
  assert.equal(late.attack,'RSI_JUMP_COMBO_X');
  assert.ok(live.mp>=100 && live.mp<=110 && late.mp>live.mp+30 && live.t<late.t);

  const flat=arena('LK',90,380,side,46,'RF');
  const result=risingLoop(flat.sim,flat.map,false);
  assert.ok(result.startMp>=100 && result.mp>=100 && result.mp<=105);
});
