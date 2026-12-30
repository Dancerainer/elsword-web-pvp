import test from 'node:test';
import assert from 'node:assert/strict';
import {walkingJumpOpening,packet} from './rf-sparring-recovery-fixture.mjs';

const lift='RSI_DASH_COMBO_X',spike='RSI_JUMP_COMBO_X';

test('LK launches before knockdown and follows Raven down the ledge',async()=>{
  const m=await walkingJumpOpening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,true);
  const {sim,map,advance,match,attacker:rf,defender:lk}=m;
  let events=[];
  while (match.state.phase!=='fight') events=advance();
  // Keep LK on the original uninterrupted break during the first ZZXX.
  // With a cheaper break he picks a different approach to this ledge.
  let last=[];
  for (let i=0;i<3306;i++) {
    const attack=m.attack.input(rf,lk,events,map);
    const defend=m.defend.input(lk,rf,events,map);
    // Preserve the launch setup when Roll is also available after ZZZ.
    const held=i===1406 ? ['Z'] : i===3214 ? ['X'] : i===3215 ? [] : defend.held;
    events=advance({[rf.id]:attack,[lk.id]:packet(held,last)});
    last=held;
  }
  assert.equal(lk.state,'RSI_COMBO_ZZZ');
  assert.ok(rf.knockdown.now+rf.knockdown.pending>90);
  const initial=sim.snapshot(),height=lk.y;

  for (const phase of [0,1]) for (const shift of [null,0,-20,20]) {
    sim.restore(initial);
    const self=sim.actor(lk.id),foe=sim.actor(rf.id),controller=m.policy(self);
    const control=shift==null;
    self.x+=shift??0;
    foe.x+=shift??0;
    const escape=sim.skillAvailability(foe.id,6);
    assert.equal(escape.skillId,24217);
    let e=events,prior=[],before=['Z'],tries=0,escaped,reset=false;
    const hits=[];
    for (let i=0;i<165;i++) {
      // In the control LK stops at ZZ. Shadow Step should then start.
      const keys=control && hits.at(-1)==='RSI_COMBO_ZZ' ? packet([],prior) :
        controller.input(self,foe,e,map);
      const defense=i%2===phase ? [escape.key] : [];
      if (defense.length) tries++;
      if (!control) {
        assert.match(foe.state,/^RSI_DAMAGE_/);
        assert.doesNotMatch(foe.state,/DOWN_LANDING|STANDUP/);
      }
      sim.step(1/60,{[self.id]:keys,[foe.id]:packet(defense,before)},{snapshot:false});
      prior=keys.held;
      before=defense;
      e=sim.drainEvents();
      for (const event of e) {
        if (event.type==='skillStarted') {
          assert.equal(event.actorId,foe.id);
          escaped=event.skillId;
        }
        if (event.type==='hit' && event.actorId===self.id && event.targetId===foe.id &&
            event.amount>0 && !event.guarded && !event.countered) {
          if (self.state!==hits.at(-1)) hits.push(self.state);
          if (self.state===spike && foe.knockdown.now===0) reset=true;
        }
      }
      if (escaped || hits.at(-1)==='RSI_COMBO_ZZZ') break;
    }
    assert.ok(tries>50 && reset && self.y<height && self.lineId===foe.lineId);
    if (control) assert.equal(escaped,escape.skillId);
    else {
      assert.equal(escaped,undefined);
      assert.deepEqual(hits,[lift,spike,'RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ']);
    }
  }
});
