import assert from 'node:assert/strict';
import test from 'node:test';
import {walkingJumpOpening,packet,saveLkBlueSkills} from './rf-sparring-recovery-fixture.mjs';

test('LK stops at ZZ and clears high knockdown against a wall before Raven can escape',async()=>{
  const {map,sim,match,advance,attack,attacker,defender,policy}=
    await walkingJumpOpening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,true);
  const defend=saveLkBlueSkills({sim,policy},defender);
  let events=[];
  while(match.state.phase!=='fight') events=advance();
  for(let i=0;i<3036;i++){
    events=advance({[attacker.id]:attack.input(attacker,defender,events,map),
      [defender.id]:defend.input(defender,attacker,events,map)});
  }
  assert.equal(defender.state,'RSI_COMBO_ZZ');
  assert.ok(attacker.knockdown.now+attacker.knockdown.pending>=92);
  assert.equal(defender.wayOfSword.state,-1);
  const before=sim.snapshot();
  for(const offset of [0,-20,20]) for(let slot=0;slot<8;slot++) for(const phase of [0,1]){
    sim.restore(before);
    const rf=sim.actor(attacker.id),lk=sim.actor(defender.id),ai=policy(lk);
    rf.x+=offset;
    lk.x+=offset;
    rf.mp=rf.mpMax;
    const key=sim.skillAvailability(rf.id,slot).key;
    assert.ok(key);
    let e=events,previous=[],lifted;
    const hits=[];
    for(let i=0;i<115&&hits.length<3;i++) {
      const keys=ai.input(lk,rf,e,map);
      const held=i%2===phase?[key]:[];
      assert.match(rf.state,/^RSI_DAMAGE_/);
      assert.doesNotMatch(rf.state,/DOWN_LANDING|STANDUP/);
      sim.step(1/60,{[lk.id]:keys,[rf.id]:packet(held,previous)},{snapshot:false});
      previous=held;
      e=sim.drainEvents();
      assert.equal(rf.skillId,null);
      assert.equal(lk.skillId,null);
      if(rf.state==='RSI_DAMAGE_AIR_UP'&&rf.knockdown.now<90)lifted=rf.knockdown.now;
      for(const hit of e) if(hit.type==='hit'&&hit.actorId===lk.id&&hit.targetId===rf.id&&
          hit.amount>0&&!hit.guarded&&!hit.countered) {
        hits.push(hit.origin?.state);
        if(hit.origin?.state==='RSI_JUMP_COMBO_X') assert.equal(rf.knockdown.now,0);
      }
    }
    assert.ok(lifted>0&&lifted<90);
    assert.deepEqual(hits,['RSI_DASH_COMBO_X','RSI_JUMP_COMBO_X','RSI_COMBO_Z']);
  }

  // Confirm the defensive input is actionable if LK abandons the juggle.
  for(const phase of [0,1]) {
    sim.restore(before);
    const rf=sim.actor(attacker.id),lk=sim.actor(defender.id);
    const skill=sim.skillAvailability(rf.id,6);
    assert.equal(skill.skillId,24217);
    let prev=[];
    for(let i=0;i<105&&!rf.skillId;i++){
      const held=i%2===phase?[skill.key]:[];
      sim.step(1/60,{[lk.id]:packet([],[]),[rf.id]:packet(held,prev)},{snapshot:false});
      prev=held;
      sim.drainEvents();
    }
    assert.equal(rf.skillId,skill.skillId);
  }
});
