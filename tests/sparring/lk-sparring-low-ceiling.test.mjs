import assert from 'node:assert/strict';
import test from 'node:test';
import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {requestActorStop,advanceActorStops} from '../../packages/combat-core/source-stop-queues-v53.mjs';
import {createLkFreezeCatch} from '../../packages/combat-core/lk-sparring-freeze-catch.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';

const bridge={arena:'velder-bridge-hope-stage-pvp',lineId:12,dir:1,x:-951,gap:296,height:71,mp:6};
const rock={arena:'sander-garpai-rock-pvp',lineId:1,dir:-1,x:-2187,gap:13,height:180,mp:229};
const seed=285;
const scenes=new Map();
async function setup({arena,lineId,dir,x,gap,height,mp}) {
  const scene=assets.forScene(arena),{map,profiles,presets,commonBuffs,versions}=scene;
  if (!scenes.has(arena)) scenes.set(arena,await scene.createRuntime());
  const {native,samplers}=scenes.get(arena);
  const [,y,z]=map.lines.find(l=>l.lineId===lineId).start;
  const actors=['LK','GM'].map((professionId,i)=>({
    professionId,id:professionId,team:i,position:[x+i*gap*dir,y,z],facing:dir,lineId,
    loadout:createSparringLoadout(professionId)}));
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles.LK,preset:{...presets.LK,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
  const [lk,gm]=sim.state.actors;
  sim.enter(lk,'RSI_WAIT','Awakening recovery');
  Object.assign(lk,{mp,x,y,z,lineId,facing:dir});
  lk.awakening.remaining=30;
  sim.enter(gm,'RSI_JUMP_DOWN','descending under the roof');
  Object.assign(gm,{x:x+gap*dir,y:y+height,z,vx:dir*538,vy:-350,facing:dir,mp:135,
    grounded:false,lineId:null,lastTouchLineId:lineId});
  requestActorStop(gm,'world',31/60,lk.id);
  advanceActorStops(gm,0);
  sim.drainEvents();
  const ai=createSparringAI('LK',{seed,combatProfile:a=>sim.profileFor(a),
    skillAvailability:i=>sim.skillAvailability(lk.id,i)});
  return {lk,gm,ai,sim,map};
}

async function play(place,key,phase,delay=0) {
  const {lk,gm,ai,sim,map}=await setup(place);
  let events=[],released=false,shield=false,above=false;
  const hits=[],casts=[],attacks=[];
  for (let f=0;f<(key==='W'?160:60);f++) {
    if (!gm.worldStop && !gm.state.startsWith('RSI_DAMAGE_')) released=true;
    const held=f>=delay && f%2===phase?[key]:[],input=ai.input(lk,gm,events,map);
    if (shield && input.pressed.some(k=>['Z','X','Q'].includes(k))) attacks.push(f);
    const frozen=gm.worldStop>0;
    sim.step(1/60,{LK:input,GM:{held,pressed:held,released:held.length?[]:[key]}},{snapshot:false});
    events=sim.drainEvents();
    for (const e of events) {
      if (e.type==='skillStarted') {
        casts.push([e.actorId,e.skillId]);
        if (e.skillId===28218) shield=true;
      }
      if (e.type!=='hit') continue;
      assert.equal(e.actorId,lk.id,'defender hit on '+f);
      if (e.origin?.kind==='character') hits.push({state:e.origin.state,frozen,released});
    }
    if (shield && lk.grounded && lk.y-gm.y>=215 && Math.abs(lk.x-gm.x)>=470) above=true;
  }
  return {hits,casts,attacks,above,gap:Math.abs(lk.x-gm.x)};
}

for (const place of [bridge,rock]) {
  const first=place===bridge?'RSI_COMBO_Z':'RSI_JUMP_COMBO_X';
  const chain=place===bridge?[first,'RSI_COMBO_ZZ','RSI_COMBO_ZZZ']:[first,'RSI_COMBO_Z','RSI_COMBO_ZZ'];
  test('LK keeps a low ceiling catch continuous on '+place.arena,async()=>{
    for (const [key,phase] of [['D',0],['E',1]]) {
      const {hits,casts}=await play(place,key,phase);
      assert.deepEqual(hits.map(h=>h.state),chain);
      assert.equal(hits[0].frozen,true);
      assert.ok(hits.every(h=>!h.released));
      assert.deepEqual(casts,[]);
    }
  });
  test('LK takes the roof when Strong Iron Body interrupts the first hit on '+place.arena,async()=>{
    for (const phase of [0,1]) {
      const {hits,casts,attacks,above,gap}=await play(place,'W',phase);
      assert.deepEqual(hits.map(h=>h.state),[first]);
      assert.deepEqual(casts,[['GM',28218]]);
      assert.deepEqual(attacks,[]);
      assert.ok(above);
      assert.ok(gap>480);
    }
  });
}

test('LK cancels the next skill if GM arms Endurance after ZZ under a shelf',async()=>{
  const {hits,casts,attacks,above}=await play(rock,'W',0,48);
  assert.deepEqual(hits.map(h=>h.state),['RSI_JUMP_COMBO_X','RSI_COMBO_Z','RSI_COMBO_ZZ']);
  assert.deepEqual(casts,[['GM',28218]]);
  assert.deepEqual(attacks,[]);
  assert.ok(above);
});

test('A low ceiling catch needs a live owned freeze and room to land',async()=>{
  for (const place of [bridge,rock]) {
    const {lk,gm,map}=await setup(place);
    const choose=(other,arena=map)=>createLkFreezeCatch().keys(lk,other,arena,[],0,[]);
    assert.ok(choose(gm));
    assert.equal(choose({...gm,sourceStopQueues:{world:[]}}),null);
    assert.equal(choose({...gm,worldStop:10/60}),null);
    assert.equal(choose({...gm,invincible:true}),null);
    assert.equal(choose({...gm,superArmor:true}),null);
    assert.equal(choose(gm,{...map,lines:map.lines.filter(l=>l.lineId===place.lineId)}),null);
  }
});
