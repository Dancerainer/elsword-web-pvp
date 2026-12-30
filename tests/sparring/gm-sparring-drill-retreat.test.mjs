import test from 'node:test';
import assert from 'node:assert/strict';
import {opening} from './rf-sparring-recovery-fixture.mjs';
import {createGmDrillRetreat} from '../../packages/combat-core/gm-sparring-rf-defense.mjs';

test('GM takes the shelf behind the drill and returns after the last pulse',async()=>{
  const {attacker:gm,defender:rf,sim,map,match,advance,attack,defend,policy}=
    await opening('besma-air-ship-pvpmap',843668,['GM','RF'],0,1,true);
  let events=[];
  while (match.state.phase!=='fight') events=advance();
  for (let tick=0;tick<6500 && match.state.phase==='fight';tick++) {
    if (gm.state==='RSI_WAIT' && gm.grounded && rf.state==='RSI_A_RF_MEGADRILL_BREAK' &&
        rf.superArmor && rf.animationTime>1 && gm.facing===rf.facing &&
        rf.x-gm.x>280 && rf.x-gm.x<400 && gm.lineId===rf.lineId) break;
    events=advance({[gm.id]:attack.input(gm,rf,events,map),[rf.id]:defend.input(rf,gm,events,map)});
  }
  const snapshot=sim.snapshot(),round=match.snapshot();
  const start=(self={},foe={},stage=map,held=[])=>createGmDrillRetreat()
    .keys({...gm,...self},{...rf,...foe},stage,1,[],held);
  assert.deepEqual(start(),['LEFT']);
  for (const deny of [{canNotJumpTime:1},{inputLock:1},{superArmor:true},{x:gm.x+95}])
    assert.ok(start(deny)==null);
  for (const deny of [{superArmor:false},{z:rf.z+80},{animationTime:.32},{facing:-rf.facing}])
    assert.ok(start({},deny)==null);
  assert.ok(start({},{},{...map,lines:map.lines.filter(l=>l.lineId===gm.lineId)})==null);
  assert.ok(start({},{},map,['Z'])==null);
  function run(a,b,x,y) {
    let e=events,landed=false,returned=false,idle=0;
    const health=a.hp,floor=a.lineId,base=a.y,hits=[];
    for (let t=0;t<140;t++) {
      const p=x.input(a,b,e,map),q=y.input(b,a,e,map);
      if (!t) assert.deepEqual(p.held,['LEFT']);
      if (a.grounded && a.lineId!==floor && a.y>base+190) {
        assert.ok(t<40 && b.superArmor);
        landed=true;
      }
      if (landed && !a.grounded && a.vx>0 && a.vy>0) returned=true;
      idle=a.state.endsWith('_WAIT') && !p.held.length?idle+1:0;
      assert.ok(idle<3);
      const protectedTarget=b.superArmor;
      e=advance({[a.id]:p,[b.id]:q});
      assert.equal(a.hp,health);
      for (const r of e) {
        assert.notEqual(r.type,'skillStarted');
        if (r.type!=='hit' || !(r.amount>0)) continue;
        assert.equal(r.actorId,a.id);
        assert.ok(returned && !protectedTarget && !r.guarded && !r.countered);
        hits.push(r.origin?.state);
      }
      if (hits.length>=3) break;
    }
    assert.deepEqual(hits,['RSI_JUMP_COMBO_Z','RSI_COMBO_Z','ESI_COMBO_ZZ']);
  }
  run(gm,rf,attack,defend);
  // Repeat with fresh decision state across the walk-to-jump boundary.
  for (let delta=-15;delta<=45;delta+=5) {
    sim.restore(snapshot);
    match.restore(round);
    const a=sim.actor(gm.id),b=sim.actor(rf.id);
    a.x+=delta;
    run(a,b,policy(a),policy(b));
  }
});
