import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {lkHopFallingDrill} from '../../packages/combat-core/lk-sparring-drill-climb.mjs';

test('LK stays on the lower deck and punishes Drill after armor expires',async()=>{
  const {attacker:rf,defender:lk,attack,defend,map,advance,match}=
    await opening('sander-garpai-rock-pvp',376107,['RF','LK'],0,1,false);
  let e=[],floor,jumped,landed,stop,hit,previous=[],wait=0,prior=[],used=false;
  const early=[];
  while (match.state.phase!=='fight') e=advance();
  for (let t=0;t<4400 && match.state.phase==='fight' && !hit;t++) {
    const drill=rf.skillId===24203;
    const live=attack.input(rf,lk,e,map),b=defend.input(lk,rf,e,map);
    // Replay the earlier takeoff used before the level chase changed.
    // Without this short jump the later falling drill never occurs.
    if (!used && rf.state==='RSI_DASH' && lk.state==='RSI_WALK' &&
        rf.lineId===lk.lineId && lk.worldStop>0 && (lk.x-rf.x)*rf.facing<350) {
      const dir=rf.facing>0?'RIGHT':'LEFT';
      early.push([dir,'UP'],[dir],[dir,'DOWN'],[dir,'Z']);
      used=true;
    }
    const a=packet(early.shift()??live.held,prior);
    prior=a.held;
    if (drill && rf.y>lk.y && !rf.grounded && lk.grounded && lk.state==='RSI_WAIT') {
      if (!b.held.length) wait++;
      if (b.pressed.includes('UP')) {
        const hop=(patch={},stage=map,held=[])=>lkHopFallingDrill(lk,{...rf,...patch},stage,previous,held);
        assert.ok(hop() && rf.superArmor && rf.vy<0);
        for (const change of [{grounded:true},{skillId:null},{superArmor:false},{vy:50},
          {x:lk.x-260},{lastTouchLineId:null},{z:lk.z+120},{worldStop:.2}]) assert.ok(!hop(change));
        assert.ok(!hop({},{lines:[]}) && !hop({},map,['Z']));
        floor=lk.lineId;
        jumped=t;
      }
    }
    previous=b.held;
    if (jumped && t>jumped && lk.grounded) {
      assert.equal(lk.lineId,floor);
      landed??=t;
    }
    const armored=rf.superArmor;
    e=advance({[lk.id]:b,[rf.id]:a});
    if (!jumped) continue;
    for (const event of e) {
      if (event.actorId===lk.id && event.type==='skillStarted') {
        assert.ok(landed && !drill && !armored);
        assert.equal(event.skillId,21034);
        stop=t;
      }
      if (event.type==='hit' && event.amount>0) {
        assert.equal(event.actorId,lk.id);
        assert.ok(!event.guarded && !event.countered && stop);
        hit=t;
      }
    }
  }
  assert.ok(used && !early.length);
  assert.ok(jumped && wait<12 && landed>jumped && stop>landed && hit-stop<=24);
});
