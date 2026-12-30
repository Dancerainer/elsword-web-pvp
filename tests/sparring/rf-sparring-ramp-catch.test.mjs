import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createRampCatch} from '../../packages/combat-core/rf-sparring-ramp-catch.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';
import {fixture,packet} from './openers-fixture.mjs';

function run(arena,dir,job,air,offset,phase,idle) {
  const {map,sim,me, target}=arena('RF',200,200,dir,85,job);
  for (let i=0;i<24;i++) sim.step(1/60,{},{snapshot:false});
  me.awakening.orbs=1;
  target.mp=220;
  const roll=sim.skillAvailability(target.id,0),read=createCommandContacts(),hits=[];
  const ai=createSparringAI('RF',{seed:2016,skillAvailability:i=>sim.skillAvailability(me.id,i),
    combatProfile:p=>sim.profileFor(p)});
  assert.ok(roll.available);
  let events=[],previous=[],placed=false,attempts=0;
  for (let i=0;i<195;i++) {
    // Place both actors at the first actionable frame of a real stop.
    if (i && !placed && me.state==='RSI_WAIT') {
      assert.ok(target.worldStop>.45);
      placed=true;
      const rampId=(air?-dir:dir)>0?4:2;
      const ramp=map.lines.find(l=>l.lineId===rampId);
      const x=dir*(air?-511:job==='LK'?568:366);
      const y=ramp.start[1]+(x-ramp.start[0])*(ramp.end[1]-ramp.start[1])/(ramp.end[0]-ramp.start[0]);
      Object.assign(me,{x,y,lineId:rampId,lastTouchLineId:rampId,facing:dir});
      if (air) {
        sim.enter(target,'RSI_DASH_JUMP','jumping from the crest');
        Object.assign(target,{x:dir*(-28+offset),y:303,vx:-1320*dir,vy:1920,
          grounded:false,lineId:null,lastTouchLineId:3,facing:-dir});
      } else {
        const flat=dir>0?5:1;
        Object.assign(target,{x:dir*((job==='LK'?1170:884)+offset),y:0,
          lineId:flat,lastTouchLineId:flat,facing:-dir});
      }
      const start=(foe,stage=map)=>createRampCatch().keys(me,foe,stage,i,[],true);
      assert.deepEqual(start(target),[dir>0?'RIGHT':'LEFT']);
      for (const mutation of [{sourceStopQueues:{}},{worldStop:.16},{superArmor:true},{invincible:true}])
        assert.equal(start({...target,...mutation}),null);
      assert.equal(start(target,{...map,lines:[ramp]}),null);
    }
    const intent=i===0 ? packet(['AWAKEN']) : idle ? packet([]) : ai.input(me,target,events,map);
    const held=placed && i%2===phase?[roll.key]:[];
    if (held.length) attempts++;
    const ice=target.worldStop>0 && target.sourceStopQueues?.world?.at(-1)?.sourceId===me.id;
    sim.step(1/60,{ai:intent,foe:packet(held,previous)},{snapshot:false});
    previous=held;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='skillStarted') {
        assert.equal(e.actorId,target.id,'RF should keep its MP after the first contact');
        assert.equal(e.skillId,roll.skillId);
        return 'escape';
      }
      const command=read(e);
      if (!command || e.actorId!==me.id || e.targetId!==target.id) continue;
      if (!hits.length) assert.ok(ice);
      hits.push(command);
      if (command==='RSI_COMBO_ZZXX') {
        assert.ok(attempts>35);
        return hits;
      }
    }
  }
  assert.fail('No lift or escape after '+hits.join(', '));
}

for (const dir of [1,-1]) {
  test('RF meets the dash above the crest and runs down the slope to a standing target, side '+dir,async()=>{
    const arena=await fixture('elder-wally-castle-roof-stage4',3);
    for (const [job,air] of [['LK',false],['GM',false],['GM',true]]) {
      for (const phase of [0,1]) {
        assert.equal(run(arena,dir,job,air,0,phase,true),'escape');
        for (const offset of [-15,0,15]) {
          const start=air?['RSI_DASH_JUMP_COMBO_Z']:['RSI_DASH_COMBO_X','RSI_DASH_COMBO_X'];
          assert.deepEqual(run(arena,dir,job,air,offset,phase,false),
            [...start,'RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX'],
            [job,air,offset,phase].join('/'));
        }
      }
    }
  });
}
