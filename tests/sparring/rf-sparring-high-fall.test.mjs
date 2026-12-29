import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {createFrozenSpike} from '../../packages/combat-core/rf-sparring-frozen-descent.mjs';
import {requestActorStop,advanceActorStops} from '../../packages/combat-core/source-stop-queues-v53.mjs';
import {assets} from './combat-assets.mjs';

const seed=2016;
const scene=assets.forScene('sander-garpai-rock-pvp');
const {map,profiles,presets,commonBuffs,versions}=scene;
const {native,samplers}=await scene.createRuntime();

function setup({gap=302,rise=376,side=-1,stop=36,source='RF',across=988}={}){
  const lineId=2,x=(across-gap)*side,y=3080,z=0;
  const actors=['RF','LK'].map((professionId,i)=>({
    id:professionId,team:i,professionId,lineId,facing:i?-side:side,
    position:[x,y,z],loadout:createSparringLoadout(professionId)
  }));
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles.RF,preset:{...presets.RF,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
  const [self,foe]=sim.state.actors;
  sim.enter(self,'RSI_WAIT','Awakening recovery');
  Object.assign(self,{x,y,z,mp:15,hp:104020});
  self.awakening.remaining=50.116;
  sim.enter(foe,'RSI_JUMP_DOWN','falling under the upper shelf');
  Object.assign(foe,{grounded:false,lineId:null,lastTouchLineId:lineId,
    x:across*side,y:y+rise,z,vx:-412*side,vy:-632,mp:174,hp:209623,
    stateTime:9/60,animationTime:.15383});
  Object.assign(foe.wayOfSword,{point:-4684,state:-1});
  requestActorStop(foe,'world',stop/60,source);
  advanceActorStops(foe,0);
  return {sim,self,foe};
}

for(const side of [-1,1]) test('RF walks into a vertical spike under a high falling LK, facing '+side,()=>{
  for(const [button,gap,rise] of [['A',302,376],['D',240,345],['E',325,390],['S',270,360]]){
    const {sim,self,foe}=setup({gap,rise,side});
    const ai=createSparringAI('RF',{seed,skillAvailability:s=>sim.skillAvailability(self.id,s),
      combatProfile:a=>sim.profileFor(a)});
    const hits=[],casts=[],press=[],gaps=[],effects=new Map();
    let events=sim.drainEvents(),last=[];
    for(let i=0;i<96 && hits.length<4;i++){
      const input=ai.input(self,foe,events,map);
      const held=i%2?[button]:[];
      const frozen=foe.worldStop>0;
      if(input.pressed?.length)press.push(input.held.join('+'));
      if(!frozen && !foe.state.startsWith('RSI_DAMAGE_'))gaps.push(i);
      sim.step(1/60,{RF:input,LK:{held,pressed:held,released:last}},{snapshot:false});
      last=held;
      events=sim.drainEvents();
      for (const e of events) {
        if (e.type==='effectStarted')effects.set(e.effectId,e.name);
        if (e.type==='skillStarted' || e.type==='awakeningStarted')casts.push(e.actorId);
        if (e.type==='hit' && e.amount>0)
          hits.push([e.actorId,e.origin?.state??effects.get(e.origin?.id),frozen,self.lineId,foe.grounded]);
      }
    }
    assert.deepEqual(press.slice(0,5),[side>0?'RIGHT':'LEFT','UP','DOWN','DOWN+X','Z']);
    assert.deepEqual(gaps,[]);
    assert.deepEqual(casts,[]);
    assert.deepEqual(hits.map(([actor,move])=>[actor,move]),[
      ['RF','RSI_JUMP_COMBO_X'],['RF','DamageEffect_RF_COMBO_Z'],
      ['RF','RSI_COMBO_ZZ'],['RF','RSI_COMBO_ZZX']
    ]);
    assert.equal(hits[0][2],true);
    assert.equal(hits[1][3],2);
    assert.equal(hits[1][4],false);
    assert.ok(self.mp>15);
  }
});

test('A foreign stop, an intervening step or a protected LK rules out the spike',()=>{
  for(const opt of [{stop:26},{source:'ally'},{armor:true},{across:1080},{across:1005},{gap:380}]){
    const {self,foe}=setup(opt);
    if(opt.armor)foe.superArmor=true;
    assert.equal(createFrozenSpike().keys(self,foe,map,1,[],()=>null),null,JSON.stringify(opt));
  }
});

// The first X of ZZX can be the exact hit that fills Destruction.
// Compare both sword gauges with the same opponent mashing Roll.
for(const side of [-1,1]) test('RF checks Destruction before finishing ZZXX, facing '+side,()=>{
  for (const full of [true,false]) {
    const {sim,self,foe}=setup({side});
    foe.wayOfSword.point=full?-4684:-4500;
    const ai=createSparringAI('RF',{seed,skillAvailability:s=>sim.skillAvailability(self.id,s),
      combatProfile:a=>sim.profileFor(a)});
    let events=sim.drainEvents(),last=[],separation=0;
    const hits=[],jumps=[],casts=[];
    const away=side===1?'LEFT':'RIGHT';
    for(let i=0;i<170;i++){
      const input=ai.input(self,foe,events,map);
      const held=i%2?['A']:[];
      if (hits.length>=4 && input.pressed.includes('UP') && input.held.includes(away)) jumps.push(i);
      sim.step(1/60,{RF:input,LK:{held,pressed:held,released:last}},{snapshot:false});
      last=held;
      events=sim.drainEvents();
      for (const e of events) {
        if (e.type==='skillStarted') casts.push([e.actorId,e.skillId]);
        if (e.type==='hit' && e.amount>0) hits.push([e.origin?.state,foe.wayOfSword.state]);
      }
      separation=Math.max(separation,(foe.x-self.x)*side);
    }
    assert.deepEqual(hits[3],['RSI_COMBO_ZZX',full?-2:-1]);
    if (full) {
      assert.equal(hits.length,4);
      assert.equal(jumps.length,2);
      assert.ok(separation>1000);
      assert.deepEqual(casts,[['LK',21217]]);
    } else {
      assert.equal(hits[4][0],'RSI_COMBO_ZZXX');
      assert.equal(hits[5][0],'RSI_JUMP_COMBO_X');
      assert.deepEqual(casts,[]);
    }
  }
});
