import assert from 'node:assert/strict';
import test from 'node:test';
import {walkingJumpOpening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createLkBreakTiming} from '../../packages/combat-core/lk-sparring-break-timing.mjs';

test('LK braces during a frozen running jump slash and breaks on ZZXX before the falling jab',async()=>{
  const {map,sim,match,advance,attack,defend,attacker:rf,defender:lk,policy}=
    await walkingJumpOpening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,true);
  let events=[],start;
  while(match.state.phase!=='fight') events=advance();
  for(let tick=0;tick<4600 && match.state.phase==='fight';tick++) {
    if(lk.worldStop>.25 && lk.state==='RSI_WALK' && rf.state==='RSI_DASH_JUMP_COMBO_Z' &&
        rf.animationTime===0 && lk.hp>lk.hpMax*.65 && Math.abs(rf.x-lk.x)<315) {
      start={state:sim.snapshot(),round:match.snapshot(),events};
      break;
    }
    events=advance({[rf.id]:attack.input(rf,lk,events,map),[lk.id]:defend.input(lk,rf,events,map)});
  }
  assert.ok(start);
  const timing=createLkBreakTiming();
  const brace=(mine={},his={})=>timing.anticipateCrash({...lk,...mine},{...rf,...his});
  assert.ok(brace());
  for(const change of [{hp:lk.hpMax*.30},{mp:90},{superArmor:true},{invincible:true},
    {sourceStopQueues:{}},{worldStop:.05},{lineId:null},{manaBreak:{...lk.manaBreak,charge:30}},
    {buffControls:{manaBreakBlock:true}}]) assert.equal(brace(change),false);
  for(const change of [{facing:-rf.facing},{state:'RSI_DASH_JUMP'},{animationTime:.08},
    {x:lk.x-500*rf.facing},{vy:-250},{grounded:true},{skillId:24203}])
    assert.equal(brace({},change),false);

  // Keep Raven's original pressure against the delayed hold. Replay it
  // at several ranges with a fresh LK controller, without changing RF's inputs.
  let previous=[],cost,paid,trigger;
  const sequence=[];
  for(let i=0;i<190 && paid==null;i++) {
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    const held=lk.worldStop>0?[]:y.held;
    sequence.push(x);
    events=advance({[rf.id]:x,[lk.id]:packet(held,previous)});
    previous=held;
    for(const e of events) if(e.actorId===lk.id) {
      if(e.type==='manaBreakTriggered') {trigger=i;cost=e.cost;assert.equal(rf.state,'RSI_COMBO_Z');}
      if(e.type==='manaBreakConsumed') paid=i;
    }
  }
  assert.ok(cost>180 && paid>trigger);
  const hp=lk.hp,mp=lk.mp;
  for(const offset of [-35,0,35]) {
    sim.restore(start.state);
    match.restore(start.round);
    const self=sim.actor(lk.id),foe=sim.actor(rf.id),ai=policy(self);
    self.x+=offset;
    let ev=start.events,early,fee,consumed;
    for(const [i,x] of sequence.entries()) {
      const y=ai.input(self,foe,ev,map);
      if(!i) assert.deepEqual(y.pressed,['Z']);
      if(early==null) assert.deepEqual(y.held,['Z']);
      ev=advance({[foe.id]:x,[self.id]:y});
      assert.ok(!ev.some(e=>e.actorId===self.id && e.type==='skillStarted'));
      for(const e of ev) if(e.actorId===self.id) {
        if(e.type==='manaBreakTriggered') {
          assert.equal(foe.state,'RSI_COMBO_ZZXX');
          early=i;fee=e.cost;
        }
        if(e.type==='manaBreakConsumed') consumed=i;
      }
      if(consumed!=null) break;
    }
    assert.ok(fee>=100 && fee<110 && early<trigger && consumed<paid);
    assert.ok(self.hp>hp && self.mp-mp>70);
  }
});
