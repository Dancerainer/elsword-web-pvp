import test from 'node:test';
import assert from 'node:assert/strict';
import {braceFrozenDash} from '../../packages/combat-core/lk-sparring-break-timing.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';
import {createRfRaisedTurn} from '../../packages/combat-core/rf-sparring-reentry.mjs';

const roof='elder-wally-castle-roof-stage4',rock='sander-garpai-rock-pvp';
const jump='RSI_JUMP_COMBO_Z',dash='RSI_DASH_JUMP_COMBO_Z';
const route=first=>[first,'RSI_COMBO_Z','RSI_COMBO_ZZ'];

for(const [scene,seed,reverse,openers] of [
  [roof,18008,false,[jump]],[rock,20111,true,[dash,dash,dash]],[rock,376107,false,[dash]]
])
test('RF reaches the landing before a frozen LK can roll or armor on '+scene+' seed '+seed,async()=>{
  const m=await opening(scene,seed,['RF','LK'],0,1,reverse);
  const {attack,defend,map,match,advance,sim,attacker:rf,defender:lk}=m;
  const records=[],read=createCommandContacts();
  let events=[],active,previous=[],prior=[],delayed;
  while(match.state.phase!=='fight')events=advance();
  for(let i=0;i<8700 && match.state.phase==='fight';i++) {
    if (rf.state==='RSI_HYPER_MODE' && events.some(e=>e.type==='worldStop' && e.actorId===rf.id)) {
      assert.ok(!active);
      active={initial:sim.snapshot(),round:match.snapshot(),events,previous,prior,hits:[],first:openers[records.length]};
      records.push(active);
    }
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    const ice=lk.worldStop>0 && lk.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    if(active && !active.ready && ice && rf.state==='RSI_WAIT') {
      active.ready=true;
      const dir=Math.sign(lk.x-rf.x);
      assert.ok(x.pressed.includes(dir===1?'RIGHT':'LEFT'));
      if(records.length===1 && scene===rock && !reverse){
        assert.equal(rf.lineId,lk.lineId);
        assert.ok(Math.abs(lk.x-rf.x)>475);
      }else if(records.length===1){
        const take=(foe,stage=map)=>createRfRaisedTurn().keys(rf,foe,stage,i,previous,true);
        assert.deepEqual(take(lk),x.held);
        for(const patch of [{superArmor:true},{invincible:true},{worldStop:.2},{sourceStopQueues:{}},
          {x:rf.x+dir*530},{y:rf.y},{z:rf.z+100},{lineId:rf.lineId},{state:'RSI_DAMAGE_BIG_FRONT'}])
          assert.equal(take({...lk,...patch}),null);
        assert.equal(take(lk,{lines:[]}),null);
      }
    }
    // Preserve the late hold once to reach the downhill catch. Verify
    // the current defense against this same attack sequence below.
    if (!delayed && records.length===2 && ice && lk.state==='RSI_WALK' &&
        rf.state==='RSI_DASH_JUMP_COMBO_Z' && y.pressed.includes('Z'))
      delayed={state:sim.snapshot(),round:match.snapshot(),events,pressure:[]};
    const capture=delayed && delayed.paid==null;
    if(capture)delayed.pressure.push(x);
    const defense=packet(capture && ice?[]:y.held,prior);
    previous=x.held;
    prior=defense.held;
    events=advance({[rf.id]:x,[lk.id]:defense});
    if(capture)for(const e of events)if(e.actorId===lk.id){
      if(e.type==='manaBreakTriggered'){
        assert.equal(rf.state,'RSI_JUMP_COMBO_X');
        delayed.trigger=delayed.pressure.length-1;
        delayed.fee=e.cost;
      }
      if(e.type==='manaBreakConsumed')Object.assign(delayed,{paid:delayed.pressure.length-1,
        hp:lk.hp,mp:lk.mp,points:lk.wayOfSword.point});
    }
    if(!active)continue;
    for(const e of events) {
      const action=read(e);
      assert.notEqual(e.type,'skillStarted');
      if(e.type==='hit' && e.actorId===lk.id && e.amount>0) assert.fail('LK struck RF before the confirm');
      if(action && e.actorId===rf.id && e.targetId===lk.id) {
        if(!active.hits.length)assert.ok(ice);
        active.hits.push(action);
      }
    }
    if(active.hits.length>=3){
      assert.ok(active.ready);
      assert.deepEqual(active.hits.slice(0,3),route(active.first));
      active=null;
      if(records.length===openers.length)break;
    }
  }
  assert.equal(records.length,openers.length);
  assert.equal(active,null);
  if(openers.length>1)verifyBreak(m,delayed,rf.id,lk.id);

  // Restart before movement, so the attacker must make every decision
  // under pressure, including the landing, at each shifted distance.
  for(const rec of records) for(const offset of [-20,0,20]) for(const phase of [0,1])
    for(const slot of [0,2]) for(const stop of offset===0?[false,true]:[false]) {
      sim.restore(rec.initial);
      match.restore(rec.round);
      const a=sim.actor(rf.id),b=sim.actor(lk.id),ai=m.policy(a),scan=createCommandContacts();
      b.x+=offset;
      b.mp=b.mpMax;
      const skill=sim.skillAvailability(b.id,slot),hits=[];
      assert.equal(skill.skillId,slot===0?21217:21218);
      let ev=rec.events,last=rec.previous,before=rec.prior,escape;
      for(let f=0;f<195 && hits.length<3 && !escape;f++) {
        const ice=b.worldStop>0 && b.sourceStopQueues?.world?.at(-1)?.sourceId===a.id;
        const x=ai.input(a,b,ev,map),held=stop && hits.length?[]:x.held;
        const y=f%2===phase?[skill.key]:[];
        ev=advance({[a.id]:packet(held,last),[b.id]:packet(y,before)});
        last=held;
        before=y;
        for(const e of ev) {
          if(e.type==='skillStarted'){
            assert.equal(e.actorId,b.id);
            escape=e.skillId;
          }
          const action=scan(e);
          if(action && e.actorId===a.id && e.targetId===b.id) {
            if(!hits.length)assert.ok(ice);
            hits.push(action);
          }
        }
      }
      const detail=JSON.stringify({scene,index:records.indexOf(rec),offset,phase,slot,stop,hits,escape});
      assert.equal(!!escape,stop,detail);
      assert.deepEqual(hits,route(rec.first).slice(0,stop?1:3),detail);
    }
});

// Keep the same RF pressure and compare the timing of LK's first hold.
// An earlier payment changes the next wakeup, so this uses the inputs
// captured while the late defender was still taking the full sequence.
function verifyBreak(m,record,rfId,lkId) {
  const {sim,match,map,advance,policy}=m;
  const {state,round,events,pressure,fee,paid,hp,mp,points,trigger}=record;
  assert.ok(fee>200 && paid>trigger);
  for (const shift of [-12,0,12]){
    sim.restore(state);
    match.restore(round);
    const rf=sim.actor(rfId),lk=sim.actor(lkId),ai=policy(lk);
    lk.x+=shift;
    let ev=events,cost,early,consumed;
    const brace=(mine={},his={})=>braceFrozenDash({...lk,...mine},{...rf,...his});
    assert.ok(brace());
    for(const change of [{worldStop:.04},{mp:90},{sourceStopQueues:{}},{superArmor:true},
      {wayOfSword:{state:1}},{invincible:true},{lineId:null}])assert.equal(brace(change),false);
    for(const change of [{vx:-rf.vx},{animationTime:.01},{grounded:true},{vy:-300},
      {lastTouchLineId:null},{x:lk.x+500}])assert.equal(brace({},change),false);
    for(const [i,x]of pressure.entries()) {
      const y=ai.input(lk,rf,ev,map);
      if(i===0)assert.deepEqual(y.pressed,['Z']);
      ev=advance({[lk.id]:y,[rf.id]:x});
      for(const e of ev) if(e.actorId===lk.id) {
        if(e.type==='manaBreakTriggered'){
          early=i;
          cost=e.cost;
          assert.equal(rf.state,'RSI_COMBO_ZZXX');
        }
        if(e.type==='manaBreakConsumed')consumed=i;
      }
      if(consumed!=null)break;
    }
    assert.ok(early<trigger && consumed<paid && cost>=100 && cost<112);
    assert.ok(lk.mp>mp+75 && lk.hp>hp && lk.wayOfSword.point>points);
  }
}
