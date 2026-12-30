import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

const center='elder-wally-castle-center-stage4';
const bridge='velder-bridge-hope-stage-pvp';
for (const [stage,seed,reverse,frame,late,move,strike] of [
  [center,22915,false,1908,21,'C','ESI_SI_A_SSK_POWER_BREAK'],
  [center,22915,true,1266,7,'X','ESI_COMBO_XX'],
  [bridge,926119,false,1674,0,'RIGHT','RSI_COMBO_Z']
]) {
  const crossing=stage===bridge;
  test('RF reads GM pressure and breaks on '+strike,async()=>{
    const m=await opening(stage,seed,['GM','RF'],1,1,reverse);
    const {sim,map,advance,match,attacker:rf,defender:gm}=m;
    let events=[];
    while (match.state.phase!=='fight') events=advance();
    for (let i=0;i<frame;i++) {
      events=advance({[rf.id]:m.attack.input(rf,gm,events,map),
        [gm.id]:m.defend.input(gm,rf,events,map)});
    }
    const start=sim.snapshot(),initial=events,inputs=[];
    let at,cost,paid;
    for (let i=0;i<180 && paid==null;i++) {
      const x=m.attack.input(rf,gm,events,map),y=m.defend.input(gm,rf,events,map);
      inputs.push(y);
      events=advance({[rf.id]:x,[gm.id]:y});
      for (const e of events) {
        if (e.actorId!==rf.id) continue;
        if (e.type==='manaBreakTriggered') {
          at=i;
          cost=e.cost;
          assert.equal(gm.state,strike);
        }
        if (e.type==='manaBreakConsumed') paid=i;
      }
    }
    assert.ok(cost>=100 && cost<112 && paid>at);

    // Delay a committed follow-up, keeping the rest of GM's inputs.
    // The later hold in the X strings misses the same affordable hit.
    // On the bridge the original hold covers it but spends more MP.
    const cut=inputs.findIndex(y=>y.pressed.includes(move));
    assert.ok(cut>0);
    function replay(delay,{legacy=false,urgent=false,stop=false}={}) {
      sim.restore(start);
      const self=sim.actor(rf.id),foe=sim.actor(gm.id),ai=m.policy(self);
      if (urgent) self.hp=self.hpMax*.2;
      const seq=inputs.slice();
      seq.splice(cut,0,...Array(delay).fill(packet([],[])));
      let ev=initial,last=[],charge,when,switched=false;
      for (const [i,y] of seq.entries()) {
        const x=legacy ? packet(i>=late?['Z']:[],last) : ai.input(self,foe,ev,map);
        last=x.held;
        if (last.includes('X') && self.state.startsWith('RSI_DAMAGE')) switched=true;
        sim.step(1/60,{[self.id]:x,[foe.id]:stop?packet([],[]):y},{snapshot:false});
        ev=sim.drainEvents();
        const trigger=ev.find(e=>e.type==='manaBreakTriggered' && e.actorId===self.id);
        if (trigger) {
          charge=trigger.cost;
          when=i;
          break;
        }
        if (!stop && i===at+delay) break;
      }
      return {hp:self.hp,when,charge,switched};
    }
    for (const delay of [0,1,2]) {
      const early=replay(delay),old=replay(delay,{legacy:true});
      assert.equal(early.when,at+delay);
      assert.equal(early.hp,old.hp);
      assert.ok(early.charge>=100 && early.charge<116);
      if (crossing) {
        assert.equal(early.when,old.when);
        assert.ok(old.charge-early.charge>60);
      } else assert.equal(old.when,undefined);
    }
    assert.equal(replay(0,{stop:true}).when,undefined);
    if (crossing) {
      const danger=replay(0,{urgent:true});
      assert.equal(danger.switched,false);
      assert.equal(danger.when,at);
      assert.equal(replay(4).charge,replay(4,{legacy:true}).charge);
    }
  });
}
