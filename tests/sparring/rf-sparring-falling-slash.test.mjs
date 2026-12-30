import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,walkingJumpOpening,packet,saveLkBlueSkills} from './rf-sparring-recovery-fixture.mjs';
import {createFallingSlash} from '../../packages/combat-core/rf-sparring-falling-slash.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

for (const job of ['GM','LK']) test('RF catches grounded '+job+' below a shelf before thaw',async()=>{
  const knight=job==='LK';
  const m=knight ? await walkingJumpOpening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,true) :
    await opening('elder-wally-castle-center-stage4',22915,['GM','RF'],1,1,true);
  const {sim,map,advance,match,attacker:rf,defender:opponent}=m;
  if (knight) m.defend=saveLkBlueSkills(m,opponent);
  let events=[],last=[],stopped=false;
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<4100 && match.state.phase==='fight';i++) {
    let attack=m.defend.input(opponent,rf,events,map),reply=m.attack.input(rf,opponent,events,map);
    // Recreate the old run past the lip. Today's GM can interrupt
    // the first climb with dash X and end the match before the freeze.
    if (!knight && opponent.state==='RSI_DASH' && rf.state==='RSI_DASH_JUMP' &&
        rf.y<opponent.y && opponent.wayOfSword.state===0 && attack.pressed.includes('X'))
      attack=packet([opponent.facing>0?'RIGHT':'LEFT'],last);
    events=advance({[opponent.id]:attack,[rf.id]:reply});
    last=attack.held;
    if (events.some(e=>e.type==='worldStop' && e.actorId===rf.id) &&
        opponent.grounded && rf.grounded && rf.y-opponent.y>200 && opponent.state==='RSI_DASH' && opponent.x>rf.x) {
      stopped=true;
      break;
    }
  }
  assert.ok(stopped);
  const initial=sim.snapshot();
  for (const phase of [0,1]) for (const offset of [null,-15,0,15]) {
    sim.restore(initial);
    const self=sim.actor(rf.id),foe=sim.actor(opponent.id),ai=m.policy(self);
    const dodge=sim.skillAvailability(foe.id,0),read=createCommandContacts();
    assert.equal(dodge.skillId,knight?21217:28217);
    foe.x+=offset??0;
    const hits=[],skills=[];
    let e=events,before=last,prior=[],escaped,attempts=0,ice,free,checked=false;
    for (let i=0;i<230;i++) {
      if (!checked && self.state==='RSI_WAIT' && foe.worldStop>.55 && !hits.length) {
        checked=true;
        const take=target=>createFallingSlash().keys(self,target,map,i,[],true);
        assert.deepEqual(take(foe),['RIGHT']);
        for (const change of [{worldStop:.15},{grounded:false},{superArmor:true},{sourceStopQueues:{}}])
          assert.equal(take({...foe,...change}),null);
      }
      const move=offset==null && hits.length ? packet([],prior) : ai.input(self,foe,e,map);
      const held=i%2===phase ? [dodge.key] : [];
      if (held.length) attempts++;
      const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
      if (!frozen && hits.length && !foe.state.startsWith('RSI_DAMAGE_')) free??=i;
      sim.step(1/60,{[self.id]:move,[foe.id]:packet(held,before)},{snapshot:false});
      prior=move.held;
      before=held;
      e=sim.drainEvents();
      for (const event of e) {
        if (event.type==='skillStarted') {
          if (event.actorId===foe.id) escaped=event.skillId;
          else skills.push(event.skillId);
        }
        const command=read(event);
        if (event.type==='hit' && event.actorId===self.id && event.targetId===foe.id &&
            event.amount>0 && !event.guarded && !event.countered) {
          if (!hits.length) ice=frozen;
          hits.push(command);
        }
      }
      if (escaped || hits.includes('RSI_COMBO_ZZXX')) break;
    }
    assert.ok(checked && ice && attempts>40,[job,phase,offset,ice,free,hits].join("/"));
    assert.deepEqual(skills,[]);
    if (offset==null) {
      // Stopping after the frozen hit must allow the very same Dodge.
      assert.equal(escaped,dodge.skillId);
      assert.ok(free!=null);
    } else {
      assert.equal(escaped,undefined);
      assert.equal(free,undefined);
      assert.deepEqual(hits,['RSI_DASH_JUMP_COMBO_Z',
        'RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX']);
    }
  }
});
