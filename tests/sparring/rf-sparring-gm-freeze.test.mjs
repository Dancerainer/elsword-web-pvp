import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

test('RF lands the frozen pickup or draws Strong Iron Body and leaves the shock untouched',async()=>{
  const m=await opening('elder-wally-castle-roof-stage4',18709,['GM','RF'],1,1);
  const {sim,map,match,advance,attack,defend,attacker:rf,defender:gm}=m;
  let ev=[],prior=[],prev=[],start,paid,hit;
  while(match.state.phase!=='fight')ev=advance();
  for(let i=0;i<1700;i++) {
    const x=attack.input(rf,gm,ev,map),y=defend.input(gm,rf,ev,map);
    if(!start && rf.state==='RSI_HYPER_MODE' && ev.some(e=>e.type==='worldStop' && e.actorId===rf.id) && gm.state==='RSI_DASH_JUMP')
      start={state:sim.snapshot(),round:match.snapshot(),ev,prior,prev};
    const frozen=gm.worldStop>0;
    prev=x.held;
    prior=y.held;
    ev=advance({[rf.id]:x,[gm.id]:y});
    if(!start)continue;
    for(const e of ev) {
      if(e.type==='hit' && e.actorId===rf.id && !hit) {
        assert.ok(frozen);
        assert.equal(e.origin.state,'RSI_DASH_JUMP_COMBO_Z');
        hit=i;
      }
      if(e.actorId===gm.id && e.type==='skillStarted' && e.skillId===28218)paid=i;
      assert.notEqual(e.type,'elesisBurstStarted');
    }
    if(paid && i>paid+85)break;
  }
  assert.ok(start && hit);
  assert.equal(paid,hit+1);
  // Restore the stop event, before RF has taken a single step. The new
  // controller chooses every input against the opponent's repeated key.
  for(const offset of [-25,0,25])for(const slot of [0,4,5])for(const phase of [0,1])
    for(const stop of offset===0 && slot!==5?[false,true]:[false]) {
      sim.restore(start.state);
      match.restore(start.round);
      const a=sim.actor(rf.id),b=sim.actor(gm.id),ai=m.policy(a),scan=createCommandContacts();
      b.x+=offset;
      b.mp=b.mpMax;
      const key=sim.skillAvailability(b.id,slot).key;
      const hits=[];
      let before=start.prev,last=start.prior,events=start.ev,escape;
      for(let i=0;i<165 && hits.length<3;i++) {
        const frozen=b.worldStop>0;
        const x=ai.input(a,b,events,map);
        const keys=stop && hits.length?[]:x.held,y=i%2===phase?[key]:[];
        events=advance({[a.id]:packet(keys,before),[b.id]:packet(y,last)});
        before=keys;
        last=y;
        for(const e of events) {
          const action=scan(e);
          if(action && e.actorId===a.id) {
            if(!hits.length)assert.ok(frozen);
            hits.push(action);
          }
          assert.ok(e.type!=='skillStarted' || e.actorId!==a.id);
          if(e.type==='skillStarted' && e.actorId===b.id)escape=e.skillId;
          assert.notEqual(e.type,'elesisBurstStarted');
        }
        if(escape && slot!==5)break;
      }
      if(slot===5) {
        assert.equal(escape,28218);
        assert.ok(Math.abs(a.x-b.x)>600);
      } else assert.equal(!!escape,stop);
      assert.deepEqual(hits,stop || slot===5?['RSI_DASH_JUMP_COMBO_Z']:
        ['RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ']);
    }
});
