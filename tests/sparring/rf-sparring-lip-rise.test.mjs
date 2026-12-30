import assert from 'node:assert/strict';
import test from 'node:test';
import {walkingJumpOpening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';
import {createRfLipRise} from '../../packages/combat-core/rf-sparring-lip-rise.mjs';

test('RF turns after takeoff and catches the frozen jumper on the spanning deck',async()=>{
  const {attacker:rf,defender:lk,sim,match,map,attack,defend,advance}=
    await walkingJumpOpening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,true);
  let events=[],before,origin,prior,enemyPrior,previous=[],other=[],first,landing;
  const attacks=[],command=createCommandContacts();
  while (match.state.phase!=='fight') events=advance();
  for (let tick=0;tick<4200 && attacks.length<3;tick++) {
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    if (!before && rf.state==='RSI_WAIT' && lk.worldStop>0 &&
        createRfLipRise().keys(rf,lk,map,tick,previous,true)) {
      assert.deepEqual(x.held,['UP']);
      before=sim.snapshot();
      origin=rf.lineId;
      prior=previous;
      enemyPrior=other;
      const tryRise=(target,stage)=>createRfLipRise().keys(rf,target,stage,tick,previous,true);
      assert.equal(tryRise({...lk,sourceStopQueues:{}},map),null);
      assert.equal(tryRise({...lk,superArmor:true},map),null);
      assert.equal(tryRise({...lk,worldStop:.16},map),null);
      assert.equal(tryRise(lk,{lines:map.lines.filter(l=>l.lineId===origin)}),null);
    }
    previous=x.held;
    other=y.held;
    const frozen=lk.worldStop;
    events=advance({[rf.id]:x,[lk.id]:y});
    if (!before) continue;
    for (const e of events) {
      assert.notEqual(e.type,'skillStarted');
      const hit=command(e);
      if (!hit) continue;
      assert.equal(e.actorId,rf.id);
      if (!attacks.length) {
        first=frozen;
        landing=rf.lineId;
        assert.ok(rf.grounded);
      }
      attacks.push(hit);
    }
  }
  assert.ok(before && first>.15 && landing!=null && landing!==origin);
  assert.deepEqual(attacks,['RSI_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ']);

  // Challenge the turn with both input phases, then vary the frozen
  // position to exercise the height check independently of the clock.
  const trials=Array.from({length:8},(_,slot)=>[slot,0,0]);
  trials.push([0,-25,-5],[0,25,0],[0,0,15]);
  for (const [slot,dx,dy] of trials) for (const phase of [0,1]) {
    sim.restore(before);
    const self=sim.actor(rf.id),foe=sim.actor(lk.id);
    const route=createRfLipRise(),source=createCommandContacts();
    const escape=sim.skillAvailability(foe.id,slot).key,contacts=[];
    assert.ok(escape);
    foe.x+=dx;
    foe.y+=dy;
    let prev=prior,prevFoe=enemyPrior,follow=false;
    for (let frame=0;frame<54 && contacts.length<3;frame++) {
      const keys=follow?(prev.includes('Z')?[]:['Z']):
        route.keys(self,foe,map,frame,prev,foe.worldStop>.15);
      assert.ok(keys);
      if (keys.includes('Z') && self.grounded) {
        assert.equal(self.lineId,landing);
        follow=true;
      }
      const pressure=frame%2===phase?[escape]:[];
      const frozen=foe.worldStop;
      sim.step(1/60,{[self.id]:packet(keys,prev),[foe.id]:packet(pressure,prevFoe)},{snapshot:false});
      prev=keys;
      prevFoe=pressure;
      for (const e of sim.drainEvents()) {
        assert.notEqual(e.type,'skillStarted');
        const hit=source(e);
        if (!hit) continue;
        assert.equal(e.actorId,self.id);
        if (!contacts.length) assert.ok(frozen>.15);
        contacts.push(hit);
      }
    }
    assert.deepEqual(contacts,attacks,JSON.stringify({slot,phase,dx,dy}));
  }
});
