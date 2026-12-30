import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createLkVitalityEntry} from '../../packages/combat-core/lk-sparring-vitality-entry.mjs';

test('LK intercepts a rising GM with 66X and builds Vitality on the lower shelf',async()=>{
  const {sim,match,map,advance,initial,round,policy,attack,defend,attacker:lk,defender:gm}=
    await opening('elder-wally-castle-center-stage4',21513,['LK','GM'],0,1,true);
  let events=[],prior=[],start,first,entered=false;
  while (match.state.phase!=='fight') events=advance();
  for (let tick=0;tick<2600 && match.state.phase==='fight';tick++) {
    const x=attack.input(lk,gm,events,map),y=defend.input(gm,lk,events,map);
    if (!start && lk.state==='RSI_DASH' && gm.state==='RSI_JUMP_UP' && x.pressed.includes('X')) {
      assert.equal(lk.wayOfSword.state,0);
      assert.equal(lk.hp,lk.hpMax);
      assert.equal(gm.hp,gm.hpMax);
      assert.ok(lk.y>gm.y && gm.vy>0 && lk.vx*gm.vx<0);
      const key=lk.facing>0?'RIGHT':'LEFT';
      const decide=(self={},foe={},stage=map,held=[key])=>createLkVitalityEntry().keys(
        {...lk,...self},{...gm,...foe},stage,1,prior,held,events);
      assert.deepEqual(decide(),[key,'X']);
      for (const change of [{wayOfSword:{state:2}},{grounded:false},{worldStop:.2},
        {superArmor:true},{state:'RSI_WALK'},{buffControls:{jumpBlock:true}}])
        assert.equal(decide(change),null);
      for (const change of [{professionId:'RF'},{invincible:true},{superArmor:true},
        {vx:-gm.vx},{vy:-300},{facing:lk.facing},{y:lk.y},{lastTouchLineId:lk.lineId}])
        assert.equal(decide({},change),null);
      assert.equal(decide({}, {},{lines:map.lines.filter(l=>l.lineId!==gm.lastTouchLineId)}),null);
      assert.equal(decide({}, {},map,['Z']),null);
      start={upper:lk.lineId,lower:gm.lastTouchLineId};
    }
    prior=x.held;
    events=advance({[lk.id]:x,[gm.id]:y});
    for (const e of events) if (e.type==='hit' && e.amount>0) first??=e.actorId;
    if (lk.wayOfSword.state===2) {entered=true;break;}
  }
  assert.equal(first,lk.id);
  assert.ok(start && entered);
  assert.ok(lk.hp>gm.hp && lk.hp>lk.hpMax*.7);

  // Replay the approach against a full-MP defender, starting the mash
  // on the first hit. If LK abandons the launch, the same skill escapes.
  const route=['RSI_DASH_COMBO_X','RSI_JUMP_COMBO_X','RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ'];
  for (const phase of [0,1]) for (const variant of ['live','drive','stop']) {
    sim.restore(initial);
    match.restore(round);
    const self=sim.actor(lk.id),foe=sim.actor(gm.id),ai=policy(self),defense=policy(foe);
    const dodge=sim.skillAvailability(foe.id,0);
    assert.equal(dodge.skillId,28217);
    let e=[],prev=[],before=[],escape,exposed=false,drive,delayed=false;
    while (match.state.phase!=='fight') e=advance();
    const hits=[];
    for (let i=0;i<480 && !escape && hits.length<route.length;i++) {
      const live=hits.length>0;
      const x=live && variant==='stop'?packet([],prev):ai.input(self,foe,e,map);
      // Continuing into the launcher changes the drop timing. LK must
      // withhold the early jab when GM is still too high on landing.
      if (!live && variant==='drive' && self.state==='RSI_DASH' && x.pressed.includes('X'))
        drive=foe.facing>0?'RIGHT':'LEFT';
      const y=live?packet(i%2===phase?[dodge.key]:[],before):
        drive?packet([drive],before):defense.input(foe,self,e,map);
      if (live && self.state==='RSI_JUMP_COMBO_X' && self.grounded && !x.held.includes('Z'))
        delayed=true;
      if (live && sim.skillAvailability(foe.id,0).available) exposed=true;
      prev=x.held;
      before=y.held;
      e=advance({[self.id]:x,[foe.id]:y});
      for (const event of e) {
        if (event.type==='skillStarted' && event.actorId===foe.id) escape=event.skillId;
        if (event.type==='skillStarted' && event.actorId===self.id) assert.fail('unexpected skill');
        if (event.type!=='hit' || event.actorId!==self.id || event.targetId!==foe.id ||
            event.origin?.kind!=='character') continue;
        assert.ok(event.amount>0 && !event.countered && !event.guarded);
        hits.push(event.origin.state);
        if (hits.length===1) {
          assert.equal(self.lineId,start.upper);
          assert.ok(self.wayOfSword.point>0);
          foe.mp=foe.mpMax;
        }
        if (hits.length===2) {
          assert.equal(self.lastTouchLineId,start.lower);
          assert.ok(!self.grounded && self.wayOfSword.point>1000);
        }
        if (hits.length===3) assert.ok(self.grounded && self.lineId===start.lower);
      }
    }
    if (variant==='stop') assert.equal(escape,dodge.skillId);
    else {
      assert.equal(delayed,variant==='drive');
      assert.deepEqual(hits,route);
      assert.ok(!escape && !exposed);
    }
  }
});
