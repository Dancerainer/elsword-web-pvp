import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {isJumpPlatform} from '../../packages/combat-core/map-mechanics.mjs';
import {createGmShelfReturn} from '../../packages/combat-core/gm-sparring-shelf-return.mjs';

const jab='RSI_COMBO_Z',jump='RSI_JUMP_COMBO_Z',dash='RSI_DASH_JUMP_COMBO_Z';
const sweep='ESI_COMBO_SGM_ZZZX';
const route=[dash,jab,'ESI_COMBO_ZZ','ESI_COMBO_ZZZ',jump,dash,jab];

test('GM rides a spring past Iron Body and carries a low jab up and down the next shelf',async()=>{
  const {sim,map,match,advance,policy,attack,defend,attacker:lk,defender:gm}=
    await opening('sander-garpai-rock-pvp',19410,['LK','GM'],0,1,false);
  let events=[],prior=[],last=[],chase,spring,climbed,openingHit,preSweep,paid;
  const contacts=[],cuts=[];
  while (match.state.phase!=='fight') events=advance();
  for (let t=0;t<2800 && !paid && match.state.phase==='fight';t++) {
    const x=attack.input(lk,gm,events,map),y=defend.input(gm,lk,events,map);
    if (!chase && events.some(e=>e.actorId===lk.id && e.type==='skillStarted' && e.skillId===21218)
        && lk.y>gm.y && gm.grounded)
      chase={hp:gm.hp,mp:gm.mp,floor:gm.lineId,height:gm.y};
    if (chase && !openingHit) {
      assert.equal(gm.hp,chase.hp);
      assert.ok(gm.mp>=chase.mp && !gm.superArmor);
      if (!spring && gm.state==='RSI_JUMP_UP' && gm.y<chase.height && gm.vy>0) {
        spring=map.lines.find(line=>line.lineId===gm.lastTouchLineId);
        assert.ok(isJumpPlatform(spring) && lk.superArmor);
      }
      if (spring && gm.grounded && gm.y>chase.height+400 && gm.lineId!==chase.floor)
        climbed=true;
      if (gm.state===jab && events.some(e=>e.type==='hit' && e.actorId===gm.id &&
          e.targetId===lk.id && e.origin?.state===jab && e.amount>0 && !e.guarded && !e.countered)) {
        assert.ok(spring && climbed && !lk.superArmor && lk.grounded && gm.grounded);
        assert.equal(lk.y-gm.y,240);
        const take=(who=gm,foe=lk,stage=map,hits=events)=>
          createGmShelfReturn().keys(who,foe,stage,t,last,[],hits);
        assert.deepEqual(take(),[]);
        assert.equal(take(gm,lk,map,[]),null);
        assert.equal(take(gm,lk,{lines:[]}),null);
        assert.equal(take({...gm,canNotJumpTime:1}),null);
        for (const patch of [{superArmor:true},{invincible:true},{grounded:false},{y:gm.y}])
          assert.equal(take(gm,{...lk,...patch}),null);
        openingHit={state:sim.snapshot(),round:match.snapshot(),events,last,prior,
          upper:lk.lineId,height:lk.y,mp:gm.mp};
      }
    }
    prior=x.held;
    last=y.held;
    events=advance({[lk.id]:x,[gm.id]:y});
    if (!chase) continue;
    for (const e of events) {
      if (e.actorId===gm.id && (e.type==='skillStarted' || e.type==='awakeningStarted'))
        assert.ok(contacts.length>=route.length,'GM spent resources before finishing the descent');
      if (!openingHit) continue;
      if (e.type==='manaBreakConsumed' && e.actorId===lk.id) paid=true;
      if (e.type!=='hit' || e.amount<=0) continue;
      assert.equal(e.actorId,gm.id);
      assert.ok(!e.guarded && !e.countered);
      const action=e.origin?.state;
      if (action===sweep) preSweep=lk.knockdown.now;
      if (action===jab && preSweep!=null) {
        cuts.push(preSweep-lk.knockdown.now);
        preSweep=undefined;
      }
      if (action) contacts.push(action);
      if (contacts.length===route.length) {
        assert.equal(openingHit.height-gm.y,480);
        assert.ok(gm.grounded && gm.lineId===lk.lineId && gm.mp>openingHit.mp);
      }
    }
  }
  assert.ok(openingHit && paid);
  assert.deepEqual(contacts.slice(0,route.length),route);
  assert.ok(cuts.length>=2 && cuts.slice(0,2).every(n=>n>=30));
  assert.deepEqual(contacts.slice(-3),['ESI_COMBO_ZZZZ',jump,jab]);

  // Restart at the first confirmed jab. GM must choose takeoff, landing and
  // descent on its own. Make Iron Body ready after the original armored run.
  // Stop after the low jab or the upper ZZZ to check both escape windows.
  for (const shift of [-15,0,15]) for (const slot of [0,2]) for (const phase of [0,1])
    for (const limit of [0,4,route.length]) {
      const stop=limit<route.length;
      sim.restore(openingHit.state);
      match.restore(openingHit.round);
      const self=sim.actor(gm.id),foe=sim.actor(lk.id),ai=policy(self);
      foe.x+=shift;
      foe.mp=foe.mpMax;
      foe.cooldowns[21218]=0;
      const skill=sim.skillAvailability(foe.id,slot);
      assert.equal(skill.skillId,slot===0?21217:21218);
      let ev=openingHit.events,previous=openingHit.prior,held=openingHit.last,escape,exposed=false;
      const hits=[];
      for (let frame=0;frame<250 && !escape && hits.length<route.length;frame++) {
        const keys=frame%2===phase?[skill.key]:[];
        const inputs=hits.length>=limit?[]:ai.input(self,foe,ev,map).held;
        if (sim.skillAvailability(foe.id,slot).available) exposed=true;
        ev=advance({[foe.id]:packet(keys,previous),[self.id]:packet(inputs,held)});
        previous=keys;
        held=inputs;
        for (const e of ev) {
          if (e.type==='skillStarted') {
            assert.equal(e.actorId,foe.id);
            escape=e.skillId;
          }
          if (e.type!=='hit' || e.amount<=0) continue;
          assert.ok(e.actorId===self.id && e.targetId===foe.id && !e.guarded && !e.countered);
          hits.push(e.origin?.state);
          if (hits.length===1) assert.ok(!self.grounded && self.y>=openingHit.height);
          if (hits.length===2) assert.ok(self.grounded && self.lineId===openingHit.upper);
          if (hits.length===5) assert.ok(!self.grounded && self.y<openingHit.height);
          if (hits.length===route.length) assert.equal(openingHit.height-self.y,480);
        }
      }
      // A buffered key can fire on the landing frame before the next
      // availability sample. For the stop controls verify the actual cast.
      if (!stop) assert.equal(exposed,false);
      else assert.equal(openingHit.height-foe.y,limit===0?0:480);
      assert.equal(escape,stop?skill.skillId:undefined);
      assert.deepEqual(hits,route.slice(0,limit));
    }
});
