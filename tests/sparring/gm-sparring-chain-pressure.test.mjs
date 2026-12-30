import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createGmChainPressure} from '../../packages/combat-core/gm-sparring-chain-pressure.mjs';

test('GM sweeps into a free wall jab after moving onto the upper shelf',async()=>{
  const {map,attack,defend,advance,match,sim,attacker:gm,defender:rf}=
    await opening('elder-wally-castle-roof-stage4',18709,['GM','RF'],0,1,true);
  let events=[],previous=[],other=[],before,prior,lastAttack;
  const attacks=[];
  while (match.state.phase!=='fight') events=advance();
  for (let t=0;t<4500 && match.state.phase==='fight' && attacks.length<96;t++) {
    const x=attack.input(gm,rf,events,map),y=defend.input(rf,gm,events,map);
    if (!before && gm.state==='ESI_COMBO_ZZZ' && x.pressed.includes('X')) {
      const forward=[gm.facing>0?'RIGHT':'LEFT'];
      const choose=(self=gm,target=rf,stage=map,held=forward,hits=events)=>
        createGmChainPressure().keys(self,target,stage,t,previous,held,hits);
      if (choose()) {
        assert.equal(choose(gm,rf,{lines:map.lines}),null);
        assert.equal(choose(gm,{...rf,superArmor:true}),null);
        assert.equal(choose(gm,{...rf,knockdown:{...rf.knockdown,now:15}}),null);
        assert.equal(choose({...gm,wayOfSword:{state:-1}}),null);
        assert.equal(choose(gm,rf,map,['AWAKEN']),null);
        assert.equal(choose(gm,rf,map,forward,[]),null);
        before=sim.snapshot();
        prior=other;
        lastAttack=previous;
      }
    }
    if (before) attacks.push(x);
    previous=x.held;
    other=y.held;
    events=advance({[gm.id]:x,[rf.id]:y});
  }
  assert.ok(before);
  // Stop after the third Z or the sweep to prove the escape is available.
  // Replay both press timings at a few contact distances.
  for (const dx of [-15,0,15]) for (const phase of [0,1]) for (const limit of [0,1,2]) {
    sim.restore(before);
    const self=sim.actor(gm.id),foe=sim.actor(rf.id);
    foe.mp=220;
    foe.x+=dx;
    const slot=sim.skillAvailability(foe.id,0);
    assert.equal(slot.skillId,24010);
    const initial=foe.knockdown.now,mp=self.mp,hits=[];
    let prev=prior,last=lastAttack,escaped=false,after;
    for (const [n,x] of attacks.entries()) {
      const held=n%2===phase?[slot.key]:[];
      const action=hits.length>=limit?packet([],last):x;
      sim.step(1/60,{[self.id]:action,[foe.id]:packet(held,prev)},{snapshot:false});
      last=action.held;
      prev=held;
      for (const e of sim.drainEvents()) {
        if (e.type==='skillStarted') {
          assert.equal(e.actorId,foe.id);
          escaped=true;
        }
        if (e.type!=='hit' || e.actorId!==self.id || e.targetId!==foe.id ||
            e.amount<=0 || e.guarded || e.countered) continue;
        hits.push(e.origin?.state);
        if (hits.length===1) after=foe.knockdown.now;
      }
      if (escaped || hits.length>=2) break;
    }
    if (limit<2) {
      assert.equal(hits.length,limit);
      assert.ok(escaped);
      continue;
    }
    assert.equal(escaped,false);
    assert.deepEqual(hits,['ESI_COMBO_SGM_ZZZX','RSI_COMBO_Z']);
    assert.ok(initial-after>=30 && self.mp>mp);
    assert.ok(foe.grounded && self.lineId===foe.lineId);
  }
});
