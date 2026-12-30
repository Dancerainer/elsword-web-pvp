import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet,replayVerticalRefill} from './rf-sparring-recovery-fixture.mjs';
import {createFallingSlash} from '../../packages/combat-core/rf-sparring-falling-slash.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

for (const job of ['GM','LK']) test('RF drops through a shelf to catch a retreating '+job,async()=>{
  const knight=job==='LK';
  const {map,sim,match,advance,attacker:rf,defender:foe,attack,defend,policy}=
    await opening('sander-garpai-rock-pvp',knight?20111:20812,knight?['RF','LK']:['GM','RF'],knight?0:1,1,!knight);
  const replay=replayVerticalRefill();
  let events=[],prior=[],frame=0;
  while (match.state.phase!=='fight') events=advance();
  for (;frame<6000 && match.state.phase==='fight';frame++) {
    const x=attack.input(rf,foe,events,map),y=defend.input(foe,rf,events,map);
    events=advance({[rf.id]:knight?replay(rf,foe,events,x):x,[foe.id]:y});
    prior=y.held;
    if (rf.grounded && foe.grounded && rf.y-foe.y>220 && foe.facing===rf.facing &&
        events.some(e=>e.type==='worldStop' && e.actorId===rf.id)) break;
  }
  // The cast announces worldStop before its target timer can start.
  // Check the active timer on contact, after the freeze has propagated.
  assert.ok(frame<6000 && rf.state==='RSI_HYPER_MODE');
  const before=sim.snapshot();
  for (const offset of [-25,0,25,null]) for (const phase of [0,1]) {
    sim.restore(before);
    const self=sim.actor(rf.id),target=sim.actor(foe.id),ai=policy(self);
    target.x+=self.facing*(offset??0);
    target.mp=target.mpMax;
    const key=sim.skillAvailability(target.id,0).key,read=createCommandContacts();
    let e=events,previous=prior,last=[],checked=false,escaped=false;
    const hits=[];
    for(let i=0;i<150 && hits.length<3 && !escaped;i++) {
      if (self.state==='RSI_WAIT' && !checked && !hits.length) {
        checked=true;
        const first=(other,stage=map)=>createFallingSlash().keys(self,other,stage,i,[],true);
        assert.deepEqual(first(target),[self.facing===1?'RIGHT':'LEFT']);
        assert.equal(first({...target,worldStop:.15}),null);
        assert.equal(first({...target,superArmor:true}),null);
        assert.equal(first(target,{lines:[]}),null);
      }
      const x=offset==null && hits.length?packet([],last):ai.input(self,target,e,map);
      const mash=i%2===phase?[key]:[];
      const frozen=target.worldStop>0 && target.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
      sim.step(1/60,{[self.id]:x,[target.id]:packet(mash,previous)},{snapshot:false});
      last=x.held;
      previous=mash;
      e=sim.drainEvents();
      for(const event of e) {
        if(event.type==='skillStarted') {
          assert.equal(event.actorId,target.id);
          escaped=true;
        }
        const action=read(event);
        if (event.actorId!==self.id || !action) continue;
        if(!hits.length) assert.ok(frozen);
        hits.push(action);
      }
    }
    assert.ok(checked);
    assert.equal(escaped,offset==null);
    assert.deepEqual(hits,offset==null?['RSI_DASH_JUMP_COMBO_Z']:
      ['RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ']);
  }
});
