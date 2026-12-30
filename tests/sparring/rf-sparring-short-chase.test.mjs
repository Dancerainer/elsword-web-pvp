import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';
import {createRfLowChase} from '../../packages/combat-core/rf-sparring-reentry.mjs';

const route=['RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX'];
for (const [scene,seed,reverse,corner] of [
  ['elder-wally-castle-center-stage4',22214,false,true],
  ['peita-offerings-stage-pvp',837915,false,false],
  ['peita-spiral-corridor-pvp',847066,true,false],
  ['besma-air-ship-pvpmap',841969,false,false]
]) test('RF closes a frozen '+(corner?'takeoff':'runner')+' on '+scene,async()=>{
  const {sim,match,map,advance,attacker:rf,defender:lk,attack,defend,policy}=
    await opening(scene,seed,['RF','LK'],0,1,reverse);
  const bend=scene==='besma-air-ship-pvpmap';
  const read=createCommandContacts(),live=[];
  let events=[],last=[],previous=[],record,restored=false,spent;
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<5600 && match.state.phase==='fight';i++) {
    if (events.some(e=>e.type==='worldStop' && e.actorId===rf.id) && rf.state==='RSI_HYPER_MODE' &&
        rf.grounded && (corner ? lk.state==='RSI_JUMP_UP' && lk.lastTouchLineId===rf.lineId :
          bend ? lk.state==='RSI_DASH' && lk.lineId!==rf.lineId && Math.abs(lk.y-rf.y)<8 :
          lk.state==='RSI_WALK' && lk.lineId===rf.lineId)) {
      record={state:sim.snapshot(),round:match.snapshot(),events,previous,last};
    }
    const x=attack.input(rf,lk,events,map),liveDefense=defend.input(lk,rf,events,map);
    // Replay LK's earlier single jab into the shield. His current
    // pursuit takes the fight away from the corner before this jump.
    const tap=corner && !restored && lk.state==='RSI_WAIT' && rf.state==='RSI_A_ROT_WEAPON_BREAK' &&
      rf.worldStop>0 && rf.sourceStopQueues?.world?.at(-1)?.sourceId===lk.id;
    if (tap) restored=true;
    const y=packet(tap?['Z']:liveDefense.held,previous);
    previous=y.held;
    last=x.held;
    events=advance({[rf.id]:x,[lk.id]:y});
    if (!record) continue;
    for (const e of events) {
      const command=read(e);
      if (e.type==='skillStarted' && e.actorId===rf.id) spent=e.skillId;
      if (e.actorId===rf.id && command && live.length<4) live.push(command);
    }
    if (!corner && live.length===4) break;
  }
  assert.ok(record);
  assert.deepEqual(live,route);
  if (corner) {
    assert.ok(restored);
    assert.equal(spent,24204);
    assert.equal(lk.hp,0);
  } else assert.equal(spent,undefined);

  // Re-run the actual stop with the defender mashing both phases of
  // each skill. Releasing pressure after one slash must allow the cast.
  for (const slot of [0,2]) for (const phase of [0,1]) for (const delta of [-20,0,20,null]) {
    sim.restore(record.state);
    match.restore(record.round);
    const a=sim.actor(rf.id),b=sim.actor(lk.id),ai=policy(a),scan=createCommandContacts();
    // Stay on the same depth lane when moving a runner on a bend.
    const floor=map.lines.find(l=>l.lineId===b.lineId);
    const shift=(delta??0)*(bend?.5:1);
    b.x+=shift;
    if (bend) b.z+=shift*(floor.end[2]-floor.start[2])/(floor.end[0]-floor.start[0]);
    b.mp=b.mpMax;
    const skill=sim.skillAvailability(b.id,slot),hits=[];
    assert.equal(skill.skillId,slot===0?21217:21218);
    let e=record.events,before=record.previous,prior=record.last,escape,checked=false;
    for (let j=0;j<190 && hits.length<4 && !escape;j++) {
      const frozen=b.worldStop>0 && b.sourceStopQueues?.world?.at(-1)?.sourceId===a.id;
      const held=delta==null && hits.length?[]:ai.input(a,b,e,map).held;
      if (frozen && !checked && a.state==='RSI_WAIT') {
        checked=true;
        const take=target=>createRfLowChase().keys(a,target,map,j,prior,true);
        assert.deepEqual(take(b),[a.facing>0?'RIGHT':'LEFT']);
        assert.deepEqual(held,take(b));
        for (const patch of [{worldStop:.1},{superArmor:true},{invincible:true},{sourceStopQueues:{}},
          {x:a.x+700*a.facing},{z:a.z+90},{y:a.y+220}]) assert.equal(take({...b,...patch}),null);
      }
      const mash=j%2===phase?[skill.key]:[];
      e=advance({[a.id]:packet(held,prior),[b.id]:packet(mash,before)});
      before=mash;
      prior=held;
      for (const event of e) {
        if (event.type==='skillStarted') {
          assert.equal(event.actorId,b.id);
          escape=event.skillId;
        }
        const command=scan(event);
        if (command && event.actorId===a.id && event.targetId===b.id) {
          if (!hits.length) assert.ok(frozen);
          hits.push(command);
        }
      }
    }
    assert.ok(checked);
    assert.equal(escape,delta==null?skill.skillId:undefined);
    assert.deepEqual(hits,delta==null?route.slice(0,1):route);
  }
});
