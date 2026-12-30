import assert from 'node:assert/strict';
import test from 'node:test';
import {createRampCatch} from '../../packages/combat-core/rf-sparring-ramp-catch.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

const route=['RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ'];
for (const uphill of [false,true]) test('RF chases GM '+(uphill?'up':'down')+' a curved ramp before thaw',async()=>{
  const {map,sim,match,attacker:rf,defender:gm,advance,attack,defend,policy}=
    await opening('velder-bridge-hope-stage-pvp',853862,['GM','RF'],1,1,true);
  const read=createCommandContacts(),hits=[];
  let events=[],last=[],prior=[],record,walk=false,replayed=false;
  while(match.state.phase!=='fight') events=advance();
  for(let t=0;t<4100 && match.state.phase==='fight';t++) {
    if (events.some(e=>e.type==='worldStop' && e.actorId===rf.id) && rf.state==='RSI_HYPER_MODE' &&
        gm.state==='RSI_DASH' && rf.grounded && gm.grounded && (gm.y>rf.y)===uphill)
      record={state:sim.snapshot(),round:match.snapshot(),events,last,prior};
    const x=attack.input(rf,gm,events,map),y=defend.input(gm,rf,events,map);
    // Recreate the original walk down the first hill. Winning the
    // first stop ends the round before the uphill chase can happen.
    const frozen=gm.worldStop>0 && gm.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    if (uphill && !replayed && rf.state==='RSI_WAIT' && gm.state==='RSI_DASH' &&
        frozen && rf.y-gm.y>90) walk=true;
    if (walk && !frozen) {walk=false;replayed=true;}
    const move=packet(walk?['LEFT']:x.held,last);
    events=advance({[rf.id]:move,[gm.id]:y});
    last=move.held;
    prior=y.held;
    if (!record) continue;
    for (const e of events) {
      assert.notEqual(e.type,'skillStarted');
      const command=read(e);
      if (!command)continue;
      assert.equal(e.actorId,rf.id);
      if (!hits.length)assert.ok(frozen);
      hits.push(command);
    }
    if (hits.length===3) break;
  }
  assert.ok(record);
  assert.equal(replayed,uphill);
  assert.deepEqual(hits,route);
  if (uphill) assert.equal(gm.hp,0);

  for (const slot of [0,1]) for (const phase of [0,1]) for (const offset of [-20,0,20,null]) {
    sim.restore(record.state);
    match.restore(record.round);
    const a=sim.actor(rf.id),b=sim.actor(gm.id),ai=policy(a),scan=createCommandContacts();
    // Restore enough HP for the counterfactual escape on the second
    // chase and keep each translated runner on the actual slope.
    const lane=map.lines.find(l=>l.lineId===b.lineId);
    b.hp=b.hpMax;
    b.x+=offset??0;
    b.y+=(offset??0)*(lane.end[1]-lane.start[1])/(lane.end[0]-lane.start[0]);
    const skill=sim.skillAvailability(b.id,slot),landed=[];
    assert.equal(skill.skillId,slot===0?28217:28206);
    let e=record.events,prev=record.last,before=record.prior,checked=false,escape;
    for (let j=0;j<210 && landed.length<3 && !escape;j++) {
      const frozen=b.worldStop>0 && b.sourceStopQueues?.world?.at(-1)?.sourceId===a.id;
      const held=offset==null && landed.length?[]:ai.input(a,b,e,map).held;
      if (!checked && frozen && a.state==='RSI_WAIT') {
        checked=true;
        const take=(target,stage=map)=>createRampCatch().keys(a,target,stage,j,prev,true);
        assert.deepEqual(take(b),[uphill?'RIGHT':'LEFT']);
        assert.deepEqual(held,take(b));
        for (const change of [{worldStop:.1},{sourceStopQueues:{}},{superArmor:true},{invincible:true},
          {vx:-b.vx},{z:a.z+100},{x:a.x+730}]) assert.equal(take({...b,...change}),null);
        assert.equal(take(b,{lines:map.lines.filter(l=>[a.lineId,b.lineId].includes(l.lineId))}),null);
      }
      const mash=j%2===phase?[skill.key]:[];
      e=advance({[a.id]:packet(held,prev),[b.id]:packet(mash,before)});
      before=mash;
      prev=held;
      for (const event of e) {
        if (event.type==='skillStarted') {
          assert.equal(event.actorId,b.id);
          escape=event.skillId;
        }
        const command=scan(event);
        if (command && event.actorId===a.id && event.targetId===b.id) {
          if (!landed.length) assert.ok(frozen);
          landed.push(command);
        }
      }
    }
    const details=JSON.stringify({slot,phase,offset,escape,landed});
    assert.ok(checked);
    assert.equal(escape,offset==null?skill.skillId:undefined,details);
    assert.deepEqual(landed,offset==null?route.slice(0,1):route,details);
  }
});
