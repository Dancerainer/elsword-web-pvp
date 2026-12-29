import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createLkBreakTiming} from '../../packages/combat-core/lk-sparring-break-timing.mjs';
import {fixture,packet} from './openers-fixture.mjs';

// Strike into the Core during Weapon Crash. Hand control to LK on guard
// and use the same follow-up attacks against both versions of the hold.
function play(sim,map,start,route,wait,mode) {
  sim.restore(start);
  const lk=sim.actor('ai'),rf=sim.actor('foe');
  if (mode==='danger') lk.hp=lk.hpMax*.24;
  const ai=createSparringAI('LK',{seed:2016,combatProfile:p=>sim.profileFor(p),
    skillAvailability:i=>sim.skillAvailability(lk.id,i)});
  let events=[],previous=[],before=[],guard=false,damage=0,first,trigger;
  for (let t=0;t<210;t++) {
    const choice=ai.input(lk,rf,events,map);
    if (events.some(e=>e.type==='coreGuardStarted')) guard=true;
    const key=route==='ZZX' ? (t<74+wait?'Z':'X') : route[0];
    const attack=t===0?['S']:t>=48+wait && t%2===0?[key]:[];
    const hold=guard && (mode!=='late' || damage>0);
    const reply=t===1?['Z']:hold?choice.held:[];
    if (guard && reply.includes('Z')) first??=t;
    if (first!=null && !trigger) assert.ok(reply.includes('Z'),'keep a continuous hold');
    const mp=lk.mp;
    sim.step(1/60,{ai:packet(reply,previous),foe:packet(attack,before)},{snapshot:false});
    previous=reply;
    before=attack;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='hit' && e.targetId===lk.id) damage+=e.amount;
      if (e.actorId!==lk.id) continue;
      if (e.type==='manaBreakTriggered') trigger={cost:e.cost,t,hit:rf.state};
      if (e.type==='manaBreakConsumed') {
        assert.ok(Math.abs(mp-lk.mp-trigger.cost)<.1);
        return {...trigger,damage,first};
      }
    }
  }
  assert.fail('No Mana Break payment');
}

for (const side of [-1,1]) test('LK braces for Weapon Crash through Core guard, side '+side,async()=>{
  const spawn=await fixture('elder-wally-castle-roof-stage4',side>0?5:1);
  const {sim,map,me:lk,target:rf}=spawn('LK',70,1067,side,216,'RF');
  rf.mp=228;
  rf.awakening.orbs=1;
  for (let t=0;t<130;t++) sim.step(1/60,{ai:packet([]),foe:packet(t===0?['AWAKEN']:[])},{snapshot:false});
  sim.drainEvents();
  lk.cooldowns[21218]=5;
  const start=sim.snapshot();
  for (const route of ['ZZX','XX','ZZZ']) {
    const live=play(sim,map,start,route,0,'live');
    const late=play(sim,map,start,route,0,'late');
    assert.equal(live.hit,'RSI_COMBO_'+route);
    assert.ok(live.cost>=100 && live.cost<=115 && live.cost+20<late.cost);
    assert.ok(live.first<late.first && live.t<late.t && live.damage<late.damage);
    // Delaying the first jab can inflate the payment. It must not
    // push the break onto a later hit or expose LK to more damage.
    const delayed=play(sim,map,start,route,8,'live');
    const control=play(sim,map,start,route,8,'late');
    assert.equal(delayed.hit,live.hit);
    assert.equal(delayed.t,control.t);
    assert.equal(delayed.damage,control.damage);
    assert.ok(delayed.cost-control.cost<16);
  }
  play(sim,map,start,'ZZX',8,'danger');
});

test('LK leaves Iron Body ready when it can cleanse Weapon Crash',()=>{
  const timing=createLkBreakTiming();
  const lane={x:0,y:0,z:0,grounded:true,lineId:0};
  const lk={...lane,x:70,facing:-1,state:'RSI_COMBO_Z',hp:95,hpMax:100,mp:215,mpMax:300,
    manaBreak:{minimumCharge:100,charge:0},cooldowns:{21218:3}};
  const rf={...lane,professionId:'RF',skillId:24204,state:'RSI_PARRYING_SMALL',facing:1,
    animationTime:.08,core:{phase:'guard'}};
  assert.equal(timing.anticipateCrash(lk,rf),true);
  for (const patch of [{cooldowns:{21218:0}},{facing:1},{hp:20},{lineId:1}])
    assert.equal(timing.anticipateCrash({...lk,...patch},rf),false);
  assert.equal(timing.anticipateCrash(lk,{...rf,skillId:24203}),false);
});
