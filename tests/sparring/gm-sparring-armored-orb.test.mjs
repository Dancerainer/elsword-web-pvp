import test from 'node:test';
import assert from 'node:assert/strict';
import {opening} from './rf-sparring-recovery-fixture.mjs';
import {gmSetup} from './gm-sparring-setup.mjs';

for (const seed of [1904919487,934120307]) {
  test('GM keeps her orb when the armored landing overlaps a funded Shadow Step for '+seed,async()=>{
    const f=await opening('elder-wally-castle-center-stage4',seed,['GM','RF'],0,2875,false,gmSetup(seed));
    const {attacker:gm,defender:rf,attack,defend,advance,map}=f;
    const orb=gm.awakening.orbs,start=gm.hp;
    assert.equal(gm.state,'RSI_JUMP_LANDING');
    assert.ok(orb>0);
    let events=f.events,armored=false,escaped=false,first,linked;
    for (let t=0;t<450;t++) {
      const p=attack.input(gm,rf,events,map),q=defend.input(rf,gm,events,map);
      if (t===1) {
        assert.ok(armored && gm.buffs.some(b=>b.templateId===238));
        assert.equal(rf.state,'RSI_JUMP_LANDING');
        assert.deepEqual(p.held,['RIGHT']);
      }
      events=advance({[gm.id]:p,[rf.id]:q});
      for (const e of events) {
        if (e.type==='skillStarted') {
          if (e.actorId===gm.id) {
            assert.equal(t,0);
            assert.equal(e.skillId,28218);
            armored=true;
          } else if (e.skillId===24217) escaped=true;
        }
        if (e.type==='hit' && e.amount>0) {
          assert.equal(e.actorId,gm.id);
          first??=t;
          if (first<t && gm.state==='RSI_COMBO_Z') linked=t;
        }
      }
      assert.equal(gm.awakening.orbs,orb);
      assert.equal(gm.hp,start);
    }
    assert.ok(armored && escaped && first<linked);
  });
}
