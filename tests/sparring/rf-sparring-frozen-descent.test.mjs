import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet,replayFallingTap} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';
import {createRampCatch} from '../../packages/combat-core/rf-sparring-ramp-catch.mjs';

test('RF dashes off the flat into a frozen jump and catches GM on the slope',async()=>{
  const {sim,match,advance,map,policy,attack,defend,attacker:rf,defender:gm}=
    await opening('elder-wally-castle-roof-stage4',18709,['GM','RF'],1,1);
  const contacts=createCommandContacts(),hits=[],tap=replayFallingTap();
  let events=[],ready,first,previous,impact,hp;
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<7100 && gm.hp>0;i++) {
    const frozen=gm.worldStop>0 && gm.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    if (!ready && frozen && rf.state==='RSI_WAIT' && gm.state==='RSI_DASH_JUMP' &&
        gm.vy<0 && (gm.x-rf.x)*rf.facing>420) {
      const route=(target,stage=map)=>createRampCatch().keys(rf,target,stage,i,[],true);
      assert.deepEqual(route(gm),['RIGHT']);
      for (const change of [{worldStop:.3},{buffs:[{templateId:238}]},{superArmor:true},
        {knockdown:{activated:true}},{sourceElesisBreakCharge:2000},{invincible:true}])
        assert.equal(route({...gm,...change}),null);
      assert.equal(route(gm,{...map,lines:map.lines.filter(l=>l.lineId!==gm.lastTouchLineId)}),null);
      ready=i;
      hp=rf.hp;
    }
    const x=tap(rf,gm,attack.input(rf,gm,events,map)),y=defend.input(gm,rf,events,map);
    events=advance({[rf.id]:x,[gm.id]:y});
    for (const e of events) {
      const command=contacts(e);
      if (!ready) continue;
      assert.notEqual(e.type,'skillStarted');
      if (!command || e.actorId!==rf.id || e.targetId!==gm.id) continue;
      if (!first) {
        assert.ok(frozen && i-ready<30);
        first=sim.snapshot();
        previous=y.held;
        impact=events;
      }
      hits.push(command);
    }
  }
  assert.deepEqual(hits,['RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX']);
  assert.ok(gm.hp<=0 && rf.hp===hp);

  // Both input phases try to escape after the first slash. Iron Body
  // can be cast in hitstun, so respect it instead of buffering a jab.
  for (const phase of [0,1]) for (const mode of ['chase','stop','armor']) {
    sim.restore(first);
    const self=sim.actor(rf.id),foe=sim.actor(gm.id),ai=policy(self);
    const skill=sim.skillAvailability(foe.id,mode==='armor'?5:0);
    let last=previous,ev=impact,escaped=false,continued=false;
    for (let i=0;i<82 && foe.hp>0;i++) {
      const held=i%2===phase && !escaped?[skill.key]:[];
      const x=mode==='stop'?packet([],[]):ai.input(self,foe,ev,map);
      sim.step(1/60,{[self.id]:x,[foe.id]:packet(held,last)},{snapshot:false});
      last=held;
      ev=sim.drainEvents();
      for (const e of ev) {
        if (e.type==='hit' && e.actorId===self.id && e.targetId===foe.id) continued=true;
        if (e.type==='skillStarted' && e.actorId===foe.id) {
          assert.equal(e.skillId,skill.skillId);
          escaped=true;
        }
      }
      if (mode==='stop' && escaped) break;
    }
    assert.equal(escaped,mode!=='chase',mode);
    assert.equal(continued,mode==='chase',mode);
  }
});
