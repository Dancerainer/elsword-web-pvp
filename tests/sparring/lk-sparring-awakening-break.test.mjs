import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {arena,packet} from './openers-fixture.mjs';

// Freeze LK on the way down from a normal jump. RF can take the
// pickup with 82X, continue into ZZXX, or let the stop expire.
function run(side,height,wait,mode) {
  const danger=mode==='danger';
  const {sim,map,me:lk,target:rf}=arena('LK',75,300,side,danger?105:240,'RF');
  if (danger) lk.hp=lk.hpMax*.24;
  rf.awakening.orbs=1;
  rf.mp=160;
  const forward=side>0?'LEFT':'RIGHT';
  const ai=createSparringAI('LK',{seed:2016,combatProfile:p=>sim.profileFor(p),
    skillAvailability:i=>sim.skillAvailability(lk.id,i)});
  let previous=[],before=[],events=[],awakening,recovery,first,impact,payment,release;
  let damage=0;
  for (let t=0;t<240;t++) {
    if (lk.state==='RSI_JUMP_DOWN' && lk.y-rf.y<=height) awakening??=t;
    if (rf.state==='RSI_WAIT' && rf.awakening.remaining>0) recovery??=t;
    const k=t-recovery;
    const attack=t===awakening?['AWAKEN']:mode==='pass'?[]:k===0?['UP']:
      k>0 && k<26 ? k===12?['DOWN','X']:k===25?['DOWN',forward]:['DOWN']:
      k===26 || k===32+wait ? ['Z'] : k===48+wait || k===69+wait ? ['X'] : [];
    const live=lk.worldStop>0 || first!=null || impact!=null;
    const choice=live ? ai.input(lk,rf,events,map).held : t===0?['UP']:[];
    // Control starts on damage, leaving both fighters' other inputs intact.
    const held=mode==='late' && lk.worldStop>0 ? [] : choice;
    if (held.includes('Z')) first??=t;
    if (first!=null && !payment && !held.includes('Z')) release??=t;
    if (mode==='pass' && first!=null && !lk.worldStop) {
      assert.ok(release<t);
      assert.equal(lk.manaBreak.charge,0);
      assert.equal(impact,undefined);
      return;
    }
    const mp=lk.mp;
    sim.step(1/60,{ai:packet(held,previous),foe:packet(attack,before)},{snapshot:false});
    previous=held;
    before=attack;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='hit' && e.targetId===lk.id) {
        damage+=e.amount;
        impact??=t;
        if (rf.state==='RSI_COMBO_ZZXX' && mode==='late') return {first,impact,damage};
      }
      if (e.actorId!==lk.id) continue;
      if (e.type==='manaBreakTriggered') payment={cost:e.cost,move:rf.state};
      if (e.type==='manaBreakConsumed') {
        assert.ok(Math.abs(mp-lk.mp-payment.cost)<.1);
        return {first,impact,damage,release,...payment};
      }
    }
  }
  assert.fail('Missing air pickup or freeze expiry');
}

for (const side of [-1,1]) test('LK braces during a close Awakening pickup, side '+side,()=>{
  for (const [height,wait] of [[300,0],[260,3]]) {
    const live=run(side,height,wait,'live');
    const late=run(side,height,wait,'late');
    assert.equal(live.impact,late.impact);
    assert.ok(live.first+30<=live.impact);
    assert.equal(live.move,'RSI_COMBO_ZZX');
    assert.ok(live.cost>=100 && live.cost<=115);
    assert.ok(live.damage<late.damage);
    assert.equal(live.release,undefined);
  }
  const danger=run(side,280,0,'danger');
  assert.equal(danger.release,undefined);
  assert.equal(danger.move,'RSI_COMBO_ZZX');
  run(side,280,0,'pass');
});
