import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet,replayVerticalRefill} from './rf-sparring-recovery-fixture.mjs';
import {spendBlueOnConfirm} from '../../packages/combat-core/sword-sparring-flow.mjs';

// The mutual armor chase now preempts the later Gale exchange. Replay
// only the two earlier standoffs and the direction changes they caused.
// Each symbol is one frame of input from the previous simulated duel.
// The last override ends more than 250 frames before the conversion.
const buttons={
  '-':[],4:['LEFT'],6:['RIGHT'],8:['UP'],2:['DOWN'],A:['RIGHT','UP'],Z:['LEFT','Z']
};
const standoffs=[
  [1129,
    '46-666666-4-4-----4----6-66666-4-----4---6-66666-44-44444444444Z666666666-'+
    '---444444444444444444444444-4-444444444442-2------------------------------'+
    '-------6-----6--------------------------6-',
    '8-------------------------------------------------------------A-86-------6'+
    '66666666-----------------------------------84222222222222222222222222-----'+
    '-------------84222222222222222222222222---'],
  [1350,'-','-'],
  [1818,'--','4-'],
  [2451,'44','4-'],
  [2669,
    '6-666666666-4-44444444444444-6-----6---4-4444-6-----6---4-4444-6-----6---4'+
    '-4444-6-----6---4-4444-6-----6---4-4444-6-----6--4-444-6-----6---4-4444-6-'+
    '----6--4-444-6-----6---4-4444-6-----6--4-4444-6-----6--4-444-6-----6---4-4'+
    '4',
    '6666666666666666666666666666-4-----4---6-6666-4-----4---6-6666-4-----4---6'+
    '-6666-4-----4---6-6666-4-----4---6-666-4-----4---6-666-4-----4---6-666-4--'+
    '---4---6-666-4-----4---6-666-4-----4---6-666-4-----4---6-666-4-----4---6-6'+
    '6']
];

for (const [hero,scene,seed,pair,reverse,slot,id] of [
  ['LK','sander-garpai-rock-pvp',20111,['RF','LK'],false,3,21011],
  ['GM','elder-wally-castle-center-stage4',21513,['LK','GM'],true,4,28036]
]) test(hero+' converts a third jab on a long lane with blue active and keeps a break',async()=>{
  const {sim,map,match,attacker:a,defender:b,advance,policy,attack,defend}=
    await opening(scene,seed,pair,1,1,reverse);
  const lord=hero==='LK',replay=replayVerticalRefill();
  let e=[],prior=[],previous=[],ready,blue=false;
  while (match.state.phase!=='fight') e=advance();
  for (let t=0;t<4900 && match.state.phase==='fight';t++) {
    const live=attack.input(a,b,e,map),input=defend.input(b,a,e,map);
    // Keep the original dash under GM's rising attack. The new 66X
    // intercept otherwise prevents the later Gale conversion entirely.
    const oldDash=!lord && a.state==='RSI_JUMP_UP' && b.state==='RSI_DASH' &&
      b.y>a.y && b.wayOfSword.state===0 && input.pressed.includes('X');
    const run=!lord && standoffs.find(([start,gm])=>t>=start && t<start+gm.length);
    const action=lord?live:packet(run?buttons[run[1][t-run[0]]]:live.held,previous);
    const dash=oldDash?[b.facing>0?'RIGHT':'LEFT']:input.held;
    const defense=lord?replay(b,a,e,input):packet(run?buttons[run[2][t-run[0]]]:dash,prior);
    if (a.wayOfSword.state===2) blue=true;
    const third=lord?'RSI_COMBO_ZZZ':'ESI_COMBO_ZZZ';
    const active=sim.skillAvailability(a.id,slot);
    if (blue && a.state===third && action.pressed.includes(active.key) && a.wayOfSword.state===2) {
      assert.equal(active.skillId,id);
      assert.ok(active.available && a.mp-active.mpCost>=a.manaBreak.minimumCharge);
      assert.ok(active.mpCost<100 && a.mp>=a.mpMax*.75);
      const choose=(self={},foe={},events=e,stage=map)=>
        spendBlueOnConfirm({...a,...self},{...b,...foe},stage,lord,(_,name)=>name,events);
      assert.equal(choose(),lord?'sonic':'dive');
      assert.equal(choose({},{},[]),null);
      assert.equal(choose({},{},e.map(x=>({...x,guarded:true}))),null);
      assert.equal(choose({},{},e,{lines:[]}),null);
      for (const patch of [{mp:100},{wayOfSword:{point:2200,state:1}},{worldStop:.1},{hitStop:.1}])
        assert.equal(choose(patch),null);
      for (const patch of [{mp:0},{superArmor:true},{invincible:true},{grounded:false},
        {knockdown:{now:94,max:100}},{lineId:null},{z:b.z+100}]) assert.equal(choose({},patch),null);
      ready={state:sim.snapshot(),round:match.snapshot(),e,prior,previous,action};
      break;
    }
    prior=defense.held;
    previous=action.held;
    e=advance({[a.id]:action,[b.id]:defense});
  }
  assert.ok(ready && blue);
  for (const phase of [0,1]) for (const contest of [true,false]) {
    sim.restore(ready.state);
    match.restore(ready.round);
    const self=sim.actor(a.id),foe=sim.actor(b.id),play=policy(self);
    const escape=sim.skillAvailability(foe.id,lord?6:0);
    assert.equal(escape.skillId,lord?24217:21217);
    foe.mp=foe.mpMax;
    let before=ready.prior,events=ready.e,hit=false,confirm=false,reduced=false,exit=false;
    const points=self.wayOfSword.point;
    let attempts=0;
    for (let i=0;i<175;i++) {
      const keep=play.input(self,foe,events,map);
      const input=i===0?ready.action:contest?keep:packet([],i===1?ready.action.held:[]);
      const mash=i%2===phase?[escape.key]:[];
      if (mash.length) attempts++;
      const kd=foe.knockdown.now;
      events=advance({[self.id]:input,[foe.id]:packet(mash,before)});
      before=mash;
      assert.ok(self.mp>=self.manaBreak.minimumCharge);
      for (const event of events) {
        if (event.type==='skillStarted' && event.actorId===foe.id) exit=true;
        if (event.type!=='hit' || event.actorId!==self.id || event.amount<=0) continue;
        if (event.guarded || event.countered) continue;
        if (self.skillId===id || event.origin?.skillId===id) {
          hit=true;
          if (kd>0 && foe.knockdown.now===0) reduced=true;
        } else if (hit && event.origin?.kind==='character') confirm=true;
      }
      if (exit || confirm) break;
    }
    assert.ok(attempts>12 && hit && self.wayOfSword.point<points);
    if (lord) assert.ok(reduced);
    assert.equal(exit,!contest);
    assert.equal(confirm,contest);
  }
});
