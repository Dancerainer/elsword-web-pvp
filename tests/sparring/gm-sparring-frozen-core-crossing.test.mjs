import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {chooseTeamSpawns,PvpMatch} from '../../packages/pvp/index.mjs';
import {assets} from './combat-assets.mjs';
import {gmSetup} from './gm-sparring-setup.mjs';

const scene=assets.forScene('elder-wally-castle-center-stage4');
const {map,profiles,presets,commonBuffs,versions}=scene;
const {native,samplers}=await scene.createRuntime();

test('GM crosses a frozen Raven to bypass the core guard and force a break with normals',()=>{
  const seed=934120307;
  const setup=gmSetup(seed,true);
  const players=['GM','RF'].map((professionId,i)=>({id:i?'practice-model-1':'player',
    team:i,professionId,loadout:createSparringLoadout(professionId)}));
  const spawn=chooseTeamSpawns(map,players);
  const sim=createSimulation({actors:players.map((p,i)=>({...p,...spawn[i]})),seed,map,profiles,presets,
    commonBuffs,versions,...samplers,profile:profiles.GM,preset:{...presets.GM,onlineMatch:true},
    nativeGeometry:native.geometry,nativeCommands:native.commands,nativeSkills:native.skills,
    nativeSkillValues:native.skillValues,nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,
    nativeCritical:native.critical});
  const match=new PvpMatch({players,mode:'1v1',map,versions,seed});
  match.start(sim);
  const actors=players.map(p=>sim.actor(p.id));
  const ai=actors.map(a=>createSparringAI(a.professionId,{seed,
    skillAvailability:i=>sim.skillAvailability(a.id,i),combatProfile:p=>sim.profileFor(p)}));
  function step(inputs){
    if(inputs||match.state.phase==='slow')sim.step(match.timeScale/60,inputs??{},{snapshot:false});
    let ev=sim.drainEvents();
    for(const e of ev)if(e.type==='hit')match.recordHit({attackerId:e.actorId,targetId:e.targetId,damage:e.amount});
    match.advance(1/60,sim);
    return ev.concat(match.drainEvents());
  }
  const [gm,rf]=actors;
  const play=()=>Object.fromEntries(actors.map((a,i)=>[a.id,ai[i].input(a,actors[1-i],events,map)]));
  let events=[];
  let prior=[];
  for(let f=1;f<5715;f++) {
    if (match.state.phase!=='fight') {events=step(null);continue;}
    const inputs=setup(f,play());
    // Replay the earlier Awakening that led to the core crossing.
    // The live policy now saves this orb as Raven starts Shadow Step.
    if (f===2876) {
      assert.equal(gm.state,'RSI_JUMP_LANDING');
      assert.equal(rf.state,'RSI_JUMP_LANDING');
      assert.ok(gm.grounded && rf.grounded && gm.lineId===rf.lineId);
      assert.ok(gm.buffs.some(b=>b.templateId===238) && gm.awakening.orbs>0);
      assert.deepEqual(inputs[gm.id].held,['RIGHT']);
      assert.deepEqual(inputs[rf.id].held,['RIGHT','E']);
      inputs[gm.id]={held:['AWAKEN'],pressed:['AWAKEN'],released:prior};
    } else if (f===2877) {
      const held=inputs[gm.id].held;
      inputs[gm.id]={held,pressed:held.filter(k=>!prior.includes(k)),released:prior.filter(k=>!held.includes(k))};
    }
    prior=inputs[gm.id].held;
    events=step(inputs);
  }
  assert.equal(rf.state,'RSI_JUMP_LANDING');
  assert.ok(gm.grounded && gm.lineId===rf.lineId && gm.facing===-rf.facing);
  assert.ok((rf.x-gm.x)*gm.facing>115 && (rf.x-gm.x)*gm.facing<195);
  assert.ok(rf.core.level>0 && rf.core.phase==='idle' && rf.awakening.remaining>1);
  assert.equal(rf.sourceStopQueues.world.at(-1).sourceId,gm.id);
  const start=sim.snapshot(),round=match.snapshot(),tape=[],hits=[];
  let crossed=false,paid=false;
  for(let t=0;t<180;t++) {
    const inputs=play(),frozen=rf.worldStop>0;
    tape.push(inputs[gm.id]);
    if(frozen && gm.state==='RSI_DASH_JUMP' && (gm.x-rf.x)*rf.facing<0)crossed=true;
    if(hits.length && !paid)assert.match(rf.state,/^RSI_DAMAGE_/);
    const behind=(gm.x-rf.x)*rf.facing<0 && gm.facing===rf.facing;
    events=step(inputs);
    for(const e of events) {
      assert.ok(!['skillStarted','coreGuard'].includes(e.type));
      if(e.type==='manaBreakTriggered' && e.actorId===rf.id)paid=e.cost>=100;
      if(e.type!=='hit' || e.amount<=0)continue;
      assert.ok(e.actorId===gm.id && e.targetId===rf.id && !e.guarded && !e.countered);
      if(!hits.length)assert.ok(crossed && frozen && behind);
      if(hits.length===1)assert.ok(gm.grounded && gm.lineId===rf.lineId);
      hits.push(e.origin?.state);
    }
  }
  assert.deepEqual(hits,['RSI_JUMP_COMBO_Z','RSI_COMBO_Z','ESI_COMBO_ZZ','ESI_COMBO_ZZZ',
    'ESI_COMBO_ZZZZ','RSI_JUMP_COMBO_X']);
  assert.ok(paid);

  // Keep the original guard and cooldowns. Fund the selected response
  // in both runs so that silence without a working control cannot pass.
  function repeat(key,phase,pressure) {
    sim.restore(start);
    match.restore(round);
    const defender=sim.actor(rf.id),idle={held:[],pressed:[],released:[]};
    if(key==='R')defender.mp=defender.mpMax;
    if(key==='AWAKEN')defender.awakening.orbs=1;
    const landed=[];
    for(let t=0;t<tape.length;t++) {
      const tap=t%2===phase?[key]:[];
      const reply={held:tap,pressed:tap,released:!tap.length && t?[key]:[]};
      const ev=step({[gm.id]:pressure?tape[t]:idle,[rf.id]:reply});
      for(const e of ev) {
        if(e.actorId===rf.id && e.type==='skillStarted')return e.skillId;
        if(e.actorId===rf.id && ['awakeningStarted','reawakenCoreRefill'].includes(e.type))return 'AWAKEN';
        if(e.type==='hit' && e.amount>0) {
          assert.ok(e.actorId===gm.id && !e.guarded && !e.countered);
          landed.push(e.origin?.state);
        }
      }
      if(defender.state==='RSI_HYPER_MODE')return 'AWAKEN';
    }
    return landed;
  }
  for(const phase of [0,1]) {
    for(const [key,id] of [['A',24010],['S',24204],['D',24203],['Q',24027],['E',24217],
      ['W',24008],['C',24032],['R',24029],['AWAKEN','AWAKEN']]) {
      const label=key+' phase '+phase;
      assert.equal(repeat(key,phase,false),id,'unopposed '+label);
      assert.deepEqual(repeat(key,phase,true),hits,'under pressure '+label);
    }
  }
});
