import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

test('LK converts Armor Break near the knockdown limit and carries RF up and back down',async()=>{
  const m=await opening('elder-wally-castle-center-stage4',675301,['LK','RF'],0,1,false);
  const {sim,match,advance,policy,attack,attacker:a,defender:b,map}=m;
  const crash=sim.skillAvailability(b.id,0);
  assert.equal(crash.skillId,24010);
  let events=[],previous=[],contact=false;
  while (match.state.phase!=='fight') events=advance();
  for (let t=0;t<850;t++) {
    const held=contact && t%2===0?[crash.key]:[];
    events=advance({[a.id]:attack.input(a,b,events,map),[b.id]:packet(held,previous)});
    previous=held;
    const hit=events.find(e=>e.type==='hit' && e.actorId===a.id && e.amount>0 && e.origin?.kind==='character');
    if (!hit) continue;
    contact=true;
    if (hit.origin.state==='ESSI_A_ESK_ARMOR_BREAK') break;
  }
  assert.ok(events.some(e=>e.type==='hit' && e.origin?.state==='ESSI_A_ESK_ARMOR_BREAK'));
  assert.ok(b.knockdown.now>=90 && b.knockdown.now<b.knockdown.max);
  const saved=sim.snapshot(),round=match.snapshot(),floor=a.lineId,y=a.y;
  for (const offset of [-30,0,30]) for (const slot of [0,6]) for (const phase of [0,1]) {
    sim.restore(saved);
    match.restore(round);
    const lk=sim.actor(a.id),rf=sim.actor(b.id),ai=policy(lk);
    rf.mp=rf.mpMax;
    lk.x+=offset;
    rf.x+=offset;
    const skill=sim.skillAvailability(rf.id,slot);
    const hits=[];
    let e=events,prior=[],up=false,down=false;
    for (let n=0;n<175 && !down;n++) {
      const held=n%2===phase?[skill.key]:[];
      const last=rf.knockdown.now;
      e=advance({[lk.id]:ai.input(lk,rf,e,map),[rf.id]:packet(held,prior)});
      prior=held;
      assert.equal(rf.skillId,null);
      assert.ok(!e.some(v=>v.type==='skillStarted'));
      assert.ok(!rf.knockdown.activated);
      for (const hit of e) if (hit.type==='hit' && hit.actorId===lk.id &&
          hit.targetId===rf.id && hit.amount>0 && hit.origin?.kind==='character') {
        assert.ok(!hit.guarded && !hit.countered);
        const move=hit.origin.state;
        hits.push(move);
        if (move==='RSI_DASH_COMBO_X') assert.ok(rf.knockdown.now<90 && rf.knockdown.now>0);
        if (move==='RSI_JUMP_COMBO_X') assert.ok(last>0 && rf.knockdown.now===0);
        if (move==='RSI_COMBO_Z' && lk.grounded) {
          if (lk.lineId!==floor && lk.y>y) up=true;
          if (up && lk.lineId===floor && lk.y===y) down=true;
        }
      }
    }
    assert.deepEqual(hits.slice(0,4),['RSI_DASH_COMBO_X','RSI_JUMP_COMBO_X','RSI_COMBO_Z','RSI_COMBO_ZZ']);
    assert.ok(up && down);
    // Confirm the same skill actually fires if LK stops after Armor Break.
    sim.restore(saved);
    match.restore(round);
    const idle=sim.actor(a.id),free=sim.actor(b.id);
    free.mp=free.mpMax;
    free.x+=offset;
    idle.x+=offset;
    prior=[];
    for(let n=0;n<90 && !free.skillId;n++) {
      const held=n%2===phase?[skill.key]:[];
      advance({[idle.id]:packet([],[]),[free.id]:packet(held,prior)});
      prior=held;
    }
    assert.equal(free.skillId,skill.skillId);
  }
});
