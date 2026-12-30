import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createLkBreakTiming} from '../../packages/combat-core/lk-sparring-break-timing.mjs';

test('LK protects Vitality against a frozen dash jump Z without paying for the next air X',async()=>{
  const {map,sim,match,advance,attack,defend,attacker:rf,defender:lk,policy}=
    await opening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,false);
  let events=[],start;
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<4300 && match.state.phase==='fight';i++) {
    if (lk.state==='RSI_JUMP_DOWN' && lk.worldStop>.2 && lk.wayOfSword.state===2 &&
        rf.state==='RSI_DASH_JUMP_COMBO_Z' && rf.animationTime>.04 &&
        Math.abs(rf.x-lk.x)<240 && Math.abs(rf.y-lk.y)<50) {
      start={state:sim.snapshot(),round:match.snapshot(),events};
      break;
    }
    events=advance({[rf.id]:attack.input(rf,lk,events,map),[lk.id]:defend.input(lk,rf,events,map)});
  }
  assert.ok(start);
  const timing=createLkBreakTiming();
  const brace=(self={},foe={})=>timing.anticipateCrash({...lk,...self},{...rf,...foe});
  assert.ok(brace());
  for (const change of [{wayOfSword:{state:1}},{mp:99},{worldStop:.1},{sourceStopQueues:{}},
    {invincible:true},{superArmor:true},{manaBreak:{...lk.manaBreak,charge:20}},
    {buffControls:{manaBreakBlock:true}},{lastTouchLineId:null}]) assert.equal(brace(change),false);
  for (const change of [{state:'RSI_DASH_JUMP'},{animationTime:0},{animationTime:.13},
    {vx:-rf.vx},{facing:-rf.facing},{vy:-300},{x:lk.x+450},{z:lk.z+100},{y:lk.y+150},
    {grounded:true},{skillId:24203},{lastTouchLineId:null}]) assert.equal(brace({},change),false);

  // Delay Z until the first hit. Keep the actual attack packets, so
  // every comparison faces the same string, including its final spike.
  let previous=[],charge,trigger,fee,paid;
  const pressure=[];
  for (let i=0;i<205 && paid==null;i++) {
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    if (!i) assert.deepEqual(y.pressed,['Z']);
    const held=lk.worldStop>0?[]:y.held;
    pressure.push(x);
    const gauge=lk.manaBreak.charge;
    events=advance({[rf.id]:x,[lk.id]:packet(held,previous)});
    previous=held;
    for (const e of events) {
      if (e.type==='hit' && e.actorId===rf.id && e.origin?.state==='RSI_COMBO_ZZXX') charge=gauge;
      if (e.actorId!==lk.id) continue;
      if (e.type==='manaBreakTriggered') {
        assert.equal(rf.state,'RSI_JUMP_COMBO_X');
        fee=e.cost;
        trigger=i;
      }
      if (e.type==='manaBreakConsumed') paid=i;
    }
  }
  assert.ok(charge>98 && charge<100 && fee>200 && paid>trigger);
  const hp=lk.hp,mp=lk.mp,blue=lk.wayOfSword.point;
  const landing=pressure.findIndex(x=>x.pressed.includes('Z'));
  assert.ok(landing>0);
  let normalCost;
  for (const [dx,delay] of [[-20,0],[0,0],[20,0],[0,1],[0,2],[0,3],[0,4],[0,6]]) {
    sim.restore(start.state);
    match.restore(start.round);
    const self=sim.actor(lk.id),foe=sim.actor(rf.id),ai=policy(self);
    self.x+=dx;
    let ev=start.events,early,cost,consumed;
    // Only delay the first landing jab. Keep all later input edges.
    const attacks=pressure.slice();
    attacks.splice(landing,0,...Array.from({length:delay},()=>packet([],[])));
    for (const [i,x] of attacks.entries()) {
      const y=ai.input(self,foe,ev,map);
      if (!i) assert.deepEqual(y.pressed,['Z']);
      if (early==null) assert.deepEqual(y.held,['Z']);
      ev=advance({[foe.id]:x,[self.id]:y});
      for (const e of ev) if (e.actorId===self.id) {
        assert.notEqual(e.type,'skillStarted');
        if (e.type==='manaBreakTriggered') {
          assert.equal(foe.state,'RSI_COMBO_ZZXX');
          cost=e.cost;
          early=i;
        }
        if (e.type==='manaBreakConsumed') consumed=i;
      }
      if (consumed!=null) break;
    }
    if (dx===0 && !delay) normalCost=cost;
    assert.ok(cost>=100 && cost<(delay?120:112) && early<trigger && consumed<paid);
    if (delay) assert.ok(cost>normalCost);
    assert.ok(self.mp>mp+(delay?60:80) && self.hp>hp && self.wayOfSword.point>blue);
    assert.equal(self.wayOfSword.state,2);
  }
});
