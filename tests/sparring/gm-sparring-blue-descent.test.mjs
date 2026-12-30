import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createGmBlueDescent} from '../../packages/combat-core/gm-sparring-blue-descent.mjs';

for (const walk of [false,true]) {
  test('GM drops into Gale pressure on a '+(walk?'walking':'stationary')+' target',async()=>{
    const {attack,attacker:gm,defender:rf,advance,map,sim,match}=
      await opening('elder-wally-castle-center-stage4',675307,['GM','RF'],0,1,true);
    const escape=sim.skillAvailability(rf.id,6);
    assert.equal(escape.skillId,24217);
    const hits=[];
    let prev=[],events=[],cleared=false,continued=false,pressed=false,cut=false;
    for (let frame=0;frame<1900 && (!continued || gm.wayOfSword.state!==2);) {
      if (match.state.phase!=='fight') {events=advance();continue;}
      const x=attack.input(gm,rf,events,map);
      if (!hits.length && x.held.includes('X') && x.held.includes('DOWN')) {
        cut=true;
        const run=(scene,foe)=>createGmBlueDescent().keys(gm,foe,scene,frame,[],['RIGHT']);
        assert.deepEqual(run(map,rf),['DOWN','X']);
        assert.equal(run({...map,lines:[]},rf),null);
        assert.equal(run({...map,bounds:{}},rf),null);
        assert.equal(run(map,{...rf,superArmor:true}),null);
        if (walk) assert.ok(rf.vx>0);
      }
      const held=hits.length ? (frame%2===Number(walk)?[escape.key]:[]) :
        walk && frame>=166 ? ['RIGHT'] : [];
      if (held.includes(escape.key) && rf.mp>=escape.mpCost) pressed=true;
      const kd=rf.knockdown.now;
      events=advance({[gm.id]:x,[rf.id]:packet(held,prev)});
      prev=held;
      for (const e of events) {
        assert.notEqual(e.type,'skillStarted');
        if (e.type!=='hit' || e.actorId!==gm.id || e.targetId!==rf.id || e.amount<=0) continue;
        assert.ok(!e.guarded && !e.countered);
        hits.push(e.origin?.state);
        assert.ok(gm.wayOfSword.point>0);
        if (e.origin?.state==='RSI_JUMP_COMBO_X' && kd>0 && rf.knockdown.now===0) cleared=true;
        if (cleared && e.origin?.state==='RSI_COMBO_Z') continued=true;
      }
      frame++;
    }
    assert.deepEqual(hits.slice(0,3),['RSI_DASH_JUMP_COMBO_X','RSI_COMBO_X','RSI_COMBO_Z']);
    assert.equal(gm.wayOfSword.state,2);
    assert.ok(cut && pressed && continued,JSON.stringify({cut,pressed,continued,hits}));
  });
}
