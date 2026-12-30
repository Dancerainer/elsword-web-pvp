import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

const lift='RSI_COMBO_ZZXX',spike='RSI_JUMP_COMBO_X';
const route=[spike,'RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX',lift,spike];

for (const reverse of [false,true]) {
  test('RF keeps the second lift together near the rising step, reverse '+reverse,async()=>{
    const m=await opening('elder-wally-castle-roof-stage4',18709,['GM','RF'],1,1,reverse);
    const {sim,map,advance,match,attacker:rf,defender:gm}=m;
    let events=[],lifts=0;
    while (match.state.phase!=='fight') events=advance();
    for (let i=0;i<380 && lifts<2;i++) {
      events=advance({[rf.id]:m.attack.input(rf,gm,events,map),
        [gm.id]:m.defend.input(gm,rf,events,map)});
      if (events.some(e=>e.type==='hit' && e.targetId===gm.id && e.origin?.state===lift && e.amount>0))
        lifts++;
    }
    assert.equal(lifts,2);
    assert.equal(gm.state,'RSI_DAMAGE_AIR_UP');
    const initial=sim.snapshot(),base=rf.lineId;
    for (const phase of [0,1]) for (const shift of [null,0,20]) {
      // Replay the same launch with a funded Dodge. In the control
      // RF stops after the two landing jabs and Dodge must start.
      sim.restore(initial);
      const self=sim.actor(rf.id),foe=sim.actor(gm.id),controller=m.policy(self);
      const control=shift==null;
      self.x+=(shift??0)*self.facing;
      foe.x+=(shift??0)*self.facing;
      foe.mp=220;
      const dodge=sim.skillAvailability(foe.id,0);
      assert.equal(dodge.skillId,28217);
      const hits=[];
      let e=events,prior=[],before=[],tries=0,escape,landing,reset=false;
      for (let i=0;i<180;i++) {
        const keys=control && hits.length>=3 ? packet([],prior) : controller.input(self,foe,e,map);
        const defense=i%2===phase ? [dodge.key] : [];
        if (defense.length) tries++;
        if (self.state==='RSI_JUMP_LANDING') landing??=self.lineId;
        if (hits.length===1 && foe.knockdown.now===0) reset=true;
        if (!control) {
          assert.match(foe.state,/^RSI_DAMAGE_/);
          assert.doesNotMatch(foe.state,/DOWN_LANDING|STANDUP/);
        }
        sim.step(1/60,{[self.id]:keys,[foe.id]:packet(defense,before)},{snapshot:false});
        prior=keys.held;
        before=defense;
        e=sim.drainEvents();
        for (const event of e) {
          if (event.type==='skillStarted') {
            assert.equal(event.actorId,foe.id);
            escape=event.skillId;
          }
          if (event.type==='hit' && event.actorId===self.id && event.targetId===foe.id &&
              event.amount>0 && !event.guarded && !event.countered) hits.push(self.state);
        }
        if (escape || hits.length===route.length) break;
      }
      assert.ok(tries>30 && reset && landing!=null);
      assert.equal(landing===base,reverse);
      if (control) assert.equal(escape,dodge.skillId);
      else {
        assert.equal(escape,undefined);
        assert.deepEqual(hits,route);
      }
    }
  });
}
