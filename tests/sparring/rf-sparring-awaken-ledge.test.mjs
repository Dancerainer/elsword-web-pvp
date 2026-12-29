import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {fixture,packet} from './openers-fixture.mjs';

// Recreate the falling dash cut at the end of a real Awakening stop.
// The fixture controls the pose. Actual commands decide each hit and Roll.
function drill(setup,dir,wall=false) {
  const {sim,map}=wall?setup('RF',120,1994,dir,70,'LK'):setup('RF',170,-1550,dir,144,'LK');
  const rf=sim.actor('ai'),lk=sim.actor('foe');
  const floor=wall?0:dir>0?6:5;
  for(const p of [rf,lk])sim.enter(p,'RSI_WAIT','ledge approach');
  rf.awakening.orbs=1;
  lk.mp=wall?300:178;
  const roll=sim.skillAvailability(lk.id,0);
  assert.equal(roll.skillId,21217);
  sim.step(1/60,{ai:packet(['AWAKEN']),foe:packet([])},{snapshot:false});
  for(let i=0;i<75 && rf.state==='RSI_HYPER_MODE';i++)sim.step(1/60,{},{snapshot:false});
  sim.drainEvents();
  assert.ok(lk.worldStop>.4);
  const snapshot=sim.snapshot();
  const ai=createSparringAI('RF',{seed:2016,skillAvailability:s=>sim.skillAvailability('ai',s),combatProfile:p=>sim.profileFor(p)});
  return (height,gap,phase,room,giveUp=false)=>{
    sim.restore(snapshot);
    ai.reset();
    const me=sim.actor('ai'),foe=sim.actor('foe');
    const edge=map.lines.find(line=>line.lineId===floor)[dir>0?'end':'start'];
    const x=edge[0]-room*dir;
    Object.assign(me,{x:x-gap*dir,facing:dir});
    sim.enter(foe,wall?'RSI_JUMP_DOWN':'RSI_DASH_JUMP_COMBO_ZZ','frozen descent');
    Object.assign(foe,{grounded:false,lastTouchLineId:floor,lineId:null,x,y:edge[1]+height,
      facing:wall?dir:-dir,vx:wall?0:-73*dir,vy:-633});
    let prev=[],events=[],attempts=0,escaped=false,minimum=me.mp,recovered=false;
    const hits=[],casts=[];
    for(let i=0;i<(wall?135:185);i++) {
      const frozen=foe.worldStop>0;
      const input=giveUp?packet([]):ai.input(me,foe,events,map);
      const held=i%2===phase?[roll.key]:[];
      if(held.length)attempts++;
      sim.step(1/60,{ai:input,foe:packet(held,prev)},{snapshot:false});
      prev=held;
      events=sim.drainEvents();
      minimum=Math.min(minimum,me.mp);
      for(const e of events) {
        if(e.type==='skillStarted' && e.actorId===me.id)casts.push(e.skillId);
        if(e.type==='skillStarted' && e.actorId===foe.id)escaped=true;
        if(e.type==='hit' && e.actorId===me.id && e.targetId===foe.id && !e.guarded && !e.countered &&
            e.amount>0 && e.origin?.state) hits.push([e.origin.state,i,frozen,me.lineId,foe.lineId]);
      }
      if(hits.length && !foe.state.startsWith('RSI_DAMAGE_'))recovered=true;
      if (!wall && hits.length && /^RSI_DAMAGE_(?:AIR_DOWN_LANDING|STANDUP)/.test(foe.state))recovered=true;
      if (escaped || (wall?hits.at(-1)?.[0]==='RSI_COMBO_ZZXX':
          hits.at(-1)?.[0]==='RSI_COMBO_ZZ' && hits.at(-1)[3]===4))break;
    }
    return {hits,casts,attempts,escaped,minimum,recovered};
  };
}

for(const dir of [1,-1]) {
  test('Awakened RF catches a falling cut and chases ZZXX to the upper deck before Roll, direction '+dir,async()=>{
    const floor=dir>0?6:5;
    const run=drill(await fixture('elder-wally-castle-center-stage4',floor),dir);
    for(const phase of [0,1]) {
      assert.ok(run(165,75,phase,66,true).escaped);
      for(const [height,gap,room] of [[135,40,40],[165,75,66],[195,125,115]]) {
        const r=run(height,gap,phase,room);
        const msg=JSON.stringify({height,gap,room,...r});
        assert.ok(r.attempts>12 && !r.escaped && !r.recovered && r.minimum>=144,msg);
        assert.deepEqual(r.casts,[],msg);
        assert.equal(r.hits[0]?.[0],'RSI_JUMP_COMBO_Z',msg);
        assert.ok(r.hits[0][2],msg);
        // A core can supply the contact on the initial grounded jab.
        const second=r.hits.find(h=>h[0]==='RSI_COMBO_ZZ');
        assert.deepEqual(second?.slice(3),[floor,floor],msg);
        const launch=r.hits.findIndex(h=>h[0]==='RSI_COMBO_ZZXX');
        assert.ok(launch>0,msg);
        assert.equal(r.hits[launch-1][0],'RSI_COMBO_ZZX',msg);
        // RF drops one step during the launch. His high jump must catch
        // the victim before knockdown and carry both fighters upstairs.
        assert.equal(r.hits[launch+1]?.[0],'RSI_JUMP_COMBO_Z',msg);
        assert.equal(r.hits.at(-1)[0],'RSI_COMBO_ZZ',msg);
        assert.deepEqual(r.hits.at(-1).slice(3),[4,4],msg);
      }
    }
  });
}

for(const dir of [1,-1]) {
  test('RF spikes a fall against a closed wall and saves Drill through ZZXX, direction '+dir,async()=>{
    const run=drill(await fixture('elder-wally-castle-center-stage4',0),dir,true);
    for(const phase of [0,1]) {
      assert.ok(run(315,120,phase,6,true).escaped);
      for(const [height,gap,room] of [[305,90,39],[315,120,6],[355,145,22]]) {
        const r=run(height,gap,phase,room);
        const msg=JSON.stringify({height,gap,room,...r});
        assert.ok(!r.escaped && !r.recovered && r.minimum>=70 && r.attempts>15,msg);
        assert.deepEqual(r.casts,[],msg);
        assert.equal(r.hits[0]?.[0],'RSI_JUMP_COMBO_X',msg);
        assert.ok(r.hits[0][2],msg);
        assert.deepEqual(r.hits.find(h=>h[0]==='RSI_COMBO_ZZ')?.slice(3),[0,0],msg);
        assert.deepEqual(r.hits.slice(-2).map(h=>h[0]),['RSI_COMBO_ZZX','RSI_COMBO_ZZXX'],msg);
      }
    }
  });
}
