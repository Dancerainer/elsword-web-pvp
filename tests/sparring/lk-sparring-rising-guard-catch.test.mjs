import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet,tappedJumpSlash} from './rf-sparring-recovery-fixture.mjs';
import {createLkRisingGuardCatch} from '../../packages/combat-core/lk-sparring-rising-guard-catch.mjs';

test('LK keeps the orb, catches the rising Raven above his guard and follows him down the lip',async()=>{
  const {sim,map,match,advance,attack,defend,attacker:rf,defender:lk,policy}=
    await opening('elder-wally-castle-roof-stage4',18008,['RF','LK'],0,1,true);
  let events=[],entry,prior=[],first;
  for (let frame=0;frame<2600 && !first;frame++) {
    if (match.state.phase!=='fight') {events=advance();continue;}
    const x=tappedJumpSlash(rf,lk,prior,attack.input(rf,lk,events,map)),y=defend.input(lk,rf,events,map);
    if (!entry && lk.state==='RSI_DASH' && lk.superArmor && lk.awakening.orbs>0 &&
        rf.state==='RSI_JUMP_COMBO_Z' && rf.vy>0 && rf.y<lk.y && rf.core.level>0 &&
        Math.abs(rf.x-lk.x)<100 && rf.facing===-lk.facing) {
      const tryCatch=change=>createLkRisingGuardCatch().keys(lk,{...rf,...change},map,frame,[],['AWAKEN']);
      assert.deepEqual(tryCatch({}),[]);
      for (const change of [{facing:lk.facing},{vy:-600},{core:{level:0}},{worldStop:.5},{superArmor:true}])
        assert.equal(tryCatch(change),null);
      entry={orb:lk.awakening.orbs,mp:lk.mp,y:lk.y};
    }
    prior=x.held;
    events=advance({[rf.id]:x,[lk.id]:y});
    if (!entry) continue;
    assert.ok(!y.held.includes('AWAKEN'));
    assert.ok(!events.some(e=>e.type==='skillStarted' && e.actorId===lk.id));
    first=events.find(e=>e.type==='hit' && e.targetId===rf.id && e.actorId===lk.id && e.amount>0);
  }
  assert.equal(first?.origin?.state,'RSI_COMBO_Z');
  assert.ok(!first.guarded && !first.countered && rf.y>entry.y+45);
  assert.equal(lk.awakening.orbs,entry.orb);
  assert.ok(lk.mp>=entry.mp);
  rf.mp=220;
  const start=sim.snapshot();
  for (const phase of [0,1]) for (const stop of [false,true]) {
    sim.restore(start);
    const self=sim.actor(lk.id),foe=sim.actor(rf.id),ai=policy(self);
    const escape=sim.skillAvailability(foe.id,0);
    assert.equal(escape.skillId,24010);
    let ev=events,prev=prior,escaped=false;
    const hits=[];
    for (let n=0;n<100 && !escaped && hits.length<3;n++) {
      const held=n%2===phase?[escape.key]:[];
      const input=stop?packet([],[]):ai.input(self,foe,ev,map);
      sim.step(1/60,{[self.id]:input,[foe.id]:packet(held,prev)},{snapshot:false});
      prev=held;
      ev=sim.drainEvents();
      for (const e of ev) {
        if (e.type==='skillStarted') {assert.equal(e.actorId,foe.id);escaped=true;}
        if (e.type!=='hit' || e.actorId!==self.id || e.targetId!==foe.id || e.amount<=0) continue;
        assert.ok(!e.guarded && !e.countered);
        hits.push(e.origin?.state);
      }
    }
    assert.equal(escaped,stop);
    if (!stop) {
      assert.deepEqual(hits,['RSI_COMBO_ZZ','RSI_JUMP_COMBO_X','RSI_COMBO_Z']);
      assert.ok(self.y<entry.y-100);
    }
  }
});
