import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {requestActorStop,advanceActorStops} from '../../packages/combat-core/source-stop-queues-v53.mjs';
import {assets} from './combat-assets.mjs';

const packet=(held,last)=>({held,pressed:held.filter(k=>!last.includes(k)),released:last.filter(k=>!held.includes(k))});
async function arena(stage) {
  const {map,profiles,presets,commonBuffs,versions,createRuntime}=assets.forScene(stage);
  const {native,samplers}=await createRuntime();
  return (seed,players)=>{
    const actors=players.map(([id,facing,lineId,x],team)=>{
      const [,y,z]=map.lines.find(l=>l.lineId===lineId).start;
      return {id,team,professionId:id,lineId,facing,position:[x,y,z],loadout:createSparringLoadout(id)};
    });
    const main=actors[0].id;
    const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
      profile:profiles[main],preset:{...presets[main],onlineMatch:true},nativeGeometry:native.geometry,
      nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
      nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
    const controls=id=>createSparringAI(id,{seed,skillAvailability:s=>sim.skillAvailability(id,s),
      combatProfile:a=>sim.profileFor(a)});
    return {sim,map,ai:controls(main),other:controls(actors[1].id)};
  };
}

test('RF lets LK clear the roof lip, turns and lands 82X into standing Z before a skill can start',async()=>{
  const setup=await arena('elder-wally-castle-roof-stage4');
  for (const dir of [-1,1]) for (const x of [1145,1148,1152]) for (const slot of [0,1]) for (const phase of [0,1]) {
    const floor=dir>0?5:1,top=dir>0?6:7;
    const {sim,map,ai,other}=setup(2016,[['RF',dir,floor,dir*x],['LK',-dir,top,dir*1201]]);
    const [rf,lk]=sim.state.actors;
    sim.enter(rf,'RSI_JUMP_LANDING','lower ledge');
    sim.enter(lk,'RSI_WAIT','ready');
    rf.awakening.remaining=0;
    rf.awakening.orbs=2;
    rf.mp=135;
    lk.mp=226;
    const reply=sim.skillAvailability(lk.id,slot);
    assert.ok(reply.available);
    sim.enter(lk,'RSI_COMBO_ZZ','over the lip');
    lk.stateTime=16/60;
    lk.animationTime=.365;
    lk.vx=-dir*217;
    let events=sim.drainEvents(),last=[],committed=false,cut=false;
    const hits=[],jabs=new Set();
    for (let n=0;n<145 && hits.length<3;n++) {
      const a=ai.input(rf,lk,events,map);
      if (a.pressed.includes('AWAKEN')) {
        assert.equal(lk.state,'RSI_JUMP_DOWN');
        assert.ok(lk.y<175 && (lk.x+lk.vx*5/60-rf.x)*dir<=-35);
        committed=true;
      }
      const b=lk.worldStop>0 || hits.length ? packet(n%2===phase?[reply.key]:[],last)
        : other.input(lk,rf,events,map);
      if (a.pressed.includes('X') && !hits.length) {
        assert.equal(rf.state,'RSI_JUMP_UP');
        assert.ok(a.held.includes('DOWN') && rf.facing===-dir);
        cut=true;
      }
      if (hits.length) assert.match(lk.state,/^RSI_DAMAGE_/);
      const frozen=lk.worldStop>0;
      sim.step(1/60,{RF:a,LK:b},{snapshot:false});
      last=b.held;
      events=sim.drainEvents();
      for (const e of events) {
        assert.notEqual(e.type,'skillStarted');
        if (e.type==='effectStarted' && e.name==='DamageEffect_RF_COMBO_Z') jabs.add(e.effectId);
        if (e.type!=='hit' || e.amount<=0) continue;
        assert.equal(e.actorId,'RF');
        assert.ok(!e.guarded && !e.countered);
        if (!hits.length) assert.ok(frozen && committed && cut);
        else assert.ok(rf.grounded && rf.lineId===floor);
        hits.push(jabs.has(e.origin?.id)?'standing':e.origin?.state);
      }
    }
    assert.deepEqual(hits,['RSI_JUMP_COMBO_X','standing','RSI_COMBO_ZZ']);
  }
});

test('GM tracks a frozen dash slash below the ledge above a spring',async()=>{
  const setup=await arena('sander-garpai-rock-pvp');
  for (const dir of [-1,1]) for (const room of [153,160,169]) for (const phase of [0,1]) {
    const floor=dir>0?1:7;
    const {sim,map,ai}=setup(2016,[['GM',dir,floor,-dir*(1400+room)],['RF',dir,8,-dir*1328]]);
    const [gm,rf]=sim.state.actors;
    sim.enter(gm,'RSI_WAIT','Awakening recovery');
    gm.awakening.remaining=29;
    gm.mp=300;
    sim.enter(rf,'RSI_WAIT','ready');
    rf.mp=145;
    const reply=sim.skillAvailability(rf.id,0);
    assert.ok(reply.available);
    sim.enter(rf,'RSI_DASH_JUMP_COMBO_Z','fall over a spring');
    Object.assign(rf,{lineId:null,lastTouchLineId:8,grounded:false,y:2502,vx:0,vy:-1300});
    requestActorStop(rf,'world',35/60,gm.id);
    advanceActorStops(rf,0);
    let events=sim.drainEvents(),last=[];
    const hits=[];
    for(let n=0;n<40 && hits.length<2;n++){
      const a=ai.input(gm,rf,events,map),b=packet(n%2===phase?[reply.key]:[],last);
      if(hits.length)assert.match(rf.state,/^RSI_DAMAGE_/);
      else assert.ok(rf.worldStop>0);
      sim.step(1/60,{GM:a,RF:b},{snapshot:false});
      last=b.held;
      events=sim.drainEvents();
      for(const e of events) {
        assert.notEqual(e.type,'skillStarted');
        if(e.type!=='hit'||e.amount<=0)continue;
        assert.ok(e.actorId==='GM'&&!e.guarded&&!e.countered);
        hits.push(e.origin?.state);
      }
    }
    assert.deepEqual(hits,['RSI_COMBO_X','RSI_JUMP_COMBO_X']);
  }
});

test('LK preserves the orb while Raven is falling into a spring and out of jab reach',async()=>{
  const setup=await arena('sander-garpai-rock-pvp');
  for (const dir of [-1,1]) for (const room of [205,255]) {
    const floor=dir>0?1:7;
    const {sim,map,ai}=setup(2016,[['LK',dir,floor,-dir*(1400+room)],['RF',-dir,8,-dir*1367]]);
    const [lk,rf]=sim.state.actors;
    sim.enter(lk,'RSI_WALK','approach');
    sim.enter(rf,'RSI_JUMP_DOWN','below the lip');
    lk.awakening.remaining=0;
    lk.awakening.orbs=1;
    lk.vx=dir*696;
    lk.mp=15;
    rf.mp=175;
    rf.hp=rf.hpMax*.32;
    Object.assign(rf,{grounded:false,lineId:null,lastTouchLineId:8,y:2599,vx:0,vy:-1267});
    let events=sim.drainEvents();
    for (let n=0;n<6;n++) {
      const a=ai.input(lk,rf,events,map);
      assert.ok(!a.held.includes('AWAKEN'));
      assert.equal(lk.awakening.orbs,1);
      assert.equal(lk.lineId,floor);
      sim.step(1/60,{LK:a,RF:packet([],[])},{snapshot:false});
      events=sim.drainEvents();
    }
    assert.ok((lk.x+dir*(1400+room))*dir>20);
  }
});
