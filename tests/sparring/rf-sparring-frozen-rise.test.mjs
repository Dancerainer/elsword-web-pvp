import test from 'node:test';
import assert from 'node:assert/strict';
import {keepRfClashHold} from '../../packages/combat-core/rf-sparring-break-timing.mjs';
import {createRfFrozenRise} from '../../packages/combat-core/rf-sparring-frozen-rise.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

test('RF catches a stationary GM on the shelf and follows with two jabs',async()=>{
  const {sim,attack,defend,advance,map,match,attacker:rf,defender:gm}=
    await opening('sander-garpai-rock-pvp',20812,['GM','RF'],1,1);
  let start,events=[],last=[],prior,contact;
  const inputs=[],hits=[],read=createCommandContacts();
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<2400 && hits.length<3;i++) {
    const ice=gm.worldStop>0 && gm.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    if (!start && ice && rf.state==='RSI_WAIT' && gm.state==='ESSI_SWORD_WAIT' && gm.y-rf.y>220) {
      const tryRise=(target,stage=map)=>createRfFrozenRise().keys(rf,target,stage,i,[],true);
      assert.deepEqual(tryRise(gm),['LEFT']);
      for (const change of [{worldStop:.15},{sourceStopQueues:{}},{superArmor:true},
        {buffs:[{templateId:238}]},{cooldowns:{}},{facing:-rf.facing},{z:rf.z+100}])
        assert.equal(tryRise({...gm,...change}),null);
      assert.equal(tryRise(gm,{...map,lines:map.lines.filter(l=>l.lineId!==gm.lineId)}),null);
      start=sim.snapshot();
      prior=last;
    }
    const x=attack.input(rf,gm,events,map),y=defend.input(gm,rf,events,map);
    if (start) inputs.push(x);
    last=y.held;
    events=advance({[rf.id]:x,[gm.id]:y});
    if (!start) continue;
    for (const e of events) {
      assert.notEqual(e.type,'skillStarted');
      const move=read(e);
      if (!move || e.actorId!==rf.id || e.targetId!==gm.id) continue;
      if (!hits.length) {
        assert.ok(ice && inputs.length<=16);
        contact=inputs.length;
      }
      hits.push(move);
    }
  }
  const expected=['RSI_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ'];
  assert.deepEqual(hits,expected);
  assert.equal(rf.lineId,gm.lineId);

  // Replay RF's actual inputs against a roll on either button phase.
  // Removing the follow-up must leave enough time to see that roll.
  for (const stop of [true,false]) for (const phase of [0,1]) {
    sim.restore(start);
    const roll=sim.skillAvailability(gm.id,0),source=createCommandContacts(),landed=[];
    let previous=prior,escaped=false;
    for (let n=0;n<100 && !escaped && landed.length<3;n++) {
      const held=n%2===phase?[roll.key]:[];
      const x=(stop && n>=contact ? null : inputs[n]) ?? packet([],[]);
      sim.step(1/60,{[rf.id]:x,[gm.id]:packet(held,previous)},{snapshot:false});
      previous=held;
      for (const e of sim.drainEvents()) {
        if (e.type==='skillStarted') {
          assert.equal(e.actorId,gm.id);
          assert.equal(e.skillId,roll.skillId);
          escaped=true;
        }
        const move=source(e);
        if (move && e.actorId===rf.id && e.targetId===gm.id) landed.push(move);
      }
    }
    assert.equal(escaped,stop);
    assert.deepEqual(landed,stop?expected.slice(0,1):expected);
  }
});

test('RF retains the rising slash through a GM cross-up and breaks on Power Break',async()=>{
  const m=await opening('sander-garpai-rock-pvp',20812,['GM','RF'],1,1);
  const {sim,map,match,advance,attack,defend,attacker:rf,defender:gm}=m;
  let events=[],start,prior,pressedAt,paid,cost;
  const inputs=[];
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<2700 && !paid;i++) {
    const x=attack.input(rf,gm,events,map),y=defend.input(gm,rf,events,map);
    if (!start && rf.state==='RSI_JUMP_COMBO_Z' && gm.state==='RSI_DASH_JUMP' &&
        rf.vy>0 && gm.y>rf.y && (gm.x-rf.x)*rf.facing<0 && prior?.includes('Z')) {
      assert.ok(keepRfClashHold(rf,gm));
      assert.ok(!keepRfClashHold(rf,{...gm,y:rf.y-100}));
      assert.ok(!keepRfClashHold(rf,{...gm,vy:rf.vy+100}));
      assert.deepEqual(x.held,['Z']);
      assert.deepEqual(x.pressed,[]);
      start=sim.snapshot();
    }
    prior=x.held;
    events=advance({[rf.id]:x,[gm.id]:y});
    if (!start) continue;
    inputs.push(y);
    for (const e of events) {
      if (e.type==='hit' && e.targetId===rf.id && e.amount>0) pressedAt??=inputs.length;
      if (e.type==='manaBreakTriggered' && e.actorId===rf.id) {
        assert.equal(gm.skillId,28203);
        cost=e.cost;
        paid=inputs.length;
      }
    }
  }
  assert.ok(paid && pressedAt && cost>=100 && cost<111);
  const hp=rf.hp;
  // Releasing the slash and starting a fresh hold only on contact
  // leaves RF short of one bar at the same strike.
  sim.restore(start);
  let last=['Z'];
  for (const [i,y] of inputs.entries()) {
    const held=i<pressedAt ? [] : ['Z'];
    sim.step(1/60,{[rf.id]:packet(held,last),[gm.id]:y},{snapshot:false});
    last=held;
    assert.ok(!sim.drainEvents().some(e=>e.type==='manaBreakTriggered' && e.actorId===rf.id));
  }
  const self=sim.actor(rf.id);
  assert.equal(self.hp,hp);
  assert.ok(self.manaBreak.charge>90 && self.manaBreak.charge<self.manaBreak.minimumCharge);
});
