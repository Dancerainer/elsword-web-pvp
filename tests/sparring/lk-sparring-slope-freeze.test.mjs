import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {requestActorStop} from '../../packages/combat-core/source-stop-queues-v53.mjs';
import {createLkFreezeCatch} from '../../packages/combat-core/lk-sparring-freeze-catch.mjs';
const {map,sim,advance,match,policy}=await opening('elder-wally-castle-roof-stage4',17307,['LK','GM'],0,1,true);
while(match.state.phase!=='fight') advance();
const initial=sim.snapshot(),round=match.snapshot();
// Isolate the end of Awakening on either real roof slope. The opponent
// is still ascending and Strong Iron Body has just under a second left.
function setup(dir,gap=83,height=134,ticks=31) {
  sim.restore(initial);
  match.restore(round);
  const [lk,gm]=sim.state.actors,lineId=dir>0?4:2;
  const x=307*dir,y=142;
  sim.enter(lk,'ESSI_SWORD_WAIT','awakening recovery');
  Object.assign(lk,{x,y,z:0,vx:0,vy:0,grounded:true,lineId,lastTouchLineId:lineId,facing:dir,mp:130,hp:60524});
  lk.awakening.remaining=89;
  Object.assign(lk.wayOfSword,{state:2,point:2594});
  sim.enter(gm,'RSI_DASH_JUMP','incoming dash jump');
  Object.assign(gm,{x:x+dir*gap,y:y+height,z:0,vx:-1220*dir,vy:1627,facing:-dir,
    grounded:false,lineId:null,lastTouchLineId:lineId,mp:181,hp:66126,stateTime:.1,animationTime:.13,
    worldStop:ticks/60});
  requestActorStop(gm,'world',gm.worldStop,lk.id);
  gm.awakening.remaining=53;
  gm.cooldowns[28218]=.95;
  Object.assign(gm.wayOfSword,{state:1,point:2766});
  sim.drainEvents();
  return {lk,gm,ai:policy(lk),lineId};
}
function run(dir,gap,height,skill,phase,stop=false) {
  const {lk,gm,ai,lineId}=setup(dir,gap,height,phase?28:31);
  const hits=[],casts=[],gaps=[],start=[];
  let events=[],previous=[];
  for(let t=0;t<(stop?180:75);t++) {
    const press=packet((t+phase)%2?[skill]:[],previous);
    previous=press.held;
    const input=stop && hits.length?packet([],[]):ai.input(lk,gm,events,map);
    if(t<2)start.push(input.held);
    if(hits.length&&!gm.state.startsWith('RSI_DAMAGE_'))gaps.push([t,gm.state]);
    const frozen=gm.worldStop>0;
    events=advance({[lk.id]:input,[gm.id]:press});
    for(const e of events) {
      if(e.type==='hit'&&e.amount>0&&!e.guarded&&!e.countered&&e.origin?.kind==='character')
        hits.push([t,e.actorId,e.origin.state,lk.lineId,frozen]);
      if(e.type==='skillStarted')casts.push([t,e.actorId,e.skillId]);
    }
    if(casts.length||hits.length>=3)break;
  }
  return {lineId,start,hits,casts,gaps,attacker:lk.id,defender:gm.id};
}

for(const dir of [-1,1]) {
  test('LK brakes on the first jump cut and catches GM on the roof slope, direction '+dir,()=>{
    for(const [skill,id] of [['A',28217],['C',28203],['W',28218]]) {
      for(const phase of [0,1]) {
        for(const [gap,height] of [[83,134],[63,114],[103,154],[63,154],[103,114]]) {
          const {start,hits,casts,gaps,lineId,attacker}=run(dir,gap,height,skill,phase);
          assert.deepEqual(start,[['UP'],['DOWN','Z']]);
          assert.deepEqual(casts,[]);
          assert.deepEqual(gaps,[]);
          assert.deepEqual(hits.map(h=>h.slice(1,4)),[
            [attacker,'RSI_JUMP_COMBO_Z',null],
            [attacker,'RSI_COMBO_Z',lineId],
            [attacker,'RSI_COMBO_ZZ',lineId]
          ]);
          assert.ok(hits[0][0]<=6 && hits[0][4]);
          assert.ok(hits[2][0]<54);
        }
        // Withhold the landing jab. Both alternating input phases must
        // let the same defender use the designated skill after recovery.
        const control=run(dir,83,134,skill,phase,true);
        assert.deepEqual(control.casts[0]?.slice(1),[control.defender,id]);
      }
    }
  });

  test('LK requires its own freeze and room to land before Strong Iron Body, direction '+dir,()=>{
    const {lk,gm}=setup(dir);
    const check=(foe={},self={})=>createLkFreezeCatch().keys({...lk,...self},{...gm,...foe},map,[],0,[]);
    assert.deepEqual(check(),['UP']);
    for(const change of [{sourceStopQueues:{}},{worldStop:24/60},{cooldowns:{28218:.5}},
      {superArmor:true},{facing:dir},{vy:-500},{vx:dir*1100},{lastTouchLineId:null},
      {x:lk.x+dir*165},{y:lk.y+190}]) assert.equal(check(change),null);
    assert.equal(check({},{buffControls:{jumpBlock:true}}),null);
    assert.equal(check({},{awakening:{remaining:0}}),null);
  });
}
