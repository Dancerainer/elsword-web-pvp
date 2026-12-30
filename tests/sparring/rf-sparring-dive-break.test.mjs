import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {anticipateGmLoop} from '../../packages/combat-core/rf-sparring-break-timing.mjs';

for (const [stage,seed,reverse,frame,oldPress] of [
  ['sander-garpai-rock-pvp',20812,false,3869,3991],
  ['elder-wally-castle-roof-stage4',18709,true,2847,2904]
]) {
  test('RF breaks the first XX2X hit after Critical Dive on '+stage,async()=>{
    const m=await opening(stage,seed,['GM','RF'],1,1,reverse);
    const {sim,map,advance,match,attacker:rf,defender:gm}=m;
    let events=[],prior=[];
    while (match.state.phase!=='fight') events=advance();
    for (let t=0;t<frame;t++) {
      const x=m.attack.input(rf,gm,events,map),y=m.defend.input(gm,rf,events,map);
      events=advance({[rf.id]:x,[gm.id]:y});
      prior=y.held;
    }
    assert.equal(gm.state,'ESI_SA_SGM_CRITICAL_DIVE_HIT');
    assert.ok(rf.mp>=rf.manaBreak.minimumCharge && rf.mp<rf.manaBreak.minimumCharge+30);
    const before=sim.snapshot(),initial=events,inputs=[];
    let at,paid,cost,first;
    for (let i=0;i<170 && !paid;i++) {
      const x=m.attack.input(rf,gm,events,map),y=m.defend.input(gm,rf,events,map);
      if (first==null && x.pressed.includes('Z')) {
        first=i;
        assert.ok(rf.hitStop>0 && anticipateGmLoop(rf,gm));
        assert.ok(!anticipateGmLoop({...rf,mp:rf.manaBreak.minimumCharge-1},gm));
        assert.ok(!anticipateGmLoop(rf,{...gm,lineId:null}));
      }
      // Keep the original first X even if GM now opts for a jab.
      // All subsequent decisions still come from the two controllers.
      const sword=packet(frame+i===3911 ? ['X'] : y.held,prior);
      prior=sword.held;
      inputs.push(sword);
      events=advance({[rf.id]:x,[gm.id]:sword});
      for (const e of events) {
        if (e.actorId!==rf.id) continue;
        if (e.type==='manaBreakTriggered') {
          assert.equal(gm.state,'ESI_COMBO_SGM_XX_DOWN_X_START');
          at=i;
          cost=e.cost;
        }
        if (e.type==='manaBreakConsumed') paid=i;
      }
    }
    assert.ok(first>0 && paid>at && cost>=100 && cost<112);

    const cut=inputs.findIndex(y=>y.pressed.includes('X'));
    assert.ok(cut>first);
    function replay(delay,{legacy=false,urgent=false,stop=false}={}) {
      sim.restore(before);
      const self=sim.actor(rf.id),foe=sim.actor(gm.id),ai=m.policy(self);
      if (urgent) self.hp=self.hpMax*.20;
      const seq=inputs.slice();
      seq.splice(cut,0,...Array(delay).fill(packet([],[])));
      let ev=initial,previous=[],charge,when;
      for (const [i,y] of seq.entries()) {
        const x=legacy ? packet(frame+i>=oldPress?['Z']:[],previous) : ai.input(self,foe,ev,map);
        if (urgent && !when) assert.ok(x.held.includes('Z'));
        previous=x.held;
        sim.step(1/60,{[self.id]:x,[foe.id]:stop?packet([],[]):y},{snapshot:false});
        ev=sim.drainEvents();
        const hit=ev.find(e=>e.type==='manaBreakTriggered' && e.actorId===self.id);
        if (hit) {
          charge=hit.cost;
          when=i;
          break;
        }
        if (!stop && i===at+delay) break;
      }
      return {when,charge,hp:self.hp};
    }
    for (const delay of [0,1,2,4]) {
      const early=replay(delay),late=replay(delay,{legacy:true});
      assert.equal(early.when,at+delay);
      assert.ok(early.charge>=100 && early.charge<119);
      assert.equal(early.hp,late.hp);
      assert.equal(late.when,undefined);
    }
    assert.equal(replay(0,{stop:true}).when,undefined);
    assert.ok(replay(0,{urgent:true}).when<=at);
  });
}
