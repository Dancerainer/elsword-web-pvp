import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {arena,packet} from './openers-fixture.mjs';

// Cover the last actionable part of a screen stop. A summon can miss
// the airborne target entirely. Only count normal strikes made by the
// fighter, and reject a Roll even if it trades with the landing jab.
function drill(job,side) {
  const {sim,map}=arena(job,325,325,side,296,'LK');
  const start=sim.snapshot();
  const ai=createSparringAI(job,{seed:2016,skillAvailability:i=>sim.skillAvailability('ai',i),
    combatProfile:actor=>sim.profileFor(actor)});
  return (gap,lead,{orb=false,manual=false,mp=296,giveUp=false,phase=0,one=false}={})=>{
    sim.restore(start);
    ai.reset();
    const bot=sim.actor('ai'),foe=sim.actor('foe');
    bot.awakening.orbs=orb?1:0;
    bot.mp=mp;
    foe.x=bot.x+side*gap;
    foe.mp=230;
    assert.equal(foe.loadout[0].skillId,21217);
    assert.ok(sim.skillAvailability(foe.id,0).available);
    let prior=[],events=[],frozen=false,stopped=0,attempts=0,first,opening,escaped=false;
    const hits=[],skills=[];
    const step=(input,enemy)=>{
      sim.step(1/60,{ai:input,foe:packet(enemy,prior)},{snapshot:false});
      prior=enemy;
      events=sim.drainEvents();
    };
    for(let t=0;t<lead;t++)step(packet([]),t===0?['UP']:[]);
    assert.ok(!foe.grounded);
    for(let t=0;t<(one?1:195);t++){
      const owned=foe.worldStop>0 && foe.sourceStopQueues.world.at(-1)?.sourceId===bot.id;
      frozen ||= owned;
      const press=manual && !t ? packet([sim.skillAvailability('ai',
        bot.loadout.findIndex(s=>s.skillId===(job==='LK'?21008:24008))).key]) : null;
      const input=press ?? (giveUp && frozen ? packet([]) : ai.input(bot,foe,events,map));
      if(!t)opening=input.held;
      if(owned && !bot.skillId && bot.state==='RSI_WAIT' && !bot.inputLock && first==null) {
        first=input.held;
        stopped=Math.round(foe.worldStop*60);
      }
      const mash=frozen && t%2===phase;
      if(mash)attempts++;
      step(input,mash?['A']:[]);
      for(const e of events) {
        if(e.type==='skillStarted' && e.actorId===foe.id)escaped=true;
        if(e.type==='skillStarted' && e.actorId===bot.id)skills.push(e.skillId);
        if(e.type==='hit' && e.actorId===bot.id && e.targetId===foe.id && e.amount>0 &&
            !e.guarded && !e.countered && e.origin?.skillId==null) {
          // Raven's core can supply the contact on the active jab frame.
          hits.push({name:e.origin?.state??bot.state,owned});
        }
      }
      if(escaped || hits.at(-1)?.name==='RSI_COMBO_ZZ')break;
    }
    return {skills,first,opening,stopped,hits,attempts,escaped,mp:bot.mp};
  };
}

function confirmed(r,skill,spike=false) {
  const msg=JSON.stringify(r);
  assert.ok(r.first?.length && r.hits[0]?.owned && r.attempts>10,msg);
  assert.deepEqual(r.skills,skill?[skill]:[],msg);
  assert.equal(r.escaped,false,msg);
  assert.equal(r.hits[0].name,spike?'RSI_JUMP_COMBO_X':'RSI_DASH_JUMP_COMBO_Z',msg);
  assert.deepEqual(r.hits.slice(-2).map(h=>h.name),['RSI_COMBO_Z','RSI_COMBO_ZZ'],msg);
  // Only the manual sword test forces a cast that spends the break reserve.
  if(skill!==21008)assert.ok(r.mp>=100,msg);
}

for(const side of [1,-1]) {
  test('RF takes a falling jump during Awakening before Roll on side '+side,()=>{
    const run=drill('RF',side);
    for(const gap of [340,395,435])for(const phase of [0,1]) {
      const result=run(gap,35,{orb:true,phase});
      assert.deepEqual(result.opening,['AWAKEN']);
      confirmed(result,null);
    }
  });
  test('RF chooses Arc Enemy with enough MP and converts before Roll on side '+side,()=>{
    const run=drill('RF',side);
    for(const [gap,lead] of [[275,12],[330,22],[370,34]])for(const phase of [0,1]){
      const result=run(gap,lead,{phase});
      assert.deepEqual(result.opening,['W']);
      assert.equal(result.stopped,21);
      confirmed(result,24008);
    }
    for(const [gap,mp] of [[330,170],[710,296]])assert.ok(!run(gap,15,{mp,one:true}).opening.includes('W'));
    assert.equal(run(330,22,{giveUp:true}).escaped,true);
  });
  test('RF spikes a nearby jump after a manual summon on side '+side,()=>{
    const run=drill('RF',side);
    for(const [gap,lead] of [[95,8],[200,16],[230,22]])for(const phase of [0,1])
      confirmed(run(gap,lead,{manual:true,phase}),24008,true);
  });
  test('LK closes the last gap when Armageddon Blade misses a jump on side '+side,()=>{
    const run=drill('LK',side);
    for(const [gap,lead] of [[225,10],[265,22],[330,28]])for(const phase of [0,1]){
      const result=run(gap,lead,{manual:true,phase});
      assert.equal(result.stopped,19);
      confirmed(result,21008);
    }
    assert.ok(run(265,22,{manual:true,giveUp:true}).escaped);
  });
}
