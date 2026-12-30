import test from 'node:test';
import assert from 'node:assert/strict';
import {opening} from './rf-sparring-recovery-fixture.mjs';
import {createSwordLakeDrop} from '../../packages/combat-core/gm-sparring-lake-drop.mjs';

// Place both fighters on the original lake paths. Identical screen X
// coordinates do not imply that the lower path is directly underneath.
function place(sim,map,actor,id,x) {
  const {start,end}=map.lines.find(line=>line.lineId===id);
  const u=(x-start[0])/(end[0]-start[0]);
  assert.ok(u>=0 && u<=1);
  const [,y,z]=start.map((v,i)=>v+u*(end[i]-v));
  Object.assign(actor,{x,y,z,lineId:id,lastTouchLineId:id,grounded:true});
  sim.enter(actor,'RSI_WAIT','lake split');
}

for (const profession of ['GM','LK']) {
  test(profession+' leaves the split lake path and contests RF on the lower lane',async()=>{
    const {sim,attacker,defender,advance,match,map,policy}=
      await opening('besma-besma-lake-pvpmap',92538,[profession,'RF'],0,1,true);
    while (match.state.phase!=='fight') advance();
    const start=sim.snapshot();
    for (const [x,lower] of [[2780,39],[2886,40],[2840,40],[2710,39]]) {
      sim.restore(start);
      const sword=sim.actor(attacker.id),raven=sim.actor(defender.id);
      const ai=policy(sword),opponent=policy(raven);
      place(sim,map,sword,16,x);
      place(sim,map,raven,lower,x);
      assert.ok(Math.abs(sword.z-raven.z)>145);
      const clear=createSwordLakeDrop();
      for (let i=0;i<12;i++) {
        const aligned={...raven,z:sword.z};
        assert.equal(clear.keys(sword,aligned,map,i,i%2?[]:['DOWN']),null);
      }
      let events=sim.drainEvents(),attempts=0,descended=false,contact;
      for (let frame=0;frame<220;frame++) {
        const a=ai.input(sword,raven,events,map),b=opponent.input(raven,sword,events,map);
        if (sword.grounded && sword.y>500 && a.held.includes('DOWN')) attempts++;
        if (sword.y<460) descended=true;
        sim.step(1/60,{[sword.id]:a,[raven.id]:b},{snapshot:false});
        events=sim.drainEvents();
        contact=events.find(e=>e.type==='hit' && e.amount>0 && e.actorId!==e.targetId);
        if (contact) break;
      }
      const msg=JSON.stringify({profession,x,lower,attempts,descended});
      assert.ok(attempts<=3 && descended && contact,msg);
      if (lower===40) assert.equal(contact.actorId,sword.id,msg);
    }
  });
}
