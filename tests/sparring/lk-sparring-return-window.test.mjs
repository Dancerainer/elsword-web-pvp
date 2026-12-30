import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createLkBreakTiming} from '../../packages/combat-core/lk-sparring-break-timing.mjs';

for(const [scene,seed,returning] of [
  ['elder-wally-castle-center-stage4',22214,false],
  ['sander-garpai-rock-pvp',20111,true]
])test('LK re-arms before '+(returning?'the returning Core chase':'a short upper shelf reset'),async()=>{
  const {attacker:rf,defender:lk,attack,defend,sim,match,map,advance}=
    await opening(scene,seed,['RF','LK'],0,1,returning);
  let events=[],start,previous=[],charge,paid;
  const inputs=[];
  while(match.state.phase!=='fight') events=advance();
  for(let i=0;i<4400 && !paid && match.state.phase==='fight';i++){
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    const ready=(self={},foe={},stage=map)=>createLkBreakTiming().release(
      {...lk,...self},{...rf,...foe},i,stage);
    if(!start && y.released.includes('Z') && rf.state===(returning?'RSI_DASH':'RSI_COMBO_ZZXX')
        && lk.state===(returning?'RSI_DAMAGE_BIG_BACK':'RSI_DAMAGE_BIG_FRONT') && ready()){
      assert.equal(lk.manaBreak.charge,0);
      assert.ok(previous.includes('Z'));
      for(const self of [{hp:lk.hpMax*.25},{mp:120},{superArmor:true},{invincible:true},
          {worldStop:.2},{buffControls:{manaBreakBlock:true}},
          {manaBreak:{...lk.manaBreak,charge:1}},{manaBreak:{...lk.manaBreak,pendingDown:{}}}])
        assert.equal(ready(self),false);
      for(const foe of [{professionId:'GM'},{grounded:false},{lineId:null},
          {skillId:24203},{facing:lk.facing},{z:lk.z+40},{hitStop:.1}])
        assert.equal(ready({},foe),false);
      if(returning){
        assert.ok(lk.hitStop>0);
        assert.equal(ready({hitStop:0}),false);
        assert.equal(ready({wayOfSword:{state:1}}),false);
        assert.equal(ready({},{vx:-rf.vx}),false);
        assert.equal(ready({},{core:{phase:'idle'}}),false);
      }else{
        assert.equal(ready({}, {},{lines:map.lines.filter(line=>line.lineId===lk.lineId)}),false);
        assert.equal(ready({vx:0}),false);
        assert.equal(ready({},{animationTime:.3}),false);
      }
      start={state:sim.snapshot(),round:match.snapshot(),previous,line:lk.lineId};
    }
    if(start){
      if(inputs.length===1)assert.ok(y.pressed.includes('Z'));
      inputs.push(x);
    }
    previous=y.held;
    events=advance({[rf.id]:x,[lk.id]:y});
    if(start)for(const e of events)if(e.actorId===lk.id){
      if(e.type==='manaBreakTriggered'){
        charge=e.cost;
        assert.equal(rf.state,returning?'RSI_A_ROT_WEAPON_BREAK':'RSI_COMBO_ZZX');
        if(!returning)assert.notEqual(rf.lineId,start.line);
      }
      if(e.type==='manaBreakConsumed') paid={hp:lk.hp,mp:lk.mp};
    }
  }
  assert.ok(start && paid && charge>=100 && charge<=(returning?120:110));
  assert.ok(paid.mp>=lk.manaBreak.minimumCharge);

  // Compare the two holds against identical attacking inputs. On the
  // return, also remove Weapon Crash to expose the earlier jab window.
  function replay(retap,jabOnly=false){
    sim.restore(start.state);
    match.restore(start.round);
    const a=sim.actor(rf.id),b=sim.actor(lk.id);
    let prior=start.previous,cost,trigger;
    for(const [i,x] of inputs.entries()){
      const y=packet(retap && !i?[]:['Z'],prior);
      const action=jabOnly && x.pressed.includes('S')?packet([],[]):x;
      prior=y.held;
      for(const e of advance({[a.id]:action,[b.id]:y}))if(e.actorId===b.id){
        if(e.type==='manaBreakTriggered'){cost=e.cost;trigger=a.state;}
        if(e.type==='manaBreakConsumed')return {cost,hp:b.hp,mp:b.mp,trigger};
      }
    }
    assert.fail('no payment on replay');
  }
  const early=replay(false),timed=replay(true);
  assert.equal(timed.cost,charge);
  assert.equal(timed.hp,early.hp);
  assert.equal(timed.hp,paid.hp);
  assert.ok(early.cost>140 && timed.mp>early.mp+30);
  if(returning){
    const jab=replay(true,true);
    assert.equal(jab.trigger,'RSI_COMBO_Z');
    assert.ok(jab.cost>=100 && jab.cost<110);
  }
});
