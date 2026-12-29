import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {fixture,packet} from './openers-fixture.mjs';

// The center deck ends above a narrow ledge and a second drop. Walking
// through the top too early misses the 480-unit deck entirely.
const upper=await fixture('elder-wally-castle-center-stage4',4);
for (const [job,foe,escape,distances] of [
  ['LK','RF',24217,[128,175,200]],
  ['LK','LK',21217,[130,175,200]],
  ['GM','LK',21217,[150,200,258,260,325,350]],
]) test(job+' converts the step against repeated '+(foe==='RF'?'Shadow Step':'Roll'),()=>{
  const {sim,map,target}=upper(job,85,1325,1,0,foe);
  target.mp=280;
  const start=sim.snapshot();
  const ai=createSparringAI(job,{seed:2016,skillAvailability:i=>sim.skillAvailability('ai',i),
    combatProfile:p=>sim.profileFor(p)});
  function trial(room,side,phase,withdraw=false) {
    sim.restore(start);
    ai.reset();
    const [a,b]=sim.state.actors;
    a.facing=side;
    b.facing=-side;
    b.x=(1500-room)*side;
    a.x=b.x-85*side;
    const slot=sim.skillAvailability(b.id,b.loadout.findIndex(entry=>entry?.skillId===escape));
    assert.ok(slot.available);
    let events=[],last=[],previous=[],attempts=0,first=false,third=false,cut=false;
    const lower=side>0?5:6,follow=[],bridge=[];
    for(let frame=0;frame<220;frame++){
      const input=ai.input(a,b,events,map);
      const attack=withdraw&&third?packet([],last):input;
      const mash=first&&frame%2===phase?[slot.key]:[];
      attempts+=mash.length;
      sim.step(1/60,{ai:attack,foe:packet(mash,previous)},{snapshot:false});
      last=attack.held;
      previous=mash;
      events=sim.drainEvents();
      for(const e of events) {
        if(e.type==='skillStarted') {
          assert.equal(e.actorId,b.id);
          assert.equal(e.skillId,escape);
          return 'escaped';
        }
        if(e.type!=='hit'||e.actorId!==a.id||!(e.amount>0)||!e.origin?.state)continue;
        first=true;
        if(e.origin.state.endsWith('_COMBO_ZZZ'))third=true;
        if(third&&e.origin.state==='RSI_JUMP_COMBO_X')cut=true;
        if(a.lineId===lower)follow.push(e.origin.state);
        else if(e.origin.state==='RSI_DASH_COMBO_Z' || e.origin.state==='RSI_JUMP_COMBO_Z')
          bridge.push(e.origin.state);
      }
      if(follow.length>=2) {
        assert.ok(attempts>20);
        if(room===128) {
          // The third blade misses Raven. Dash Z must reach the fall first.
          assert.equal(third,false);
          assert.deepEqual(bridge,['RSI_DASH_COMBO_Z','RSI_JUMP_COMBO_Z']);
        } else assert.ok(third);
        if(room>=150 && room<=200)assert.ok(cut);
        assert.equal(follow[0],room===130?'RSI_DASH_COMBO_Z':'RSI_COMBO_Z');
        return 'caught';
      }
    }
    return 'timeout';
  }
  assert.equal(trial(175,1,0,true),'escaped');
  for(const room of distances)for(const side of [-1,1])for(const phase of [0,1])
    assert.equal(trial(room,side,phase),'caught',JSON.stringify({room,side,phase}));
});
