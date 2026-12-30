import assert from 'node:assert/strict';
import test from 'node:test';
import {createLkBladeReset} from '../../packages/combat-core/lk-sparring-blade-reset.mjs';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {fixture,packet} from './openers-fixture.mjs';

const scene='sander-garpai-rock-pvp';
const route=['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ','ESSI_SI3_ES_ARMAGEDDON_BLADE',
  'RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_DASH_COMBO_X','RSI_JUMP_COMBO_X','RSI_COMBO_Z'];

function challenge(spawn,side,room,front,phase,slot,stop=false) {
  const {sim,map,me:lk,target:rf}=spawn('LK',70,2200-room,side,300,'RF');
  sim.prepareWayOfSword(lk.id,2);
  sim.applyWayOfSwordDelta(lk,-4100,'test');
  rf.facing=front?-side:side;
  rf.mp=rf.mpMax;
  rf.knockdown.now=48;
  const ai=createSparringAI('LK',{seed:2016,combatProfile:a=>sim.profileFor(a),
    skillAvailability:i=>sim.skillAvailability(lk.id,i)});
  const skill=sim.skillAvailability(rf.id,slot),hits=[],casts=[];
  let events=[],previous=[],escaped=false;
  for(let tick=0;tick<290 && hits.length<route.length && !escaped;tick++) {
    // Hand off at the first normal hit, before the choice to spend Vitality.
    const input=!hits.length?packet(tick===0?['Z']:[],tick===1?['Z']:[]):
      stop && hits.length>=4?packet([]):ai.input(lk,rf,events,map);
    const press=hits.length && tick%2===phase?[skill.key]:[];
    if (input.held.includes('R')) {
      assert.equal(hits.length,3);
      assert.equal(lk.wayOfSword.state,2);
      assert.ok(lk.wayOfSword.point>0 && lk.wayOfSword.point<950);
      assert.ok(rf.knockdown.now>70);
      assert.ok(lk.mp-sim.skillAvailability(lk.id,7).mpCost>=100);
    }
    const last=rf.knockdown.now;
    sim.step(1/60,{[lk.id]:input,[rf.id]:packet(press,previous)},{snapshot:false});
    previous=press;
    events=sim.drainEvents();
    assert.ok(!rf.knockdown.activated);
    for(const e of events) {
      if(e.type==='skillStarted') {
        if(e.actorId===lk.id) casts.push(e.skillId);
        if(e.actorId===rf.id) escaped=e.skillId;
      }
      if(e.type!=='hit' || e.actorId!==lk.id || e.targetId!==rf.id || e.origin?.kind!=='character') continue;
      assert.ok(e.amount>0 && !e.guarded && !e.countered);
      hits.push(e.origin.state);
      if(hits.length===4) assert.ok(lk.wayOfSword.point<0);
      if(hits.length===7) assert.ok(last>=90 && rf.knockdown.now<last);
      if(hits.length===8) assert.ok(last>0 && rf.knockdown.now===0);
      if(hits.length===9) assert.ok(lk.grounded);
    }
  }
  assert.deepEqual(casts,[21008]);
  assert.equal(escaped,stop?skill.skillId:false);
  assert.deepEqual(hits,stop?route.slice(0,4):route);
}

test('LK spends late Vitality on a confirmed third jab and resets before the next knockdown',async()=>{
  for(const side of [-1,1]) {
    const spawn=await fixture(scene,side<0?0:6);
    for(const phase of [0,1]) {
      challenge(spawn,side,275,true,phase,0);
      challenge(spawn,side,390,false,phase,6);
    }
    // The same skill inputs escape if LK stops after the skill connects.
    challenge(spawn,side,275,true,0,0,true);
    challenge(spawn,side,390,false,1,6,true);
  }
});

test('LK reserves a mana break, the two jabs and a safe wall before committing the blade',async()=>{
  const spawn=await fixture(scene,6);
  const {sim,me:lk,target:rf,map}=spawn('LK',70,1860,1,300,'RF');
  sim.prepareWayOfSword(lk.id,2);
  sim.applyWayOfSwordDelta(lk,-4100,'test');
  rf.knockdown.now=48;
  let events=[],previous=[];
  for(let t=0;t<70;t++) {
    const held=t%2?[]:['Z'];
    sim.step(1/60,{[lk.id]:packet(held,previous),[rf.id]:packet([])},{snapshot:false});
    previous=held;
    events=sim.drainEvents();
    if(events.some(e=>e.type==='hit' && e.origin?.state==='RSI_COMBO_ZZZ')) break;
  }
  const decide=(me={},target={},ev=events)=>createLkBladeReset().keys({...lk,...me},{...rf,...target},
    map,1,[],[],ev,()=>['R']);
  assert.deepEqual(decide(),['R']);
  assert.equal(decide({mp:274}),null);
  assert.equal(decide({wayOfSword:{state:2,point:2000}}),null);
  assert.equal(decide({wayOfSword:{state:0,point:100}}),null);
  assert.equal(decide({}, {knockdown:{now:76,pending:7,max:100}}),null);
  assert.equal(decide({}, {hp:rf.hpMax*.1}),null);
  assert.equal(decide({}, {lineId:0}),null);
  assert.equal(decide({}, {core:{level:1},awakening:{remaining:2},facing:-lk.facing}),null);
  assert.equal(decide({x:lk.x-150},{x:rf.x-150}),null);
  assert.equal(decide({}, {},[]),null);
  assert.equal(decide({}, {},events.map(e=>({...e,guarded:true}))),null);
});
