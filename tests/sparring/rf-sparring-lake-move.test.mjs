import assert from 'node:assert/strict';
import test from 'node:test';
import {lakeStep} from '../../packages/combat-core/rf-sparring-lake-move.mjs';
import {opening} from './rf-sparring-recovery-fixture.mjs';

const lake=()=>opening('besma-besma-lake-pvpmap',91057,['RF','LK'],0,1,false);

test('RF responds to an armored pursuit on the diagonal lake path',async()=>{
  const {attack,defend,map,advance,match,attacker:rf,defender:lk}=await lake();
  let events=[],leftGround=false;
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<=1106;i++) {
    const move=attack.input(rf,lk,events,map);
    if (i===1073) {
      assert.equal(rf.state,'RSI_WAIT');
      assert.ok(lk.superArmor && rf.z-lk.z>350);
      assert.deepEqual(move.held,['RIGHT','UP']);
    }
    if (i>1073 && !rf.grounded && rf.y>50) leftGround=true;
    events=advance({[rf.id]:move,[lk.id]:defend.input(lk,rf,events,map)});
  }
  assert.ok(leftGround);
});

test('RF takes the lower lake path while LK waits on the overlapping upper bend',async()=>{
  const {attack,sim,map,advance,match,attacker:rf,defender:lk}=await lake();
  while (match.state.phase!=='fight') advance();
  function place(actor,lineId,x,facing) {
    const {start,end}=map.lines.find(l=>l.lineId===lineId);
    const t=(x-start[0])/(end[0]-start[0]);
    sim.enter(actor,'RSI_WAIT','lake bend');
    Object.assign(actor,{x,y:start[1]+t*(end[1]-start[1]),z:start[2]+t*(end[2]-start[2]),
      lineId,lastTouchLineId:lineId,facing,vx:0,vy:0,grounded:true});
  }
  place(rf,39,2744,-1);
  place(lk,16,2807,1);
  rf.mp=100;
  lk.mp=250;
  const threat={...lk,superArmor:true};
  assert.deepEqual(lakeStep(rf,threat,map,[]),['LEFT']);
  for (const change of [{inputLock:1},{superArmor:true},{worldStop:.1},{grounded:false}])
    assert.equal(lakeStep({...rf,...change},threat,map,[]),null);
  assert.equal(lakeStep(rf,{...threat,superArmor:false},map,[]),null);
  assert.equal(lakeStep(rf,{...threat,z:rf.z},map,[]),null);

  // Hold the upper threat in view while the normal movement executor
  // resolves the actual floor. A packet alone need not move the actor.
  const origin=rf.z;
  let events=[],stride=0,idle=0;
  for (let i=0;i<50;i++) {
    const move=attack.input(rf,threat,events,map);
    sim.step(1/60,{[rf.id]:move},{snapshot:false});
    events=sim.drainEvents();
    idle=move.held.length ? 0 : idle+1;
    assert.ok(idle<6);
    stride=Math.max(stride,origin-rf.z);
  }
  assert.ok(stride>100);
});
