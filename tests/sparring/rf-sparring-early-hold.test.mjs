import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet,replayFallingTap} from './rf-sparring-recovery-fixture.mjs';
import {anticipateGmLoop,keepRfClashHold} from '../../packages/combat-core/rf-sparring-break-timing.mjs';

for (const knight of [true,false]) {
  const pick=knight ? 'opposing jump slashes' : 'a rising Gale pursuit';
  const strike=knight ? 'RSI_DASH_COMBO_X' : 'ESI_DASH_COMBO_SSK_ZZ';
  test('RF starts the hold on '+pick+' and breaks before another hit',async()=>{
    const m=await opening('elder-wally-castle-roof-stage4',knight?18008:18709,
      knight?['RF','LK']:['GM','RF'],knight?0:1,1,knight);
    const {sim,map,attack,defend,match,advance,attacker:rf,defender:foe}=m;
    const tap=replayFallingTap();
    let events=[],prior=[];
    while (match.state.phase!=='fight') events=advance();
    for (let i=0;i<(knight?1504:5293);i++) {
      const x=tap(rf,foe,attack.input(rf,foe,events,map)),y=defend.input(foe,rf,events,map);
      events=advance({[rf.id]:x,[foe.id]:y});
      prior=x.held;
    }
    if (knight) {
      assert.deepEqual(prior,['Z']);
      assert.ok(keepRfClashHold(rf,foe));
      assert.ok(!keepRfClashHold(rf,{...foe,vy:400}));
    } else {
      assert.ok(anticipateGmLoop(rf,foe));
      assert.ok(!anticipateGmLoop(rf,{...foe,wayOfSword:{state:1}}));
      assert.ok(!anticipateGmLoop(rf,{...foe,lastTouchLineId:null}));
    }

    const start=sim.snapshot(),inputs=[];
    let paid=false,cost;
    for (let i=0;i<160 && !paid;i++) {
      const x=attack.input(rf,foe,events,map),y=defend.input(foe,rf,events,map);
      inputs.push(y);
      if (cost==null) assert.deepEqual(x.held,['Z']);
      events=advance({[rf.id]:x,[foe.id]:y});
      for (const e of events) {
        if (e.actorId!==rf.id) continue;
        if (e.type==='manaBreakTriggered') {
          cost=e.cost;
          assert.equal(foe.state,strike);
        }
        if (e.type==='manaBreakConsumed') paid=true;
      }
    }
    assert.ok(paid && cost>=100 && cost<=111);

    // Delay the last jab or the approach to the dash string. The
    // original hold would still be below the threshold on that hit.
    const move=knight ? inputs.findLastIndex(k=>k.pressed.includes('Z')) :
      inputs.findIndex(k=>k.held.length===1 && k.pressed.some(p=>p==='LEFT' || p==='RIGHT'));
    assert.ok(move>0);
    let original;
    for (const delay of [0,1,2]) {
      const seq=inputs.slice();
      seq.splice(move,0,...Array(delay).fill(packet([],[])));
      for (const early of [true,false]) {
        sim.restore(start);
        const self=sim.actor(rf.id),enemy=sim.actor(foe.id);
        let last=prior,contact=false;
        for (const [i,sword] of seq.entries()) {
          const held=early || i>=(knight?4:9) ? ['Z'] : [];
          sim.step(1/60,{[self.id]:packet(held,last),[enemy.id]:sword},{snapshot:false});
          last=held;
          const ev=sim.drainEvents();
          if (!ev.some(e=>e.type==='hit' && e.targetId===self.id && e.amount>0 && enemy.state===strike)) continue;
          const trigger=ev.find(e=>e.type==='manaBreakTriggered' && e.actorId===self.id);
          original??=i;
          assert.equal(i,original+delay);
          assert.equal(Boolean(trigger),early);
          if (early) assert.ok(trigger.cost>=100 && trigger.cost<115);
          contact=true;
          break;
        }
        assert.ok(contact);
      }
    }
  });
}
