import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createLkBreakTiming} from '../../packages/combat-core/lk-sparring-break-timing.mjs';

const rooftop=()=>opening('elder-wally-castle-roof-stage4',17307,['LK','GM'],1,1,true);

test('LK starts during the pursuit of a launch and rearms in the stop after Critical Dive',async()=>{
  const {map,match,advance,attack,defend,attacker:gm,defender:lk}=await rooftop();
  const timing=createLkBreakTiming();
  let events=[],start,release,fee,spikePaid=false;
  while(match.state.phase!=='fight') events=advance();
  for(let i=0;i<3700 && match.state.phase==='fight';i++) {
    const x=attack.input(gm,lk,events,map),y=defend.input(lk,gm,events,map);
    if (!start && lk.state==='RSI_DAMAGE_AIR_UP' && gm.state==='RSI_JUMP_UP' &&
        lk.mp<lk.mpMax*.60 && y.pressed.includes('Z')) {
      const brace=(me={},foe={})=>timing.anticipateCrash({...lk,...me},{...gm,...foe});
      assert.ok(brace());
      for(const change of [{mp:130},{grounded:true},{invincible:true},{superArmor:true},
        {manaBreak:{...lk.manaBreak,charge:20}},{buffControls:{manaBreakBlock:true}}])
        assert.equal(brace(change),false);
      for(const change of [{vy:0},{vx:-gm.vx},{x:lk.x-240*gm.facing},{lastTouchLineId:null}])
        assert.equal(brace({},change),false);
      start=i;
    }
    if (start && !release && gm.state==='ESI_SA_SGM_CRITICAL_DIVE_HIT' && y.released.includes('Z')) {
      assert.ok(spikePaid);
      const retap=(me={},foe={})=>timing.release({...lk,...me},{...gm,...foe},i,map);
      assert.ok(retap());
      for(const change of [{hp:lk.hpMax*.25},{hitStop:0},{manaBreak:{...lk.manaBreak,charge:10}},
        {manaBreak:{...lk.manaBreak,holdIntent:{z:.2}}}]) assert.equal(retap(change),false);
      for(const change of [{awakening:{remaining:0}},{cooldowns:{28203:4}},{loadout:[]},{mp:30}])
        assert.equal(retap({},change),false);
      release=i;
    }
    if (i===release+1) assert.deepEqual(y.pressed,['Z']);
    events=advance({[gm.id]:x,[lk.id]:y});
    if (!start) continue;
    for(const e of events) if (e.actorId===lk.id) {
      if (e.type==='manaBreakTriggered') {
        assert.equal(gm.state,release?'RSI_COMBO_Z':'ESI_SI_A_SSK_POWER_BREAK');
        fee=e.cost;
      }
      if (e.type==='manaBreakConsumed') {
        assert.ok(fee>=100 && fee<110);
        if (release) {
          assert.ok(lk.mp>=90 && lk.hp>116000);
          return;
        }
        assert.ok(lk.mp>=100 && lk.hp>150000);
        spikePaid=true;
        fee=null;
      }
    }
  }
  assert.fail('expected the spike and the later Dive to lead to two paid breaks');
});

test('LK protects Vitality under an airborne Awakening and pays on dash ZZ',async()=>{
  const {map,match,advance,attack,defend,attacker:gm,defender:lk}=await rooftop();
  const timing=createLkBreakTiming();
  let events=[],previous=[],delay=false,lateCost,paid=false,start,fee;
  while(match.state.phase!=='fight') events=advance();
  for(let i=0;i<4600 && match.state.phase==='fight';i++) {
    const x=attack.input(gm,lk,events,map),y=defend.input(lk,gm,events,map);
    // Preserve the earlier stand-up by waiting for the spike to fund
    // the healthy reserve. The first early break avoids this exchange.
    if (!paid && lk.state==='RSI_DAMAGE_AIR_UP' && gm.state==='RSI_JUMP_UP' &&
        lk.mp<lk.mpMax*.60 && y.pressed.includes('Z')) delay=true;
    const p=packet(delay && lk.mp<lk.mpMax*.60 && !lateCost ? [] : y.held,previous);
    previous=p.held;
    if (paid && !start && lk.worldStop>0 && lk.state==='RSI_JUMP_DOWN' && p.pressed.includes('Z')) {
      const brace=(me={},foe={})=>timing.anticipateCrash({...lk,...me},{...gm,...foe});
      assert.ok(brace());
      for(const change of [{mp:90},{wayOfSword:{state:1}},{sourceStopQueues:{}},
        {worldStop:.05},{superArmor:true},{manaBreak:{...lk.manaBreak,noDetonation:true}}])
        assert.equal(brace(change),false);
      for(const change of [{state:'RSI_WAIT'},{vy:-400},{awakening:{remaining:0}},
        {facing:-gm.facing},{x:lk.x-350*gm.facing}]) assert.equal(brace({},change),false);
      start=i;
    }
    if (start && !fee) assert.deepEqual(p.held,['Z']);
    events=advance({[gm.id]:x,[lk.id]:p});
    for(const e of events) if (e.actorId===lk.id) {
      if (delay && !paid) {
        if (e.type==='manaBreakTriggered') lateCost=e.cost;
        if (e.type==='manaBreakConsumed') {
          assert.ok(lateCost>170 && lk.mp<45 && lk.hp<149000);
          paid=true;
        }
      } else if (start) {
        if (e.type==='manaBreakTriggered') {
          assert.equal(gm.state,'ESI_DASH_COMBO_SSK_ZZ');
          fee=e.cost;
        }
        if (e.type==='manaBreakConsumed') {
          assert.ok(fee>=100 && fee<110 && lk.mp>80 && lk.hp>49000);
          return;
        }
      }
    }
  }
  assert.fail('expected a paid break on the second dash slash');
});
