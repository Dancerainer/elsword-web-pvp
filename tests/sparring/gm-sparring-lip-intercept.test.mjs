import assert from 'node:assert/strict';
import test from 'node:test';
import {gmBlueReturn} from '../../packages/combat-core/gm-sparring-blue-return.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

for (const upper of [false,true]) {
  const route=upper?'intercepts a rising dash jump':'punishes a dash slash from below';
  test('GM '+route+' and banks Gale through the knockdown cut',async()=>{
    const {map,sim,attack,defend,match,advance,attacker:gm,defender:rf,policy}=
      await opening('elder-wally-castle-center-stage4',22915,['GM','RF'],0,1,upper);
    let events=[],previous=[],prior=[],first,checked=false;
    for (let tick=0;tick<600 && !first;tick++) {
      if (match.state.phase!=='fight') {events=advance();continue;}
      const x=attack.input(gm,rf,events,map),y=defend.input(rf,gm,events,map);
      if (x.pressed.includes('X') && gm.wayOfSword.state===0) {
        const held=upper?[gm.facing>0?'RIGHT':'LEFT']:[];
        assert.deepEqual(gmBlueReturn(gm,rf,map,previous,held),x.held);
        assert.equal(gmBlueReturn(gm,{...rf,superArmor:true},map,previous,held),null);
        assert.equal(gmBlueReturn(gm,{...rf,x:rf.x+gm.facing*250},map,previous,held),null);
        assert.equal(gmBlueReturn(gm,rf,{lines:[]},previous,held),null);
        assert.equal(gmBlueReturn(gm,rf,map,previous,['AWAKEN']),null);
        checked=true;
      }
      previous=x.held;
      prior=y.held;
      events=advance({[gm.id]:x,[rf.id]:y});
      first=events.find(e=>e.type==='hit' && e.amount>0);
    }
    assert.ok(checked);
    assert.equal(first?.actorId,gm.id);
    assert.equal(first.origin.state,upper?'RSI_DASH_COMBO_X':'RSI_DASH_JUMP_COMBO_X');
    assert.ok(gm.wayOfSword.point>1000);
    rf.mp=220;
    const start=sim.snapshot();
    for (const phase of [0,1]) for (const stop of [true,false]) {
      sim.restore(start);
      const self=sim.actor(gm.id),foe=sim.actor(rf.id),ai=policy(self);
      const escape=sim.skillAvailability(foe.id,6);
      assert.equal(escape.skillId,24217);
      let prev=prior,ev=events,escaped=false,peak=0,after=Infinity,finish=false;
      const attacks=[];
      for (let n=0;n<320 && !escaped && !finish;n++) {
        const x=stop?packet([],[]):ai.input(self,foe,ev,map);
        const keys=n%2===phase?[escape.key]:[];
        peak=Math.max(peak,foe.knockdown.now);
        sim.step(1/60,{[self.id]:x,[foe.id]:packet(keys,prev)},{snapshot:false});
        prev=keys;
        ev=sim.drainEvents();
        for (const e of ev) {
          if (e.type==='skillStarted') {
            assert.equal(e.actorId,foe.id);
            escaped=true;
          }
          if (e.type!=='hit' || e.amount<=0 || e.actorId!==self.id) continue;
          const state=e.origin?.state;
          attacks.push(state);
          if (state==='ESI_COMBO_SGM_ZZZX') after=foe.knockdown.now;
          if (after<peak && state===(upper?'RSI_COMBO_Z':'RSI_JUMP_COMBO_X')) finish=true;
        }
      }
      const msg=JSON.stringify({phase,stop,escaped,peak,after,attacks,finish});
      if (stop) {assert.ok(escaped,msg);continue;}
      assert.ok(!escaped && finish && peak-after>=30 && self.wayOfSword.point>1000,msg);
      if (!upper) {
        assert.equal(attacks.filter(a=>a==='RSI_COMBO_X').length,2,msg);
        assert.equal(foe.knockdown.now,0,msg);
      }
    }
  });
}
