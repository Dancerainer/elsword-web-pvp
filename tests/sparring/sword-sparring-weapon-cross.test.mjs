import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createFrozenCoreCross} from '../../packages/combat-core/sword-sparring-frozen-core-cross.mjs';

async function freeze(lord,run) {
  const m=await opening(run?.scene??'elder-wally-castle-center-stage4',run?.seed??(lord?22214:22915),
    lord?['RF','LK']:['GM','RF'],lord?1:0,1,run?.reverse??!!run);
  const {attacker:a,defender:b,attack,defend,map,advance,match,sim}=m;
  let events=[],last=[],walking=false;
  while (match.state.phase!=='fight') events=advance();
  for (let t=0;t<7000 && match.state.phase==='fight';t++) {
    const p=attack.input(a,b,events,map),q=defend.input(b,a,events,map);
    if (a.grounded && (a.state==='RSI_WAIT' || a.state==='ESSI_SWORD_WAIT') &&
        b.state===(run?.state??'RSI_A_ROT_WEAPON_BREAK') && b.worldStop>0 && b.core.level>0 &&
        b.sourceStopQueues?.world?.at(-1)?.sourceId===a.id) {
      assert.deepEqual(p.held,[b.x>a.x?'RIGHT':'LEFT']);
      assert.ok(b.awakening.remaining>b.worldStop && (a.x-b.x)*b.facing>0);
      return {...m,run,initial:sim.snapshot(),round:match.snapshot()};
    }
    // Keep the previous walk off the high shelf in the GM challenge.
    // Today's Raven can catch GM before the landing with dash jump Z.
    if (!run && !lord && b.state==='RSI_WAIT' && b.awakening?.remaining>0 && b.grounded &&
        a.state==='RSI_DASH' && a.worldStop>0 && b.y-a.y>200 && b.x-a.x>490) walking=true;
    let held=q.held;
    if (walking) {
      if (b.state==='RSI_JUMP_LANDING') {
        held=[sim.skillAvailability(b.id,1).key];
        walking=false;
      } else held=['LEFT'];
    }
    events=advance({[a.id]:p,[b.id]:packet(held,last)});
    last=held;
  }
  assert.fail('Missed the Core challenge');
}

function play(m,offset,slot,phase,mode) {
  const {sim,match,map,initial,round,advance,policy}=m;
  sim.restore(initial);
  match.restore(round);
  const a=sim.actor(m.attacker.id),b=sim.actor(m.defender.id);
  a.x+=offset;
  b.mp=b.mpMax;
  const escape=sim.skillAvailability(b.id,slot);
  assert.equal(escape.skillId,slot===6?24217:24203);
  const ai=policy(a),hits=[];
  let events=[],last=[],guarded=false,previous=[];
  for (let t=0;t<90;t++) {
    const v=ai.input(a,b,events,map);
    const action=mode==='front'?packet(t===0?['Z']:[],previous):
      mode==='stop' && hits.length?packet([],previous):v;
    const held=t%2===phase?[escape.key]:[];
    const behind=a.facing===b.facing && (a.x-b.x)*b.facing<0;
    const ice=b.worldStop>0 && b.sourceStopQueues?.world?.at(-1)?.sourceId===a.id;
    events=advance({[a.id]:action,[b.id]:packet(held,last)});
    previous=action.held;
    last=held;
    for (const e of events) {
      if (e.type==='coreGuard' && e.actorId===b.id) guarded=true;
      if (mode==='front' && guarded) return;
      if (e.type==='skillStarted') {
        assert.equal(mode,'stop');
        assert.equal(e.actorId,b.id);
        assert.equal(e.skillId,escape.skillId);
        assert.equal(hits.length,1);
        return;
      }
      if (e.type!=='hit' || !(e.amount>0)) continue;
      assert.equal(e.actorId,a.id);
      assert.equal(e.targetId,b.id);
      assert.ok(!guarded && !e.guarded && !e.countered);
      if (!hits.length) assert.ok(behind && ice);
      hits.push(e.origin?.state);
    }
    if (m.run && !m.run.slash && hits.length===2) {
      assert.equal(mode,'live');
      assert.deepEqual(hits,['RSI_COMBO_Z',a.professionId==='LK'?'RSI_COMBO_ZZ':'ESI_COMBO_ZZ']);
      return;
    }
    if (hits.length===3) {
      assert.equal(mode,'live');
      assert.deepEqual(hits,['RSI_JUMP_COMBO_Z','RSI_COMBO_Z',a.professionId==='LK'?'RSI_COMBO_ZZ':'ESI_COMBO_ZZ']);
      return;
    }
  }
  assert.fail(JSON.stringify({offset,slot,phase,mode,hits,guarded}));
}

for (const name of ['LK','GM']) test(name+' turns above Weapon Crash and lands behind the Core before Shadow Step',async()=>{
  const m=await freeze(name==='LK');
  const {attacker:a,defender:b,map}=m;
  const tryStart=(foe={},self={})=>createFrozenCoreCross().keys({...a,...self},{...b,...foe},map,0,[]);
  assert.deepEqual(tryStart(),['RIGHT']);
  for (const stale of [{worldStop:.3},{core:{level:0,phase:'idle'}},{sourceStopQueues:null},
    {facing:a.facing},{superArmor:true},{invincible:true}]) assert.equal(tryStart(stale),null);
  assert.equal(tryStart({},{canNotJumpTime:1}),null);
  for (const slot of [6,2]) for (const phase of [0,1]) {
    for (const offset of [-15,0,15]) play(m,offset,slot,phase,'live');
    play(m,0,slot,phase,'stop');
  }
  play(m,0,6,0,'front');
});

test('GM crosses a frozen Raven jab and confirms the back slash before either escape',async()=>{
  const m=await freeze(false,{state:'RSI_COMBO_Z',reverse:false,slash:true});
  assert.equal(m.attacker.facing,m.defender.facing);
  for (const slot of [6,2]) for (const phase of [0,1]) {
    for (const offset of [-20,-12,0,12,20]) play(m,offset,slot,phase,'live');
    play(m,0,slot,phase,'stop');
  }
});

for (const run of [
  {name:'LK',scene:'pvp-winter-velder',seed:843012,state:'RSI_WALK'},
  {name:'GM',scene:'besma-air-ship-pvpmap',seed:843668,state:'RSI_DASH'}
]) test(run.name+' clears a moving Core and turns the landing jab away from its guard',async()=>{
  const m=await freeze(run.name==='LK',run);
  for (const slot of [6,2]) for (const phase of [0,1]) {
    for (const offset of [-15,0,15]) play(m,offset,slot,phase,'live');
    play(m,0,slot,phase,'stop');
  }
});

test('LK carries Iron Body over a dash Z and keeps the orb against the full Core aura',async()=>{
  const {match,map,attacker:a,defender:b,attack,defend,advance}=
    await opening('elder-druid-forest-stage-pvp',832818,['RF','LK'],1,1,true);
  let e=[],active=false,spent=false,retained=0,health,hits=[];
  while (match.state.phase!=='fight') e=advance();
  for(let n=0;n<5200 && match.state.phase==='fight';n++) {
    const x=attack.input(a,b,e,map),y=defend.input(b,a,e,map);
    if (!active && a.superArmor && a.grounded && a.state==='RSI_WALK' && b.state==='RSI_DASH_COMBO_Z' &&
        b.awakening?.full && b.core?.level>0 && a.awakening.orbs>0 && !a.awakening.remaining &&
        Math.abs(a.x-b.x)<95 && a.y>b.y && y.held.includes('RIGHT')) {
      active=true;
      health=a.hp;
      retained=a.awakening.orbs;
    }
    e=advance({[a.id]:x,[b.id]:y});
    if (!active) continue;
    assert.ok(a.awakening.orbs>=retained);
    assert.ok(!x.held.includes('AWAKEN'));
    for (const v of e) {
      if (v.type==='skillStarted' || v.type==='coreGuard') spent=true;
      if (v.type==='hit' && v.actorId===a.id && v.targetId===b.id && v.amount>0 && v.origin?.state) {
        assert.ok(!v.guarded && !v.countered);
        if (!hits.length) assert.equal(b.state,'RSI_DAMAGE_SMALL_BACK');
        hits.push(v.origin.state);
      }
    }
    if (hits.length>=3) break;
  }
  assert.ok(active && !spent && health-a.hp<.015*a.hpMax);
  assert.deepEqual(hits,['RSI_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ']);
});
