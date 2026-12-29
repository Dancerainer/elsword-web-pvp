import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {fixture,packet} from './openers-fixture.mjs';

// The knight can chase immediately or climb one more roof and cut back
// down. Replay the same inputs against a continuous hold and the live AI.
function chase(frame,front,back,start,me,target,last) {
  if (start!=null) {
    if (frame<start) return [];
    const gap=Math.abs(target.x-me.x);
    if (gap>230 || me.state==='RSI_DASH' && gap>180)
      return me.state==='RSI_WALK' && last.includes(front) ? [] : [front];
    return frame%2===0 ? [front,'Z'] : [];
  }
  if (frame<36 || frame>99 || frame===76) return [];
  if (frame<38) return [front,'UP'];
  if (frame===75 || frame===77) return ['DOWN'];
  if (frame===99) return ['Z'];
  // Reverse over the edge, then adjust again as the target passes below.
  const reverse=frame===71 || frame===73 || frame===84 ||
    frame>=86 && frame<=88 || frame===95 || frame>=97;
  return [reverse ? back : front];
}

function play(arena,side,start,hp,continuous) {
  const {me:lk,target:rf,sim,map}=arena('LK',373,-1271,side,100,'RF');
  const front=side===1?'RIGHT':'LEFT',back=side===1?'LEFT':'RIGHT';
  for (let i=0;i<22;i++) sim.step(1/60,{},{snapshot:false});
  rf.facing=side;
  rf.hp=rf.hpMax*hp;
  rf.mp=210;
  lk.awakening.remaining=11;
  const smash=sim.skillAvailability(lk.id,lk.loadout.findIndex(s=>s.skillId===21203));
  assert.ok(smash.available);
  const ai=createSparringAI('RF',{seed:2016,skillAvailability:i=>sim.skillAvailability(rf.id,i),
    combatProfile:a=>sim.profileFor(a)});
  let prev=[],last=[],events=[],began,trigger;
  let overlap=false,switched=false;
  for (let t=0;t<215;t++) {
    if (rf.state==='RSI_DAMAGE_GROGGY') began??=t;
    const frame=began==null ? -1 : t-began;
    const x=packet(t===0 ? [smash.key] : chase(frame,front,back,start,lk,rf,last),last);
    const y=frame<0 || trigger ? packet([],prev) :
      continuous ? packet(['Z'],prev) : ai.input(rf,lk,events,map);
    if (frame>=0 && !trigger) {
      assert.ok(y.held.includes('Z') || y.held.includes('X'));
      if (y.held.includes('X')) {
        if (y.held.includes('Z')) overlap=true;
        else if (!switched) {
          assert.ok(overlap && lk.state==='RSI_JUMP_UP' && lk.y-rf.y>=500);
          switched=true;
        }
      }
    }
    const mp=rf.mp;
    sim.step(1/60,{ai:x,foe:y},{snapshot:false});
    last=x.held;
    prev=y.held;
    events=sim.drainEvents();
    for (const e of events) {
      if (e.actorId!==rf.id) continue;
      if (e.type==='manaBreakTriggered') trigger={frame,hp:rf.hp,cost:e.cost};
      if (e.type==='manaBreakConsumed') {
        assert.ok(Math.abs(mp-rf.mp-trigger.cost)<.1);
        return {...trigger,overlap,switched};
      }
    }
  }
  assert.fail('No paid break against the roof pickup');
}

for (const side of [1,-1]) {
  test('RF keeps the fast drop covered until LK climbs the higher roof, side '+side,async()=>{
    const arena=await fixture('elder-wally-castle-roof-stage4',side===1?7:6);
    for (const [start,hp] of [[null,.52],[32,.52],[35,.52],[null,.22]]) {
      const base=play(arena,side,start,hp,true);
      const live=play(arena,side,start,hp,false);
      assert.equal(live.frame,base.frame);
      assert.equal(live.hp,base.hp);
      assert.equal(live.overlap,hp>.25);
      assert.equal(live.switched,hp>.25 && start==null);
      if (live.switched) {
        assert.ok(live.cost>=100 && live.cost<=110);
        assert.ok(base.cost-live.cost>45);
      } else assert.equal(live.cost,base.cost);
    }
  });
}
