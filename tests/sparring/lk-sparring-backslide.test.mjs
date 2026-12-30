import test from 'node:test';
import assert from 'node:assert/strict';
import {walkingJumpOpening,packet,saveLkBlueSkills} from './rf-sparring-recovery-fixture.mjs';
import {retapRavenReturn} from '../../packages/combat-core/lk-sparring-backslide.mjs';

async function play(scene,seed,until) {
  const m=await walkingJumpOpening(scene,seed,['RF','LK'],0,1,true);
  const {attacker:rf,defender:lk,match,advance,map}=m;
  if (scene==='elder-wally-castle-center-stage4') m.defend=saveLkBlueSkills(m,lk);
  let events=[];
  while (match.state.phase!=='fight') events=advance();
  for(let i=0;i<until;i++) {
    events=advance({[rf.id]:m.attack.input(rf,lk,events,map),[lk.id]:m.defend.input(lk,rf,events,map)});
  }
  return {...m,rf,lk,events};
}

test('LK can rearm on a heavy swing and pay on the same landing jab',async()=>{
  for (const [scene,seed,until] of [
      ['sander-garpai-rock-pvp',20111,1406],
      ['elder-wally-castle-roof-stage4',18008,1143]]) {
    const m=await play(scene,seed,until);
    const {rf,lk,sim,map,advance}=m;
    let {events}=m;
    assert.ok(retapRavenReturn(lk,rf));
    assert.equal(retapRavenReturn({...lk,hp:lk.hpMax*.25},rf),false);
    assert.equal(retapRavenReturn({...lk,manaBreak:{...lk.manaBreak,charge:2}},rf),false);
    assert.equal(retapRavenReturn(lk,{...rf,state:'RSI_COMBO_ZZ'}),false);

    const before=sim.snapshot(),inputs=[];
    let cost,trigger,paid;
    for (let i=0;i<150&&paid==null;i++) {
      const keys=m.defend.input(lk,rf,events,map);
      const attack=m.attack.input(rf,lk,events,map);
      if (!i) assert.ok(keys.released.includes('Z'));
      if (i===1) assert.ok(keys.pressed.includes('Z'));
      inputs.push(attack);
      events=advance({[rf.id]:attack,[lk.id]:keys});
      for(const e of events) if(e.actorId===lk.id) {
        if(e.type==='manaBreakTriggered'){
          assert.equal(rf.state,'RSI_COMBO_Z');
          cost=e.cost;trigger=i;
        }
        if(e.type==='manaBreakConsumed')paid=i;
      }
    }
    assert.ok(cost>=100&&cost<116&&paid>trigger);
    const hp=lk.hp,mp=lk.mp,blue=lk.wayOfSword.point;
    sim.restore(before);
    const old=sim.actor(lk.id);
    let previous=['Z'],regular,charged;
    for(const [i,attack] of inputs.entries()){
      const held=regular==null?['Z']:[];
      sim.step(1/60,{[rf.id]:attack,[lk.id]:packet(held,previous)},{snapshot:false});
      previous=held;
      for(const e of sim.drainEvents()) if(e.actorId===old.id){
        if(e.type==='manaBreakTriggered'){
          assert.equal(i,trigger);
          regular=e.cost;
        }
        if(e.type==='manaBreakConsumed')charged=i;
      }
    }
    assert.equal(charged,paid);
    assert.equal(old.hp,hp);
    assert.equal(old.wayOfSword.point,blue);
    assert.ok(regular-cost>26&&mp-old.mp>26);
  }
});

test('LK covers the reversing step and baits the return without giving up a hit',async()=>{
  const m=await play('elder-wally-castle-center-stage4',22214,3311);
  const {rf,lk,map,advance}=m;
  let {events}=m;
  const hp=lk.hp,blue=lk.wayOfSword.point,hits=new Set(),skills=[];
  let counter,turned,escaped,paid;
  for(let i=0;i<320&&paid==null;i++){
    const attack=m.attack.input(rf,lk,events,map);
    const defend=m.defend.input(lk,rf,events,map);
    if(lk.state==='RSI_DASH'&&rf.state==='RSI_SHADOW_BACK_SLIDE_END_UPGRADE'&&
        lk.vx*(rf.x-lk.x)<0) turned=true;
    events=advance({[rf.id]:attack,[lk.id]:defend});
    for(const e of events){
      if(e.type==='skillStarted'&&e.actorId===lk.id){
        skills.push(e.skillId);
        if(e.skillId===21206){
          counter=i;
          assert.ok(lk.mp>=lk.manaBreak.minimumCharge);
        }
      }
      if(e.type==='hit'&&e.amount>0&&e.actorId===lk.id&&!e.guarded&&!e.countered){
        if(!hits.size) assert.ok(lk.wayOfSword.point<=blue);
        hits.add(e.origin?.state);
      }
      if(e.type==='manaBreakTriggered'&&e.actorId===rf.id)paid=e.cost;
      if(e.type==='manaBreakTriggered'&&e.actorId===lk.id)escaped=true;
    }
  }
  assert.ok(counter!=null&&turned);
  assert.ok(!escaped&&paid>=100);
  assert.equal(lk.hp,hp);
  assert.deepEqual(skills,[21206,21218]);
  for(const state of ['RSI_JUMP_COMBO_Z','RSI_COMBO_ZZZ','RSI_DASH_COMBO_X','RSI_JUMP_COMBO_X'])
    assert.ok(hits.has(state),state);
});

test('LK can rearm after a crossing slash if Counter Attack is unavailable',async()=>{
  const m=await play('elder-wally-castle-center-stage4',22214,3311);
  const {rf,lk,map,advance}=m;
  lk.cooldowns[21206]=2;
  let {events}=m,release,trigger,cost;
  for(let i=0;i<140;i++){
    const attack=m.attack.input(rf,lk,events,map);
    const defend=m.defend.input(lk,rf,events,map);
    if(retapRavenReturn(lk,rf)){
      assert.ok(defend.released.includes('Z'));
      assert.equal(lk.manaBreak.charge,0);
      assert.equal(retapRavenReturn({...lk,hp:lk.hpMax*.2},rf),false);
      release=i;
    }
    events=advance({[rf.id]:attack,[lk.id]:defend});
    for(const e of events)if(e.actorId===lk.id&&e.type==='manaBreakTriggered'){
      trigger=i;
      cost=e.cost;
    }
  }
  assert.ok(trigger>release&&cost>=100&&cost<110);
});
