import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createRfStandupPass} from '../../packages/combat-core/rf-sparring-standup-pass.mjs';

test('RF crosses below an armored GM on wake-up and catches the return from above',async()=>{
  const {attacker:gm,defender:rf,sim,policy,attack,defend,match,map,advance}=
    await opening('elder-wally-castle-center-stage4',22915,['GM','RF'],0,1,false);
  let events=[],previous=[],start,lead=0,down=0,cancel=0,high=false,charged=false;
  const hits=[];
  let middle,turned=false,frozen,checkpoint;
  while(match.state.phase!=='fight')events=advance();
  for(let t=0;t<5100 && match.state.phase==='fight' && hits.length<11;t++){
    const x=attack.input(gm,rf,events,map),y=defend.input(rf,gm,events,map);
    if(!start && rf.state==='RSI_WAIT' && rf.forceInvincible>.24 &&
        gm.superArmor && gm.y-rf.y>450 && gm.grounded){
      const attempt=(self={},foe={},scene=map)=>createRfStandupPass().keys(
        {...rf,...self},{...gm,...foe},scene,t,previous);
      assert.deepEqual(attempt(),['LEFT']);
      assert.deepEqual(y.held,['LEFT']);
      for(const patch of [{forceInvincible:0},{canNotJumpTime:.1},{buffControls:{jumpBlock:true}},
          {lineId:null},{grounded:false},{inputLock:.1}])assert.equal(attempt(patch),null);
      for(const patch of [{professionId:'LK'},{superArmor:false},{buffs:[]},{grounded:false},
          {x:rf.x-40},{y:rf.y+240},{z:rf.z+95}])assert.equal(attempt({},patch),null);
      assert.equal(attempt({},{},{lines:[]}),null);
      start={t,hp:rf.hp,mp:rf.mp,y:rf.y};
    }
    if(start){
      const elapsed=t-start.t;
      if(elapsed<65) {
        if(y.pressed.includes('DOWN'))down++;
        if(previous.includes('DOWN')){
          assert.ok(y.pressed.includes('UP') && y.held.includes('LEFT'));
          cancel++;
        }
        assert.notEqual(rf.state,'RSI_DASH_JUMP_POWER_LANDING');
      }
      lead=Math.max(lead,gm.x-rf.x);
      if(rf.y>start.y+680)high=true;
      if(hits.length===6 && gm.state==='RSI_DAMAGE_AIR_DOWN_LANDING' &&
          rf.grounded && y.held.includes('RIGHT') && y.pressed.includes('UP') && rf.y<gm.y)
        middle=rf.lineId;
      if(middle!=null && gm.state.startsWith('RSI_DAMAGE_STANDUP') &&
          y.held.includes('LEFT') && rf.state==='RSI_JUMP_UP' && rf.x-gm.x>700)turned=true;
      if(gm.worldStop>0 && gm.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id && !gm.grounded)
        frozen=t;
      assert.ok(rf.hp>=start.hp && rf.mp>=start.mp);
    }
    previous=y.held;
    events=advance({[gm.id]:x,[rf.id]:y});
    if(!start)continue;
    for(const e of events){
      if(e.type==='skillStarted'){
        assert.equal(e.actorId,gm.id);
        if(e.skillId===28206)charged=true;
      }
      if(e.type==='hit' && e.amount>0){
        assert.ok(e.actorId===rf.id && !e.guarded && !e.countered && !gm.superArmor);
        hits.push(e.origin?.state);
        if(hits.length===7) {
          assert.equal(frozen,t);
          assert.equal(rf.lineId,middle);
          checkpoint={state:sim.snapshot(),round:match.snapshot(),events,prior:y.held,before:x.held};
        }
      }
    }
  }
  assert.ok(start && lead>550 && high && charged);
  assert.ok(down>=4 && down===cancel);
  assert.deepEqual(hits.slice(0,2),['RSI_JUMP_COMBO_Z','RSI_JUMP_COMBO_Z']);
  assert.equal(hits[5],'RSI_COMBO_ZZXX');
  assert.ok(turned && checkpoint);
  assert.deepEqual(hits.slice(-4),['RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX','RSI_JUMP_COMBO_X']);

  for(const phase of [0,1])for(const stop of [false,true]){
    sim.restore(checkpoint.state);
    match.restore(checkpoint.round);
    const a=sim.actor(gm.id),b=sim.actor(rf.id),ai=policy(b);
    a.mp=a.mpMax;
    const roll=sim.skillAvailability(a.id,0);
    assert.equal(roll.skillId,28217);
    let old=checkpoint.before,ev=checkpoint.events,escape,done;
    for(let i=0;i<155 && !escape && !done;i++){
      const x=packet(i%2===phase?[roll.key]:[],old);
      const y=stop?packet([],i?[]:checkpoint.prior):ai.input(b,a,ev,map);
      old=x.held;
      ev=advance({[a.id]:x,[b.id]:y});
      for(const e of ev){
        if(e.type==='skillStarted' && e.actorId===a.id)escape=e.skillId;
        if(e.type==='hit' && e.actorId===b.id && e.amount>0 &&
            e.origin?.state==='RSI_JUMP_COMBO_X')done=true;
      }
    }
    assert.equal(!!escape,stop);
    assert.equal(!!done,!stop);
  }
});
