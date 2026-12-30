import assert from 'node:assert/strict';
import test from 'node:test';
import {walkingJumpOpening,packet} from './rf-sparring-recovery-fixture.mjs';
import {lkRedRoll} from '../../packages/combat-core/lk-sparring-red-roll.mjs';

test('LK converts a descending jab into Destruction and catches Raven from behind',async()=>{
  const {sim,map,match,advance,attack,defend,attacker:rf,defender:lk,policy}=
    await walkingJumpOpening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,true);
  let events=[],before,blue=false,earlyBreak=false,converted=false,paid,repelled=false;
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<7600 && match.state.phase==='fight';i++) {
    if (lk.wayOfSword.state===2) blue=true;
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    if (lk.state==='RSI_COMBO_Z' && lk.wayOfSword.state===-1 && !rf.grounded &&
        y.pressed.includes('A') && !before) {
      assert.ok(blue && earlyBreak);
      assert.ok(lk.mp<lk.manaBreak.minimumCharge && lk.mp>=15);
      assert.ok(rf.manaBreak.charge>0 && rf.manaBreak.charge<rf.manaBreak.minimumCharge);
      before={state:sim.snapshot(),round:match.snapshot(),events};
      const choose=(self={},foe={},e=events,keys=['Z'])=>lkRedRoll({...lk,...self},{...rf,...foe},map,
        keys,e,(actor,name,reserve,cost)=>actor.mp>=reserve+cost?name:null);
      assert.equal(choose(),'roll');
      assert.equal(choose({}, {},[]),null);
      assert.equal(choose({}, {},events.map(e=>({...e,guarded:true}))),null);
      assert.equal(choose({}, {},events,['Q']),null);
      for (const change of [{mp:100},{wayOfSword:{state:2,point:350}},{wayOfSword:{state:-1,point:-2000}},
        {hp:lk.hpMax},{grounded:false},{facing:-lk.facing},{skillId:21218}])
        assert.equal(choose(change),null);
      for (const change of [{hp:rf.hpMax},{grounded:true},{superArmor:true},{vy:400},{y:lk.y+240},
        {lastTouchLineId:null},{manaBreak:{active:true}},{knockdown:{now:90,max:100}}])
        assert.equal(choose({},change),null);
      assert.equal(choose({x:lk.x-200},{x:rf.x-200}),null);
    }
    events=advance({[rf.id]:x,[lk.id]:y});
    for (const e of events) {
      if (e.type==='manaBreakTriggered' && e.actorId===lk.id && rf.state==='RSI_COMBO_ZZXX' &&
          Math.abs(e.cost-104)<.01) earlyBreak=true;
      if (!before) continue;
      if (e.type==='hit' && e.actorId===lk.id && e.origin?.state==='ESSI_SI_A_ES_ROLLING')
        converted=lk.wayOfSword.state===-2;
      if (e.type==='manaBreakTriggered' && e.actorId===rf.id && paid==null) {
        assert.equal(lk.state,'RSI_DASH_COMBO_Z');
        paid=e.cost;
      }
      if (e.type==='destructionRageStarted' && e.actorId===lk.id) repelled=true;
    }
    if (repelled) break;
  }
  assert.ok(before && converted && paid>130 && repelled);

  function trial(offset,slot,phase,stop) {
    sim.restore(before.state);
    match.restore(before.round);
    const self=sim.actor(lk.id),foe=sim.actor(rf.id),ai=policy(self);
    self.x+=offset;
    foe.x+=offset;
    if (offset) {
      foe.x=self.x+self.facing*(offset<0?45:100);
      foe.y=self.y+(offset<0?35:150);
    }
    foe.mp=foe.mpMax;
    const hp=self.hp,skill=sim.skillAvailability(foe.id,slot),hits=[];
    let e=before.events,previous=['Z'],escape;
    for (let n=0;n<135 && foe.hp>0 && !escape;n++) {
      const attack=stop && hits.length?packet([],[]):ai.input(self,foe,e,map);
      const mash=n%2===phase?[skill.key]:[];
      e=advance({[self.id]:attack,[foe.id]:packet(mash,previous)});
      previous=mash;
      for (const event of e) {
        if (event.type==='skillStarted' && event.actorId===foe.id) escape=event.skillId;
        if (event.type!=='hit' || event.actorId!==self.id || event.targetId!==foe.id ||
            event.origin?.kind!=='character') continue;
        assert.ok(event.amount>0 && !event.guarded && !event.countered);
        if (!hits.length) assert.equal(self.wayOfSword.state,-2);
        hits.push(event.origin.state);
      }
    }
    assert.equal(self.hp,hp);
    if (stop) {
      assert.equal(escape,skill.skillId);
      assert.deepEqual(hits,['ESSI_SI_A_ES_ROLLING']);
    } else {
      assert.equal(escape,undefined);
      assert.deepEqual(hits,['ESSI_SI_A_ES_ROLLING','RSI_DASH_COMBO_Z','RSI_DASH_COMBO_ZZ',
        'ESSI_KNIGHT_DASH_COMBO_Z3']);
      assert.ok(foe.hp<=0);
    }
  }
  for (const phase of [0,1]) {
    for (const slot of [0,6]) for (const offset of [-25,0,25]) trial(offset,slot,phase,false);
    trial(0,6,phase,true);
  }
});
