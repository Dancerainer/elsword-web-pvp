import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture,packet} from './openers-fixture.mjs';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createLakeAscent} from '../../packages/combat-core/rf-sparring-lake-ascent.mjs';

function place(p,map,id,x) {
  const l=map.lines.find(l=>l.lineId===id);
  const u=(x-l.start[0])/(l.end[0]-l.start[0]);
  const value=j=>l.start[j]+u*(l.end[j]-l.start[j]);
  Object.assign(p,{x,y:value(1),z:value(2),lineId:id,lastTouchLineId:id,grounded:true,facing:-1});
}

test('RF uses both landings to reach a stationary knight over a split depth lane',async()=>{
  const arena=await fixture('besma-besma-lake-pvpmap',40);
  for (const [dx,job] of [[0,'GM'],[-15,'GM'],[20,'GM'],[0,'LK']]) {
    const {sim,me,target,map}=arena('RF',20,2886+dx,1,270,job);
    place(me,map,40,2870);
    place(target,map,16,2886+dx);
    target.mp=85;
    for (let i=0;i<25;i++) sim.step(1/60,{},{snapshot:false});
    assert.ok(me.grounded && target.grounded);
    const missing={...map,lines:map.lines.filter(l=>l.lineId!==55)};
    const check=createLakeAscent();
    for (let i=0;i<100;i++)
      assert.equal(check.keys(me,target,missing,i,[],[]),null,'missing step must abort the approach');
    check.reset();
    for (let i=0;i<45;i++) assert.equal(check.keys(me,target,map,i,[],[]),null);
    assert.deepEqual(check.keys(me,target,map,45,[],[]),['RIGHT']);
    assert.equal(check.keys(me,{...target,superArmor:true},map,46,['RIGHT'],[]),null);

    const ai=createSparringAI('RF',{seed:92538,skillAvailability:i=>sim.skillAvailability(me.id,i),
      combatProfile:v=>sim.profileFor(v)});
    let events=[],contact,dashEffect;
    const lines=[];
    for (let i=0;i<255&&!contact;i++) {
      const input=ai.input(me,target,events,map);
      if (me.grounded && me.lineId!==lines.at(-1)) lines.push(me.lineId);
      sim.step(1/60,{ai:input,foe:packet([])},{snapshot:false});
      events=sim.drainEvents();
      for (const e of events) {
        assert.ok(e.type!=='skillStarted' && e.type!=='awakeningStarted','keep the approach free');
        if (e.type==='effectStarted' && e.actorId===me.id && e.skillId==null &&
            e.name==='DamageEffect_RF_DASH_COMBO_Z' && e.setName==='EffectSet_RF_DASH_COMBO_Z')
          dashEffect=e.effectId;
        if (e.type==='hit' && e.actorId===me.id && e.targetId===target.id && e.amount>0 &&
            !e.guarded && !e.countered) contact=e;
      }
    }
    assert.ok(dashEffect!=null);
    assert.equal(contact?.origin?.kind,'effect');
    assert.equal(contact.origin.id,dashEffect);
    assert.equal(contact.origin.skillId,null);
    assert.deepEqual(lines.slice(0,4),[40,41,55,24]);
    assert.equal(lines.at(-1),16);
  }
});
