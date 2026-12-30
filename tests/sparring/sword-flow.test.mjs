import assert from 'node:assert/strict';
import test from 'node:test';
import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {createSwordFlow,protectBlue} from '../../packages/combat-core/sword-sparring-flow.mjs';
import {wayOfSwordReceivedDelta} from '../../packages/combat-core/lord-knight.mjs';
import {elesisSwordReceivedDelta} from '../../packages/combat-core/elesis-way-of-sword.mjs';

const {profiles,presets,map,commonBuffs,versions,createRuntime}=assets.forScene('elder-wally-castle-center-stage4');
const {native,samplers}=await createRuntime();
function arena(job,side,mp) {
  const seed=8529, x=-256*side;
  const actor=(id,team,x,professionId)=>({id,team,professionId,lineId:0,
    position:[x,0,-187],facing:team?-side:side,loadout:createSparringLoadout(professionId)});
  const actors=[actor('a',0,x,job),actor('b',1,x+side*65,'RF')];
  const sim=createSimulation({actors,seed,map,commonBuffs,versions,profiles,presets,...samplers,
    profile:profiles[job],preset:{...presets[job],onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeNasod:native.nasod,nativeCritical:native.critical,nativeManaBreak:native.manaBreak});
  const [a,b]=sim.state.actors;
  a.mp=mp;
  b.mp=180;
  sim.drainEvents();
  const ai=createSparringAI(job,{seed,combatProfile:u=>sim.profileFor(u),skillAvailability:i=>sim.skillAvailability(a.id,i)});
  return {sim,a,b,ai};
}

function replay(job,side,mp,{blue=false,jab=false,wall=false}={}) {
  const {sim,a,b,ai}=arena(job,side,mp);
  if (blue) sim.prepareWayOfSword(a.id,2);
  if (wall) {
    const edge=(side>0?map.bounds.max:map.bounds.min)[0];
    b.x=edge-side*8;
    a.x=b.x-side*70;
    sim.applyWayOfSwordDelta(a,1300,'test-progress');
  }
  assert.equal(sim.skillAvailability(b.id,0).available,true);
  const hits=[],casts=new Set();
  let events=[],first=false,lastPoint=0,minMp=mp;
  const frames=wall?155:jab?325:mp?173:245;
  for (let frame=0;frame<frames;frame++) {
    const input=jab && !frame ? {held:['Z'],pressed:['Z'],released:[]} : ai.input(a,b,events,map);
    // Alternate the first edge of Raven's X Crash on the two sides.
    const tap=first && frame%2===(side===1?0:1);
    sim.step(1/60,{a:input,b:{held:tap?['A']:[],pressed:tap?['A']:[],released:tap?[]:['A']}},{snapshot:false});
    events=sim.drainEvents();
    assert.equal(b.skillId,null,'an escape was accepted during pressure on frame '+frame);
    if (a.skillId!=null) casts.add(a.skillId);
    minMp=Math.min(minMp,a.mp);
    for (const event of events) if (event.type==='hit' && event.actorId===a.id && event.amount>0) {
      first=true;
      hits.push({state:a.state,point:a.wayOfSword.point,kd:b.knockdown.now});
      lastPoint=a.wayOfSword.point;
    }
  }
  return {hits,casts:[...casts],lastPoint,minMp,mp:a.mp};
}

for (const job of ['LK','GM']) {
  test(job+' uses confirmed heavy hits and one cancel against repeated X Crash on either side',()=>{
    for (const side of [-1,1]) {
      const run=replay(job,side,180);
      assert.deepEqual(run.hits.slice(0,3).map(h=>h.state.split('_').at(-1)),['X','XX','XXX']);
      assert.deepEqual(run.casts,[job==='LK'?21203:28203]);
      assert.ok(run.hits.at(-1).state.includes('COMBO_Z'));
      assert.ok(run.lastPoint>2000);
      assert.ok(run.minMp>=100);
    }
  });

  test(job+' builds blue with no opening MP and uses a free handoff instead of a paid cancel',()=>{
    const run=replay(job,1,0);
    assert.deepEqual(run.hits.slice(0,2).map(h=>h.state.split('_').at(-1)),['X','XX']);
    assert.deepEqual(run.casts,[]);
    assert.ok(run.lastPoint>1000 && run.mp>65);
    assert.ok(run.hits.some(h=>h.state==='RSI_DASH_COMBO_X'));
  });

  test(job+' re-enters heavy attacks after a standing jab starter without losing contact',()=>{
    const run=replay(job,1,180,{jab:true});
    assert.ok(run.hits.some(h=>h.state==='RSI_COMBO_X'));
    if (job==='GM') assert.ok(run.hits.some(h=>h.state==='ESI_COMBO_SGM_ZZZX' && h.kd===0));
    else assert.ok(run.hits.some(h=>h.state==='RSI_DASH_COMBO_X'));
  });

  test(job+' conserves active blue with X and returns to normal strings when it expires',()=>{
    const run=replay(job,1,180,{blue:true});
    for (const hit of run.hits.slice(0,3)) assert.equal(hit.point,4800);
    assert.deepEqual(run.hits.slice(0,3).map(h=>h.state.split('_').at(-1)),['X','XX','XXX']);
    const {sim,a,b}=arena(job,1,180);
    const flow=createSwordFlow(job==='LK',()=>null);
    const next=()=>flow.keys(a,b,map,1,[],['Z'],[]);
    sim.prepareWayOfSword('a',2);
    assert.deepEqual(next(),['X']);
    sim.prepareWayOfSword('a',0);
    flow.keys(a,b,map,2,[],['Z'],[]);
    assert.equal(flow.keys(a,b,map,200,[],['Z'],[]),null);
    sim.prepareWayOfSword('a',-2);
    assert.deepEqual(flow.keys(a,b,map,201,[],['Z'],[]),['X']);
  });

  test(job+' protects active blue without breaking at the natural knockdown cap',()=>{
    const {sim,a,b}=arena(job,1,135);
    sim.enter(a,'RSI_DAMAGE_BIG_FRONT','incoming stagger');
    assert.equal(protectBlue(a,b),false);
    sim.prepareWayOfSword('a',2);
    assert.equal(protectBlue(a,b),true);
    const hit={REACT_TYPE:1};
    const received=job==='LK'?wayOfSwordReceivedDelta(profiles.LK,a.wayOfSword,hit):elesisSwordReceivedDelta(profiles.GM,a,hit);
    assert.equal(received,job==='LK'?-72:0);
    a.knockdown.now=a.knockdown.max;
    assert.equal(protectBlue(a,b),false);
  });

  test(job+' declines a launch near a ledge or into armor',()=>{
    const {a,b}=arena(job,1,180);
    const decision=()=>createSwordFlow(job==='LK',()=>['Q']).keys(a,b,map,1,[],['Z'],[]);
    b.superArmor=true;
    assert.equal(decision(),null);
    b.superArmor=false;
    a.x=1800; b.x=1865;
    assert.equal(decision(),null);
  });
}

test('LK builds blue at both walls without giving Raven a gap for X Crash',()=>{
  for (const side of [-1,1]) for (const mp of [0,180]) {
    const {hits,casts,lastPoint}=replay('LK',side,mp,{wall:true});
    assert.deepEqual(hits.slice(0,2).map(h=>h.state),['RSI_COMBO_X','RSI_COMBO_XX']);
    assert.deepEqual(casts,mp?[21203]:[]);
    assert.ok(hits.slice(2).some(h=>h.state==='RSI_COMBO_Z'));
    assert.ok(lastPoint>1300);
  }
});

test('GM sheds knockdown with the fourth slash against either wall while Raven buffers X Crash',()=>{
  for (const side of [1,-1]) {
    const {sim,a,b,ai}=arena('GM',side,0);
    const wall=(side>0?map.bounds.max:map.bounds.min)[0];
    a.x=wall-side*78;
    b.x=wall-side*8;
    b.knockdown.now=48;
    let events=[],confirmed=false,high=null,after=null;
    for(let frame=0;frame<95;frame++) {
      const tap=frame%2===0;
      const decision=ai.input(a,b,events,map);
      // Supply the initial three jabs. The fourth input and recovery are the AI's.
      const input=confirmed?decision:{held:tap?['Z']:[],pressed:tap?['Z']:[],released:tap?[]:['Z']};
      sim.step(1/60,{a:input,b:{held:confirmed&&tap?['A']:[],pressed:confirmed&&tap?['A']:[],released:tap?[]:['A']}},{snapshot:false});
      events=sim.drainEvents();
      if(a.state==='ESI_COMBO_ZZZ') confirmed=true;
      assert.equal(b.skillId,null);
      if (!events.some(e=>e.type==='hit' && e.actorId===a.id && e.amount>0)) continue;
      if(a.state==='ESI_COMBO_ZZZ') high=b.knockdown.now;
      if(a.state==='ESI_COMBO_SGM_ZZZX') after=b.knockdown.now;
    }
    assert.ok(high>60);
    // ZZZX contributes -40 before the preset's 28404 passive.
    assert.ok(after!=null);
    assert.equal(high-after,34);
  }
});

// These controlled positions exercise the last part of the gauge. The
// actor earns the remaining points through ordinary command and skill hits.
for (const job of ['LK','GM']) {
  test(job+' finishes red on a confirmed third Z and keeps a break in reserve',()=>{
    for (const side of [-1,1]) for (const wall of [false,true]) for (const phase of [0,1]) {
      const {sim,a,b,ai}=arena(job,side,163);
      if (wall) {
        const edge=(side>0?map.bounds.max:map.bounds.min)[0];
        b.x=edge-side*2;
        a.x=b.x-side*70;
      }
      sim.applyWayOfSwordDelta(a,-4120,'test-close-to-red');
      assert.equal(a.wayOfSword.state,-1);
      b.mp=b.mpMax;
      const escape=sim.skillAvailability(b.id,6);
      assert.ok(escape.available&&escape.skillId===24217);
      const skills=[],hits=[];
      let events=[],previous=[],entered;
      for(let i=0;i<140&&hits.length<5;i++){
        const input=ai.input(a,b,events,map);
        const held=hits.length&&i%2===phase?[escape.key]:[];
        sim.step(1/60,{a:i?input:{held:['Z'],pressed:['Z'],released:[]},
          b:{held,pressed:held,released:previous}},{snapshot:false});
        previous=held;
        events=sim.drainEvents();
        assert.equal(b.skillId,null);
        assert.ok(a.mp>=a.manaBreak.minimumCharge);
        for(const e of events){
          if(e.type==='skillStarted'&&e.actorId===a.id)skills.push(e.skillId);
          if(e.type==='hit'&&e.actorId===a.id&&e.targetId===b.id&&e.amount>0&&!e.guarded&&!e.countered)
            hits.push(a.state);
        }
        if(a.wayOfSword.state===-2)entered??=hits.length;
      }
      assert.equal(entered,4);
      assert.equal(hits.length,5);
      assert.deepEqual(hits.slice(0,3).map(h=>h.split('_').at(-1)),['Z','ZZ','ZZZ']);
      assert.deepEqual(skills,[job==='LK'?21217:28219]);
    }
  });
}
