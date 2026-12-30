import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createLkBlueDescent} from '../../packages/combat-core/lk-sparring-blue-descent.mjs';

for (const [slot,skill] of [[6,24217],[0,24010]]) {
  test('LK lands facing Raven and reaches Vitality under pressure from skill '+skill,async()=>{
    const {attack,attacker:lk,defender:rf,advance,map,sim,match}=
      await opening('elder-wally-castle-center-stage4',675301+slot,['LK','RF'],0,1,true);
    const button=sim.skillAvailability(rf.id,slot);
    assert.equal(button.skillId,skill);
    let previous=[],events=[],frame=0,eligible=false,attempts=0,reset=false,follow=false;
    const hits=[];
    while (frame<1250 && match.state.phase!=='result' && match.state.phase!=='slow') {
      if (match.state.phase!=='fight') {events=advance();continue;}
      const input=attack.input(lk,rf,events,map);
      if (!eligible && !lk.grounded && lk.state==='RSI_JUMP_DOWN' && lk.y-rf.y>=240 &&
          lk.y-rf.y<=280 && input.held.includes('DOWN')) {
        const keys=(patch={},stage=map)=>createLkBlueDescent().keys(lk,{...rf,...patch},stage,frame,[],[]);
        assert.ok(keys()?.includes('DOWN'));
        for (const change of [{grounded:false},{state:'RSI_DASH'},{mp:rf.mpMax},
          {worldStop:.5},{superArmor:true},{invincible:true},{lineId:null},{z:rf.z+100}])
          assert.equal(keys(change),null);
        assert.equal(keys({},{lines:[]}),null);
        eligible=true;
      }
      const held=hits.length && frame%2===(slot===6?1:0)?[button.key]:[];
      if (held.length && rf.mp>=100) attempts++;
      const before=rf.knockdown.now;
      events=advance({[lk.id]:input,[rf.id]:packet(held,previous)});
      previous=held;
      for(const event of events) {
        assert.ok(event.type!=='skillStarted' || event.actorId!==rf.id);
        if (event.type!=='hit' || event.actorId!==lk.id || event.targetId!==rf.id ||
            event.amount<=0 || event.origin?.kind!=='character') continue;
        assert.ok(!event.guarded && !event.countered);
        const state=event.origin.state;
        if (!hits.length) {
          assert.ok(eligible && frame<220);
          assert.equal(state,'RSI_COMBO_X');
          assert.ok(lk.grounded && lk.lineId===rf.lineId && (rf.x-lk.x)*lk.facing>0);
          assert.ok(lk.wayOfSword.point>0 && lk.wayOfSword.state===1);
        }
        hits.push(state);
        if (state==='RSI_JUMP_COMBO_X' && before>0 && rf.knockdown.now===0) reset=true;
        if (reset && state==='RSI_COMBO_Z') follow=true;
      }
      if (lk.wayOfSword.state===2) break;
      frame++;
    }
    assert.equal(lk.wayOfSword.state,2);
    assert.ok(follow && attempts>10);
  });
}
