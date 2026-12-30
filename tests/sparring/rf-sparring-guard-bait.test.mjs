import assert from 'node:assert/strict';
import test from 'node:test';
import {createGuardBait} from '../../packages/combat-core/rf-sparring-guard-bait.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

const armed=gm=>gm.buffs.some(b=>b.templateId===238);
const burst='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE_MEMO';

test('RF keeps the frozen slash and lets Strong Iron Body expire before attacking again',async()=>{
  const m=await opening('elder-wally-castle-roof-stage4',18709,['GM','RF'],0,1,false);
  const {sim,map,advance,match,attacker:gm,defender:rf}=m;
  let events=[],contact,spent,prior=[];
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<1700;i++) {
    if (spent && armed(gm) && rf.state==='RSI_DASH_JUMP_LANDING' && rf.grounded) break;
    const frozen=gm.worldStop>0 && gm.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    const mp=gm.mp;
    const a=m.attack.input(gm,rf,events,map),b=m.defend.input(rf,gm,events,map);
    events=advance({[gm.id]:a,[rf.id]:b});
    prior=b.held;
    if (frozen && events.some(e=>e.type==='hit' && e.actorId===rf.id && e.targetId===gm.id &&
        e.amount>0 && e.origin?.state==='RSI_DASH_JUMP_COMBO_Z')) contact=i;
    if (contact===i-1 && events.some(e=>e.type==='skillStarted' && e.actorId===gm.id &&
        e.skillId===28218)) spent=mp-gm.mp;
  }
  assert.ok(spent>100 && armed(gm));
  const initial=sim.snapshot(),height=rf.y,reserve=rf.mp;
  const decide=(foe,stage=map)=>createGuardBait().keys(rf,foe,stage,1);
  assert.deepEqual(decide(gm),['LEFT']);
  assert.equal(decide({...gm,buffs:[]}),null);
  assert.equal(decide(gm,{...map,lines:map.lines.filter(line=>line.lineId===rf.lineId)}),null);

  let rush=false,below=false,shelf=false,expired=false,recaught=false;
  for (let i=0;i<485;i++) {
    if (armed(gm)) {
      assert.ok(!expired && rf.mp>=reserve);
      assert.notEqual(gm.state,burst);
      assert.doesNotMatch(rf.state,/^RSI_DAMAGE_/);
      if (gm.skillId===28206 && gm.mp<10) rush=true;
      if (rf.grounded && rf.y<height-100) below=true;
      if (below && rf.grounded && rf.y>height+50) shelf=true;
    } else expired=true;
    events=advance({[gm.id]:m.attack.input(gm,rf,events,map),
      [rf.id]:m.defend.input(rf,gm,events,map)});
    if (!expired) assert.ok(!events.some(e=>e.type==='skillStarted' && e.actorId===rf.id));
    if (expired && events.some(e=>e.type==='hit' && e.actorId===rf.id && e.targetId===gm.id &&
        e.amount>0 && !e.guarded && !e.countered)) {
      recaught=true;
      break;
    }
  }
  assert.ok(rush && below && shelf && expired && recaught);

  // With the same first hit and paid guard, a landing Z really does
  // trigger the counter. The ejection can deal zero damage.
  sim.restore(initial);
  const oldRf=sim.actor(rf.id),oldGm=sim.actor(gm.id);
  let triggered=false,ejected=false;
  for (let i=0;i<26;i++) {
    const held=i===0 ? ['Z'] : [];
    sim.step(1/60,{[oldRf.id]:packet(held,prior)},{snapshot:false});
    sim.drainEvents();
    prior=held;
    if (oldGm.state===burst) triggered=true;
    if (triggered && oldRf.state.startsWith('RSI_DAMAGE_AIR_FLY')) ejected=true;
  }
  assert.ok(triggered && ejected);
});
