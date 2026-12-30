import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createLedgeStop} from '../../packages/combat-core/rf-sparring-ledge-stop.mjs';
import {fixture,packet} from './openers-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

test('RF dashes off a ledge and catches LK before thaw and Roll',async()=>{
  const arena=await fixture('sander-garpai-rock-pvp',2);
  for (const dir of [1,-1]) {
    const {sim,map,me,target}=arena('RF',200,200,dir,70,'LK');
    for (let i=0;i<24;i++) sim.step(1/60,{},{snapshot:false});
    me.awakening.orbs=1;
    target.mp=200;
    const initial=sim.snapshot();
    for (const phase of [0,1]) for (const [room,beyond] of [[290,283],[111,422]])
      for (const shift of [null,0,-10,10]) {
        sim.restore(initial);
        const rf=sim.actor(me.id),lk=sim.actor(target.id),stop=shift==null;
        const roll=sim.skillAvailability(lk.id,0);
        assert.equal(roll.skillId,21217);
        assert.ok(roll.available);
        const ai=createSparringAI('RF',{seed:2016,skillAvailability:i=>sim.skillAvailability(rf.id,i),
          combatProfile:p=>sim.profileFor(p)});
        const read=createCommandContacts(),hits=[];
        let events=[],previous=[],before=[],start,attempts=0,escaped,ice;
        for (let i=0;i<225;i++) {
          // Recreate both crossings and their mirrors on the real ledges.
          if (i && start==null && rf.state==='RSI_WAIT') {
            start=i;
            const lower=dir>0?6:0;
            Object.assign(rf,{x:(1600-room)*dir,y:3080,lineId:2,lastTouchLineId:2,facing:dir});
            Object.assign(lk,{x:(1600+beyond+(shift??0))*dir,y:2840,
              lineId:lower,lastTouchLineId:lower,facing:-dir});
            const choose=foe=>createLedgeStop().keys(rf,foe,map,i,[],true);
            assert.deepEqual(choose(lk),[dir>0?'RIGHT':'LEFT']);
            for (const change of [{worldStop:.2},{y:2600},{superArmor:true},{sourceStopQueues:{}}])
              assert.equal(choose({...lk,...change}),null);
          }
          const keys=i===0 ? packet(['AWAKEN']) : stop && hits.includes('RSI_COMBO_Z') ?
            packet([],previous) : ai.input(rf,lk,events,map);
          const held=start!=null && i%2===phase ? [roll.key] : [];
          if (held.length) attempts++;
          const frozen=lk.worldStop>0 && lk.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
          sim.step(1/60,{ai:keys,foe:packet(held,before)},{snapshot:false});
          previous=keys.held;
          before=held;
          events=sim.drainEvents();
          for (const e of events) {
            if (e.type==='skillStarted') {
              assert.equal(e.actorId,lk.id);
              escaped=e.skillId;
            }
            const command=read(e);
            if (!command || e.actorId!==rf.id || e.targetId!==lk.id) continue;
            if (!hits.length) ice=frozen;
            hits.push(command);
          }
          if (escaped || hits.includes('RSI_COMBO_ZZXX')) break;
        }
        assert.ok(ice && attempts>25,[dir,room,shift,phase].join('/'));
        if (stop) assert.equal(escaped,roll.skillId);
        else {
          assert.equal(escaped,undefined);
          const lead=room>200 ? ['RSI_DASH_JUMP_COMBO_Z'] : [];
          assert.deepEqual(hits,[...lead,'RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX']);
        }
      }
  }
});
