import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createRampCatch} from '../../packages/combat-core/rf-sparring-ramp-catch.mjs';
import {fixture,packet} from './openers-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

const route=['RSI_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX',
  'RSI_JUMP_COMBO_X','RSI_COMBO_Z'];

test('RF cuts a descending LK during Awakening and picks up the landing before Roll',async()=>{
  const arena=await fixture('elder-wally-castle-roof-stage4',3);
  for (const dir of [1,-1]) {
    const {sim,map,me,target}=arena('RF',200,200,dir,143,'LK');
    for (let i=0;i<24;i++) sim.step(1/60,{},{snapshot:false});
    me.awakening.orbs=1;
    target.mp=195;
    const initial=sim.snapshot();
    for (const phase of [0,1]) for (const [gap,rise,stop] of [
      [83,191,true],[83,191],[60,160],[98,191],[115,175]
    ]) {
      sim.restore(initial);
      const rf=sim.actor(me.id),lk=sim.actor(target.id);
      const roll=sim.skillAvailability(lk.id,0);
      assert.equal(roll.skillId,21217);
      assert.ok(roll.available);
      const ai=createSparringAI('RF',{seed:2016,skillAvailability:i=>sim.skillAvailability(rf.id,i),
        combatProfile:p=>sim.profileFor(p)});
      const read=createCommandContacts(),hits=[];
      let events=[],previous=[],before=[],start,attempts=0,escaped;
      for (let i=0;i<240;i++) {
        // Place the measured roof crossing at the first actionable
        // frame of Awakening. Neither fighter receives extra stop time.
        if (i && start==null && rf.state==='RSI_WAIT') {
          start=i;
          Object.assign(rf,{x:246*dir,y:160,lineId:3,lastTouchLineId:3,facing:dir});
          sim.enter(lk,'RSI_DASH_JUMP','descending above the slope');
          Object.assign(lk,{x:(246+gap)*dir,y:160+rise,vx:1257*dir,vy:-1306,
            grounded:false,lineId:null,lastTouchLineId:dir>0?4:2,facing:dir});
          const choose=foe=>createRampCatch().keys(rf,foe,map,i,[],true);
          assert.deepEqual(choose(lk),[dir>0?'RIGHT':'LEFT','UP']);
          for (const change of [{vy:800},{worldStop:.14},{y:380},{superArmor:true},{sourceStopQueues:{}}])
            assert.equal(choose({...lk,...change}),null);
        }
        const keys=i===0 ? packet(['AWAKEN']) : stop && hits.length>=2 ?
          packet([],previous) : ai.input(rf,lk,events,map);
        const held=start!=null && i%2===phase ? [roll.key] : [];
        if (held.length) attempts++;
        if (!stop && hits.length) {
          assert.match(lk.state,/^RSI_DAMAGE_(AIR_(SMALL|UP|FALL|DOWN)$|SMALL_|BIG_)/);
          if (hits.length===6) assert.equal(lk.knockdown.now,0);
        }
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
          if (!hits.length) assert.ok(frozen && i-start<=10);
          hits.push(command);
        }
        if (escaped || hits.length===route.length) break;
      }
      assert.ok(attempts>22);
      if (stop) assert.equal(escaped,roll.skillId);
      else {
        assert.equal(escaped,undefined);
        assert.deepEqual(hits,route);
      }
    }
  }
});
