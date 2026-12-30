import assert from 'node:assert/strict';
import test from 'node:test';
import {createLkDrillHops} from '../../packages/combat-core/lk-sparring-drill-hops.mjs';
import {opening} from './rf-sparring-recovery-fixture.mjs';

test('LK cancels successive short hops behind an armored drill and takes the first clean hit',async()=>{
  const {map,match,advance,attack,defend,attacker:rf,defender:lk}=
    await opening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,false);
  let events=[],previous=[];
  while (match.state.phase!=='fight') events=advance();
  while (match.state.phase==='fight') {
    if (lk.state==='ESSI_SWORD_WAIT' && lk.grounded && lk.lineId===rf.lineId &&
        rf.state==='RSI_A_RF_MEGADRILL_BREAK' && rf.facing<0 && rf.superArmor &&
        lk.x-rf.x>165 && lk.x-rf.x<230) break;
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    events=advance({[rf.id]:x,[lk.id]:y});
    previous=y.held;
  }
  assert.equal(match.state.phase,'fight');
  assert.deepEqual(previous,[]);
  const deck=lk.lineId,hp=lk.hp;
  const start=(mine={},his={},prior=previous,held=[],stage=map)=>
    createLkDrillHops().keys({...lk,...mine},{...rf,...his},stage,1,prior,held);
  assert.deepEqual(start(),['LEFT']);
  for (const mine of [{facing:rf.facing},{grounded:false},{superArmor:true},{worldStop:.2},
      {vx:150},{canNotJumpTime:.2},{buffControls:{jumpBlock:true}},{manaBreak:{active:true}}])
    assert.equal(start(mine),null);
  for (const his of [{superArmor:false},{skillId:null},{lineId:null},{facing:lk.facing},
      {state:'RSI_WAIT'},{animationTime:.5},{animationTime:2.5},{x:lk.x-60},{z:lk.z+100}])
    assert.equal(start({},his),null);
  assert.equal(start({}, {},['LEFT']),null);
  assert.equal(start({}, {},[],['Z']),null);
  assert.equal(start({}, {},[],[],{lines:[]}),null);

  // Use both live controllers throughout. A tap only cancels a forced
  // descent if the engine accepts UP immediately after releasing DOWN.
  let cancels=0,down=false,unarmored=false,caught;
  for (let i=0;i<180 && !caught && match.state.phase==='fight';i++) {
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    const armored=rf.superArmor;
    if (!armored) unarmored=true;
    if (armored) assert.equal(lk.skillId,null);
    const drop=!unarmored && y.pressed.includes('DOWN') && lk.state==='RSI_DASH_JUMP';
    if (drop) {
      assert.ok(!lk.grounded && lk.vy>0 && !lk.downForce);
      assert.equal(lk.lastTouchLineId,deck);
      if (cancels<2) assert.ok(y.held.includes('LEFT'));
    }
    if (down) {
      assert.equal(lk.state,'RSI_DASH_JUMP');
      assert.ok(!lk.grounded && lk.downForce && lk.vy<0);
      assert.ok(y.released.includes('DOWN') && y.pressed.includes('UP'));
      if (cancels<2) assert.ok(y.held.includes('LEFT'));
    }
    events=advance({[rf.id]:x,[lk.id]:y});
    if (drop) assert.ok(lk.downForce && lk.vy<0);
    if (down) {
      assert.ok(lk.jumpOnLanding);
      cancels++;
    }
    down=drop;
    assert.notEqual(lk.state,'RSI_DASH_JUMP_POWER_LANDING');
    assert.equal(lk.hp,hp,'Raven caught LK first');
    for (const e of events) {
      if (armored && e.actorId===lk.id)
        assert.ok(e.type!=='skillStarted' && e.type!=='awakeningStarted');
      if (e.type!=='hit' || e.actorId!==lk.id || e.targetId!==rf.id || !(e.amount>0)) continue;
      assert.ok(unarmored && !rf.superArmor && !e.guarded && !e.countered);
      assert.match(rf.state,/^RSI_DAMAGE_/);
      caught=true;
    }
  }
  assert.ok(cancels>=2 && !down);
  assert.ok(caught,'LK must secure the first unguarded hit after the drill');
});
