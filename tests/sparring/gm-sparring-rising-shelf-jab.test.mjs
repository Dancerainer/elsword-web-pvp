import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {createSuspendedCatch} from '../../packages/combat-core/sparring-screen-pickup.mjs';
import {requestActorStop,advanceActorStops} from '../../packages/combat-core/source-stop-queues-v53.mjs';
import {assets} from './combat-assets.mjs';

// LK is falling underneath a shelf. A short jump Z has to keep
// GM high enough to follow him onto the upper deck.
const scene=assets.forScene('peita-spiral-corridor-pvp');
const {map,profiles,presets,commonBuffs,versions}=scene;
const {samplers,native}=await scene.createRuntime();
const lineId=1,seed=7412;
const deck=map.lines.find(l=>l.lineId===2);

function setup({dir=-1,room=105,gap=34,height=173,left=36,owner='GM',open=false}={}) {
  const shelf=dir===1!==open?map.lines.find(l=>l.lineId===0):deck;
  const [edge,top,z]=dir===1?shelf.end:shelf.start;
  const y=top-240;
  const actors=['GM','LK'].map((id,team)=>({id,team,professionId:id,lineId,
    position:[edge-dir*(room+(team?0:gap)),y,z],facing:dir,loadout:createSparringLoadout(id)}));
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles.GM,preset:{...presets.GM,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
  const [gm,lk]=sim.state.actors;
  sim.enter(gm,'RSI_WAIT','Awakening release');
  gm.awakening.remaining=29;
  gm.mp=300;
  sim.enter(lk,'RSI_JUMP_DOWN','falling under the shelf');
  Object.assign(lk,{grounded:false,lineId:shelf.lineId,lastTouchLineId:lineId,
    vx:dir*512,vy:-413,y:y+height,animationTime:.023,mp:300});
  lk.awakening.orbs=1;
  requestActorStop(lk,'world',left/60,owner);
  advanceActorStops(lk,0);
  return {gm,lk,sim};
}

function run(lane,phase,idle=false,button='E'){
  const {gm,lk,sim}=setup(lane);
  const ai=createSparringAI('GM',{seed,skillAvailability:s=>sim.skillAvailability(gm.id,s),
    combatProfile:a=>sim.profileFor(a)});
  const hits=[],casts=[],free=[],presses=[];
  let prev=[],events=sim.drainEvents();
  for(let t=0;t<140;t++){
    const inp=idle?{}:ai.input(gm,lk,events,map);
    if(inp.pressed?.length)presses.push([t,...inp.pressed]);
    const frozen=lk.worldStop>0 && lk.sourceStopQueues.world.at(-1)?.sourceId===gm.id;
    if(!frozen&&!lk.inputLock&&!lk.hitStop&&!lk.state.startsWith('RSI_DAMAGE_'))free.push(t);
    const held=t%2===phase?[button]:[];
    sim.step(1/60,{GM:inp,LK:{held,pressed:held,released:prev}},{snapshot:false});
    prev=held;
    events=sim.drainEvents();
    for(const e of events){
      if(e.type==='skillStarted'||e.type==='awakeningStarted')casts.push([t,e.actorId,e.skillId]);
      if(e.type==='hit'&&e.amount>0&&!e.guarded&&!e.countered&&e.origin?.state)
        hits.push([t,e.actorId,e.origin.state,frozen,gm.lineId,lk.lineId]);
    }
    if(casts.length||!idle&&hits.length>=3)break;
  }
  return {hits,casts,free,presses};
}

test('GM rises onto the shelf before LK can wake or roll out',()=>{
  for(const dir of [-1,1])for(const phase of [0,1])for(const button of ['AWAKEN','A']){
    for(const lane of [{dir},{dir,gap:15,height:161,room:90,left:26},
        {dir,gap:95,height:195,room:132}]){
      const live=run(lane,phase,false,button);
      const info=JSON.stringify({lane,phase,button,live});
      assert.deepEqual(live.casts,[],info);
      assert.deepEqual(live.free,[],info);
      assert.deepEqual(live.hits.map(h=>h.slice(1,3)),[
        ['GM','RSI_JUMP_COMBO_Z'],['GM','RSI_COMBO_Z'],['GM','ESI_COMBO_ZZ']
      ],info);
      assert.ok(live.hits[0][3],info);
      assert.equal(live.hits[1][4],dir>0?0:2,info);
      assert.equal(live.hits[2][5],dir>0?0:2,info);
      assert.ok(live.presses[0].includes('UP'),info);
    }
    const wait=run({dir},phase,true,button);
    assert.equal(wait.casts[0]?.[1],'LK',JSON.stringify(wait));
    if(button==='A')assert.equal(wait.casts[0][2],21217);
  }
});

test('GM keeps 82X and the landing jab with enough lower floor for the carry',()=>{
  for(const dir of [-1,1])for(const phase of [0,1]){
    const live=run({dir,open:true,room:114,height:178,gap:40},phase,false,'A');
    const info=JSON.stringify(live);
    assert.deepEqual(live.casts,[],info);
    assert.deepEqual(live.free,[],info);
    assert.deepEqual(live.hits.map(h=>h[2]),['RSI_JUMP_COMBO_X','RSI_COMBO_Z','ESI_COMBO_ZZ'],info);
    assert.ok(live.hits[0][3],info);
  }
});

test('GM checks the overhead platform, the approach and the stop owner',()=>{
  function plan(lane={},change={},stage=map) {
    const {gm,lk}=setup(lane);
    return createSuspendedCatch().keys(gm,{...lk,...change},stage,1,[]);
  }
  assert.deepEqual(plan(),['UP']);
  for(const lane of [{owner:'other'},{left:21},{room:46}])
    assert.equal(plan(lane),null,JSON.stringify(lane));
  for(const change of [{vx:20},{superArmor:true},{wayOfSword:{state:-2}}])
    assert.equal(plan({},change),null,JSON.stringify(change));
  const open={...map,lines:map.lines.filter(l=>l!==deck)};
  assert.equal(plan({},{},open),null);
});
