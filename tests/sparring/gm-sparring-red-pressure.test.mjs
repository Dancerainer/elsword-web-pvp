import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {gmRedPressure} from '../../packages/combat-core/gm-sparring-red-pressure.mjs';

test('GM carries post-Gale jabs downstairs and attacks into Annihilation',async()=>{
  const {map,sim,attack,defend,attacker:gm,defender:rf,match,advance}=
    await opening('sander-garpai-rock-pvp',20812,['GM','RF'],0,1,false);
  let events=[],prev=[],other=[],before,prior,blue=false,redHit,paid=false;
  const inputs=[];
  while (match.state.phase!=='fight') events=advance();
  for (let t=0;t<5400 && match.state.phase==='fight' && !redHit;t++) {
    const x=attack.input(gm,rf,events,map),y=defend.input(rf,gm,events,map);
    const mode=gm.wayOfSword.state;
    if (mode===2) blue=true;
    if (!before && blue && mode===-1 && gm.state==='RSI_WAIT') {
      const tryStep=(foe=rf,stage=map,held=['X'],seekRed=true)=>
        gmRedPressure(gm,foe,stage,t,prev,held,events,seekRed);
      const step=tryStep();
      if (step) {
        assert.deepEqual(x.held,step);
        assert.equal(tryStep(rf,map,['X'],false),null);
        assert.equal(tryStep(rf,map,['AWAKEN']),null);
        assert.equal(tryStep({...rf,superArmor:true}),null);
        assert.equal(tryStep({...rf,knockdown:{...rf.knockdown,now:90}}),null);
        assert.equal(tryStep({...rf,state:'RSI_WAIT'}),null);
        assert.equal(tryStep(rf,{lines:map.lines.filter(l=>l.lineId===gm.lineId)}),null);
        before=sim.snapshot();
        prior=other;
      }
    }
    if (before && inputs.length<85) inputs.push(x);
    prev=x.held;
    other=y.held;
    events=advance({[gm.id]:x,[rf.id]:y});
    if (!before) continue;
    if (events.some(e=>e.type==='manaBreakTriggered' && e.actorId===rf.id && e.cost>=100))
      paid=true;
    if (mode===-1 && gm.wayOfSword.state===-2)
      redHit=events.find(e=>e.type==='hit' && e.actorId===gm.id && e.targetId===rf.id &&
        e.amount>0 && !e.guarded && !e.countered);
  }
  assert.ok(before && paid && redHit);
  assert.equal(redHit.origin.state,'ESI_SI_A_EL_RUSHING_SWORD');
  assert.ok(gm.mp>=gm.manaBreak.minimumCharge);

  // Replay the actual attack against every equipped skill. An idle
  // control must let the skill through while the charged hit wears off.
  for (let slot=0;slot<8;slot++) for (const phase of [0,1])
    for (const offset of slot===6?[-8,0,8]:[0]) for (const stop of [true,false]) {
      sim.restore(before);
      const self=sim.actor(gm.id),foe=sim.actor(rf.id);
      self.x+=offset;
      foe.x+=offset;
      foe.mp=260;
      const key=sim.skillAvailability(foe.id,slot).key;
      assert.ok(key);
      const hits=[],kd=[],levels=[];
      const start=self.wayOfSword.point;
      let previous=prior,escaped=false;
      for (const [n,attack] of inputs.entries()) {
        const held=n%2===phase?[key]:[];
        sim.step(1/60,{[self.id]:stop?packet([],[]):attack,
          [foe.id]:packet(held,previous)},{snapshot:false});
        previous=held;
        for (const e of sim.drainEvents()) {
          if (e.type==='skillStarted') {
            assert.equal(e.actorId,foe.id);
            escaped=true;
          }
          if (e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
              e.amount>0 && !e.guarded && !e.countered) {
            hits.push(e.origin?.state);
            kd.push(foe.knockdown.now);
            levels.push(self.y);
          }
        }
        if (escaped || hits.length>=4) break;
      }
      const msg=JSON.stringify({slot,phase,offset,stop,escaped,hits,kd,levels});
      if (stop) {assert.ok(escaped,msg);continue;}
      assert.equal(escaped,false,msg);
      assert.deepEqual(hits,['RSI_COMBO_Z','ESI_COMBO_ZZ','RSI_JUMP_COMBO_X','RSI_COMBO_Z'],msg);
      assert.ok(kd[1]-kd[2]>=30 && levels[0]-levels[3]>=220,msg);
      assert.ok(self.wayOfSword.point<start-300,msg);
    }
});
