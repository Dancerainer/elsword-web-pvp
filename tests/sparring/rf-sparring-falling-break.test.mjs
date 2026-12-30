import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {keepRfClashHold} from '../../packages/combat-core/rf-sparring-break-timing.mjs';

test('RF holds a falling slash through a rising GM and breaks on the fourth jab',async()=>{
  const m=await opening('elder-wally-castle-roof-stage4',18709,['GM','RF'],1,1);
  const {sim,map,match,advance,attacker:rf,defender:gm}=m;
  let events=[],prior=[];
  while (match.state.phase!=='fight') events=advance();
  for (let t=0;t<2909;t++) {
    const x=m.attack.input(rf,gm,events,map),y=m.defend.input(gm,rf,events,map);
    events=advance({[rf.id]:x,[gm.id]:y});
    prior=x.held;
  }
  assert.deepEqual(prior,['Z']);
  assert.ok(keepRfClashHold(rf,gm));
  assert.ok(!keepRfClashHold({...rf,hp:rf.hpMax*.50},gm));
  assert.ok(!keepRfClashHold({...rf,mp:rf.manaBreak.minimumCharge*1.5},gm));
  assert.ok(!keepRfClashHold(rf,{...gm,vy:0}));
  assert.ok(!keepRfClashHold(rf,{...gm,x:rf.x+180}));
  const before=sim.snapshot(),inputs=[];
  let first,at,cost,paid;
  for (let i=0;i<150 && !paid;i++) {
    const x=m.attack.input(rf,gm,events,map),y=m.defend.input(gm,rf,events,map);
    if (!cost) {
      assert.deepEqual(x.held,['Z']);
      assert.deepEqual(x.pressed,[]);
    }
    inputs.push(y);
    events=advance({[rf.id]:x,[gm.id]:y});
    for (const e of events) {
      if (e.type==='hit' && e.targetId===rf.id && e.amount>0) first??=i;
      if (e.actorId!==rf.id) continue;
      if (e.type==='manaBreakTriggered') {
        assert.equal(gm.state,'ESI_COMBO_ZZZZ');
        cost=e.cost;
        at=i;
      }
      if (e.type==='manaBreakConsumed') paid=i;
    }
  }
  assert.ok(first>0 && at>first && paid>at && cost>=100 && cost<116);

  // Delay GM's first grounded Z. Replay the same hits after either
  // holding the original slash or pressing again after the air hit.
  const cut=inputs.findIndex((y,i)=>i>first && y.pressed.includes('Z'));
  assert.ok(cut>first);
  function replay(delay,hold) {
    sim.restore(before);
    const self=sim.actor(rf.id),foe=sim.actor(gm.id);
    const seq=inputs.slice();
    seq.splice(cut,0,...Array(delay).fill(packet([],[])));
    let previous=prior;
    for (const [i,y] of seq.entries()) {
      const x=packet(hold || i>first ? ['Z'] : [],previous);
      previous=x.held;
      sim.step(1/60,{[self.id]:x,[foe.id]:y},{snapshot:false});
      const hit=sim.drainEvents().find(e=>e.type==='manaBreakTriggered' && e.actorId===self.id);
      if (hit) return {when:i,cost:hit.cost,hp:self.hp};
      if (i===at+delay) break;
    }
    return {hp:self.hp};
  }
  for (const delay of [0,1,2,4]) {
    const early=replay(delay,true),late=replay(delay,false);
    assert.equal(early.when,at+delay);
    assert.ok(early.cost>=100 && early.cost<125);
    assert.equal(early.hp,late.hp);
    if (delay<=2) assert.equal(late.when,undefined);
    else assert.equal(late.when,early.when);
  }
});