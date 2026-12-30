import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet,tappedJumpSlash} from './rf-sparring-recovery-fixture.mjs';
import {retapRfBreak} from '../../packages/combat-core/rf-sparring-break-timing.mjs';

test('RF restarts an empty hold on an uphill jab without delaying the break',async()=>{
  const m=await opening('elder-wally-castle-roof-stage4',18008,['RF','LK'],0,1,true);
  const {sim,map,advance,match,attacker:rf,defender:lk}=m;
  let events=[];
  while (match.state.phase!=='fight') events=advance();
  // Keep the original uninterrupted hold during the earlier ZZXX. A
  // cheaper break changes LK's next skill choice before this uphill test.
  // Reproduce the old tap on the airborne clash as well. Keeping Z
  // down there would already allow a break on the launcher.
  let last=[],prior=[];
  for (let i=0;i<1538;i++) {
    const attack=m.attack.input(rf,lk,events,map);
    const defend=m.defend.input(lk,rf,events,map);
    const held=i===1143 ? ['Z'] : defend.held;
    const raven=tappedJumpSlash(rf,lk,prior,attack);
    events=advance({[rf.id]:raven,[lk.id]:packet(held,last)});
    last=held;
    prior=raven.held;
  }

  assert.equal(rf.manaBreak.charge,0);
  assert.equal(retapRfBreak(rf,lk,map),true);
  assert.equal(retapRfBreak({...rf,hp:rf.hpMax*.24},lk,map),false);
  assert.equal(retapRfBreak({...rf,manaBreak:{...rf.manaBreak,charge:2}},lk,map),false);
  assert.equal(retapRfBreak(rf,{...lk,y:rf.y},map),false);

  const before=sim.snapshot(),inputs=[];
  let cost,trigger,paid;
  for (let i=0;i<150 && paid==null;i++) {
    const keys=m.attack.input(rf,lk,events,map);
    const sword=m.defend.input(lk,rf,events,map);
    inputs.push(sword);
    if (i===0) assert.ok(keys.released.includes('Z'));
    if (i===1) assert.ok(keys.pressed.includes('Z'));
    events=advance({[rf.id]:keys,[lk.id]:sword});
    for (const e of events) {
      if (e.actorId!==rf.id) continue;
      if (e.type==='manaBreakTriggered') {
        assert.equal(lk.state,'RSI_JUMP_COMBO_X');
        cost=e.cost;
        trigger=i;
      }
      if (e.type==='manaBreakConsumed') paid=i;
    }
  }
  assert.ok(paid>trigger && cost>=100 && cost<112);
  const hp=rf.hp,mp=rf.mp;

  // Replay the same opponent inputs while holding through the jab.
  // The first payable hit, damage and deduction time must all match.
  sim.restore(before);
  const self=sim.actor(rf.id);
  let oldCost,oldTrigger,oldPaid,previous=['Z'];
  for (const [i,sword] of inputs.entries()) {
    const held=oldTrigger==null ? ['Z'] : [];
    sim.step(1/60,{[rf.id]:packet(held,previous),[lk.id]:sword},{snapshot:false});
    previous=held;
    for (const e of sim.drainEvents()) {
      if (e.actorId!==rf.id) continue;
      if (e.type==='manaBreakTriggered') {
        oldTrigger=i;
        oldCost=e.cost;
      }
      if (e.type==='manaBreakConsumed') oldPaid=i;
    }
  }
  assert.equal(trigger,oldTrigger);
  assert.equal(paid,oldPaid);
  assert.equal(hp,self.hp);
  assert.ok(oldCost-cost>60 && mp-self.mp>60);
});
