import assert from 'node:assert/strict';
import test from 'node:test';
import {gmBlueReturn} from '../../packages/combat-core/gm-sparring-blue-return.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

test('GM carries a confirmed dash jump ZZ uphill into Gale pressure without giving RF a skill window',async()=>{
  const {attacker:gm,defender:rf,advance,attack,defend,policy,match,sim,map}=
    await opening('elder-wally-castle-roof-stage4',18709,['GM','RF'],0,1);
  let events=[],prior=[],confirm,replayed=false;
  for (let t=0;t<3600;t++) {
    if (match.state.phase==='result') break;
    if (match.state.phase!=='fight') {events=advance();continue;}
    const x=attack.input(gm,rf,events,map);
    if (events.some(e=>e.type==='hit' && e.actorId===gm.id && e.targetId===rf.id &&
        e.origin?.state==='ESI_DASH_JUMP_COMBO_ZZ' && e.amount>0 && !e.guarded && !e.countered) &&
        rf.grounded && rf.state==='RSI_DAMAGE_SMALL_BACK' && gm.superArmor) {
      confirm=x;
      break;
    }
    let y=defend.input(rf,gm,events,map);
    // Replay the former landing jab once. It triggers Strong Iron
    // Body and leads to the uphill challenge later in the round.
    if (!replayed && rf.state==='RSI_DASH_JUMP_LANDING' && rf.grounded &&
        gm.state==='RSI_DAMAGE_SMALL_FRONT' && gm.buffs?.some(b=>b.templateId===238) &&
        rf.awakening?.remaining>0 && rf.lineId===gm.lineId && Math.abs(rf.x-gm.x)>245) {
      y=packet(['Z'],prior);
      replayed=true;
    }
    events=advance({[gm.id]:x,[rf.id]:y});
    prior=y.held;
  }
  assert.ok(replayed);
  assert.deepEqual(confirm?.pressed,['X']);
  assert.deepEqual(gmBlueReturn(gm,rf,map,[],['Z']),['X']);
  for (const change of [{superArmor:true},{grounded:false},{state:'RSI_WAIT'},{knockdown:{now:60}}])
    assert.equal(gmBlueReturn(gm,{...rf,...change},map,[],['Z']),null);
  const entry=gm.wayOfSword.point;
  rf.mp=220;
  const start=sim.snapshot();
  for (const phase of [0,1]) for (const stop of [false,true]) {
    sim.restore(start);
    const self=sim.actor(gm.id),foe=sim.actor(rf.id),ai=policy(self);
    const escape=sim.skillAvailability(foe.id,0);
    assert.equal(escape.skillId,24010);
    let prev=prior,ev=events,escaped=false,reset=false,continued=false;
    const hits=[];
    for (let n=0;n<330;n++) {
      const x=stop?packet([],[]):n===0?confirm:ai.input(self,foe,ev,map);
      const held=n%2===phase?[escape.key]:[];
      const kd=foe.knockdown.now;
      sim.step(1/60,{[self.id]:x,[foe.id]:packet(held,prev)},{snapshot:false});
      prev=held;
      ev=sim.drainEvents();
      for (const e of ev) {
        if (e.type==='skillStarted') {
          assert.equal(e.actorId,foe.id);
          escaped=true;
        }
        if (e.type!=='hit' || e.actorId!==self.id || e.targetId!==foe.id ||
            e.amount<=0 || e.guarded || e.countered || !e.origin?.state) continue;
        hits.push(e.origin.state);
        if (e.origin.state==='RSI_JUMP_COMBO_X' && kd>0 && foe.knockdown.now===0) reset=true;
        if (reset && e.origin.state==='RSI_COMBO_Z') continued=true;
      }
      if (escaped || continued || foe.knockdown.activated) break;
    }
    assert.equal(escaped,stop);
    if (stop) continue;
    assert.equal(hits[0],'ESI_DASH_JUMP_COMBO_SSK_ZZX');
    assert.ok(continued && self.wayOfSword.point>entry,JSON.stringify(hits));
  }
});
