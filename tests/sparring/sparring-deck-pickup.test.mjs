import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {fixture,packet} from './openers-fixture.mjs';

const create=await fixture('sander-garpai-rock-pvp',1);
const cache=new Map();
// The opponent rides the map spring. Advancing the approach changes the
// height at which Awakening actually takes effect. No stop or stun is set.
function challenge(job,side,phase,extra=0,{manual=false,giveUp=false}={}) {
  const drop=job==='RF',lower=side===1?1:7;
  if(!cache.has(job)) {
    const {sim,map}=create(job,0,0,1,drop?75:120,drop?'LK':'RF');
    cache.set(job,{sim,map,start:sim.snapshot()});
  }
  const {sim,map,start:initial}=cache.get(job);
  sim.restore(initial);
  const me=sim.actor('ai'),foe=sim.actor('foe');
  const start=(actor,x,lineId,facing)=>{
    actor.lineId=actor.lastTouchLineId=lineId;
    actor.x=side*x;
    actor.y=map.lines.find(l=>l.lineId===lineId).start[1];
    actor.facing=facing*side;
    sim.enter(actor,'RSI_WAIT','deck drill');
  };
  start(me,drop?-1581:-1679,drop?lower-1:lower,drop?-1:1);
  start(foe,drop?-2064:-1314,drop?lower:8,drop?1:-1);
  me.awakening.orbs=1;
  foe.mp=220;
  const ai=createSparringAI(job,{seed:2016,skillAvailability:i=>sim.skillAvailability(me.id,i),combatProfile:p=>sim.profileFor(p)});
  const button=sim.skillAvailability(foe.id,drop?0:6);
  assert.equal(button.skillId,drop?21217:24217);
  let prev=[],events=[],frozen=false,attempts=0,escaped=false,cast=-1,stopHeight;
  const states=new Set();
  const hits=[];
  function step(input,held) {
    sim.step(1/60,{ai:input,foe:packet(held,prev)},{snapshot:false});
    prev=held;
    events=sim.drainEvents();
  }
  if(!drop) {
    for(let i=0;i<25 && foe.y<2600;i++)step(packet([]),[]);
    assert.ok(foe.vy>3000 && foe.y>2600);
    for(let i=0;i<extra;i++)step(packet([]),[]);
  }
  for(let t=0;t<145;t++) {
    const owned=foe.worldStop>0 && foe.sourceStopQueues.world.at(-1)?.sourceId===me.id;
    if(owned)stopHeight??=Math.round(foe.y);
    frozen ||= owned;
    const mash=frozen && t%2===phase;
    const keys=t===0 && (drop || manual) ? packet(['AWAKEN']) :
      giveUp && frozen ? packet([]) : ai.input(me,foe,events,map);
    if(keys.pressed.includes('AWAKEN'))cast=t;
    if(me.grounded)states.add(me.state);
    if(mash)attempts++;
    step(keys,mash?[button.key]:[]);
    for(const e of events) {
      if(e.type==='skillStarted' && e.actorId===foe.id)escaped=true;
      if(e.type==='hit' && e.actorId===me.id && e.targetId===foe.id && e.amount>0 &&
          !e.guarded && !e.countered && e.origin?.skillId==null && e.origin?.state)
        hits.push({state:e.origin.state,owned,actor:me.lineId,target:foe.lineId});
      assert.ok(e.type!=='skillStarted' || e.actorId!==me.id);
    }
    if(escaped || hits.at(-1)?.state==='RSI_COMBO_ZZ') break;
  }
  return {hits,attempts,escaped,cast,stopHeight,jab:states.has('RSI_COMBO_Z')};
}

function confirm(r,button,floor) {
  const msg=JSON.stringify(r);
  assert.ok(r.cast>=0 && r.attempts>12 && !r.escaped && r.jab,msg);
  assert.ok(r.hits[0]?.owned,msg);
  assert.equal(r.hits[0].state,'RSI_JUMP_COMBO_'+button,msg);
  assert.equal(r.hits.at(-1).state,'RSI_COMBO_ZZ',msg);
  assert.equal(r.hits.at(-1).actor,floor,msg);
  assert.equal(r.hits.at(-1).target,floor,msg);
}

for(const side of [1,-1]) {
  test('RF drops through the shelf and confirms ZZ before Roll, side '+side,()=>{
    for(const phase of [0,1]) {
      // An awakened core can supply the damage on the first grounded jab.
      confirm(challenge('RF',side,phase),'Z',side===1?1:7);
      assert.ok(challenge('RF',side,phase,0,{giveUp:true}).escaped);
    }
  });

  test('LK holds Awakening until the spring clears the shelf, side '+side,()=>{
    for(const phase of [0,1]) {
      const early=challenge('LK',side,phase,0,{manual:true});
      assert.ok(early.escaped && early.stopHeight<2840,JSON.stringify(early));
      for(let delay=0;delay<=5;delay++) {
        // The final two cases deliberately spend the orb late to isolate
        // the high X recovery. The first four run the full controller.
        const r=challenge('LK',side,phase,delay,{manual:delay>=4});
        confirm(r,delay>=4?'X':'Z',side===1?0:6);
        assert.equal(r.cast,delay===0?1:0);
        assert.ok(r.stopHeight>2840);
        assert.equal(r.hits[1].state,'RSI_COMBO_Z',JSON.stringify(r));
      }
      assert.ok(challenge('LK',side,phase,2,{manual:true,giveUp:true}).escaped);
    }
  });
}
