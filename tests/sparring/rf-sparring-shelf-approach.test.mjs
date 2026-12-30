import assert from 'node:assert/strict';
import test from 'node:test';
import {createRfGmFreeze} from '../../packages/combat-core/rf-sparring-gm-freeze.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

test('RF follows GM off the shelf and freezes the descent into a jump X',async()=>{
  const {map,sim,match,attacker:rf,defender:gm,advance,attack,defend,policy}=
    await opening('peita-offerings-stage-pvp',839614,['GM','RF'],1,1,true);
  const route=['RSI_JUMP_COMBO_X','RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX'];
  const read=createCommandContacts(),hits=[];
  let e=[],prev=[],prior=[],closing=false,cast=false,record;
  while(match.state.phase!=='fight')e=advance();
  for(let i=0;i<3600 && match.state.phase==='fight';i++){
    const x=attack.input(rf,gm,e,map),y=defend.input(gm,rf,e,map);
    if (!closing && rf.state==='RSI_DASH' && gm.state==='RSI_DASH_JUMP' &&
        rf.awakening.orbs && rf.facing===1 && !gm.superArmor && gm.vy>0 &&
        gm.y-rf.y>285 && gm.x-rf.x>480 && gm.x-rf.x<550) {
      const take=(foe,stage=map)=>createRfGmFreeze().approach(rf,foe,stage,i,true,true);
      assert.deepEqual(take(gm),['RIGHT']);
      for(const change of [{vx:0},{vy:-800},{superArmor:true},{invincible:true},{z:rf.z+100}])
        assert.equal(take({...gm,...change}),null);
      assert.equal(take(gm,{lines:[]}),null);
      closing=true;
    }
    if(closing && !cast) {
      if(x.pressed.includes('AWAKEN')) {
        assert.ok(gm.vy<0 && gm.x-rf.x<225 && gm.lastTouchLineId===rf.lineId);
        cast=true;
      } else assert.deepEqual(x.held,['RIGHT']);
    }
    if(cast && !record && e.some(event=>event.actorId===rf.id && event.type==='worldStop'))
      record={state:sim.snapshot(),round:match.snapshot(),e,prev,prior};
    const frozen=gm.worldStop>0 && gm.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    prev=x.held;
    prior=y.held;
    e=advance({[rf.id]:x,[gm.id]:y});
    if(!record)continue;
    for(const event of e) {
      assert.notEqual(event.type,'skillStarted');
      const action=read(event);
      if(!action)continue;
      assert.equal(event.actorId,rf.id);
      if(!hits.length)assert.ok(frozen);
      hits.push(action);
    }
    if(hits.length===4)break;
  }
  assert.ok(record);
  assert.deepEqual(hits,route);
  for(const shift of [-15,0,15,null]) for(const slot of [0,1]) for(const phase of [0,1]) {
    sim.restore(record.state);
    match.restore(record.round);
    const a=sim.actor(rf.id),b=sim.actor(gm.id),ai=policy(a),scan=createCommandContacts();
    b.x+=shift??0;
    const skill=sim.skillAvailability(b.id,slot),landed=[];
    assert.equal(skill.skillId,slot===0?28217:28206);
    let ev=record.e,previous=record.prev,before=record.prior,escape;
    for(let f=0;f<220 && landed.length<4 && !escape;f++){
      const held=shift==null && landed.length?[]:ai.input(a,b,ev,map).held;
      const mash=f%2===phase?[skill.key]:[];
      const frozen=b.worldStop>0 && b.sourceStopQueues?.world?.at(-1)?.sourceId===a.id;
      ev=advance({[a.id]:packet(held,previous),[b.id]:packet(mash,before)});
      previous=held;
      before=mash;
      for(const event of ev) {
        if(event.type==='skillStarted') {
          assert.equal(event.actorId,b.id);
          escape=event.skillId;
        }
        const action=scan(event);
        if(!action || event.actorId!==a.id || event.targetId!==b.id)continue;
        if(!landed.length)assert.ok(frozen);
        landed.push(action);
      }
    }
    const info=JSON.stringify({shift,slot,phase,escape,landed});
    assert.equal(escape,shift==null?skill.skillId:undefined,info);
    assert.deepEqual(landed,shift==null?route.slice(0,1):route,info);
  }
});
