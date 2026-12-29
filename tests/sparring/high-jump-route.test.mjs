import test from 'node:test';
import assert from 'node:assert/strict';
import {createHighJump} from '../../packages/combat-core/sparring-high-jump.mjs';
import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';

const scene=assets.forScene('elder-wally-castle-center-stage4');
const {profiles,presets,map,commonBuffs,versions}=scene;
const {native,samplers}=await scene.createRuntime();
const seed=2016;
function game(id,x=-475,foeX=-85,lower=false) {
  const sim=createSimulation({
    actors:[
      {id:'me',team:0,professionId:id,lineId:4,position:[x,720,-187],facing:x>foeX?-1:1,loadout:createSparringLoadout(id)},
      {id:'them',team:1,professionId:'RF',lineId:lower?4:1,position:[foeX,lower?720:1200,-187],facing:-1,loadout:createSparringLoadout('RF')},
    ],
    seed,profiles,presets,profile:profiles[id],preset:{...presets[id],onlineMatch:true},map,commonBuffs,versions,
    ...samplers,nativeGeometry:native.geometry,nativeCommands:native.commands,nativeSkills:native.skills,
    nativeSkillValues:native.skillValues,nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical,
  });
  for(const a of sim.state.actors)sim.enter(a,'RSI_WAIT','practice');
  return sim;
}
const packet=(held,prev)=>({held,pressed:held.filter(k=>!prev.includes(k)),released:prev.filter(k=>!held.includes(k))});

// Wally's Castle Center has a long floor directly below a platform 480
// units higher. Exercise the input path with the authored lane and samplers.
function run(id,dir,kind){
  const retreat=kind==='evade';
  const sim=retreat?game(id,0,-330*dir,true):game(id,-475*dir,-85*dir);
  const [me,them]=sim.state.actors;
  if(retreat)sim.grantBuff(them,them,18,5);
  me.mp=them.mp=0;
  sim.step(1/60,{},{snapshot:false});
  sim.drainEvents();
  if(retreat)assert.ok(them.superArmor);
  const jump=createHighJump({combatProfile:actor=>sim.profileFor(actor)});
  const toward=dir>0?'RIGHT':'LEFT', back=dir>0?'LEFT':'RIGHT';
  const trail=[];
  let previous=[],peak=me.y,hit=false,landed=false;
  for(let f=0;f<60;f++){
    const planned=jump.keys(me,them,map,f,previous,[],[]);
    const held=kind==='straight'?[[],[toward],[],[toward],[toward,'UP']][f]??[toward]:
      planned??(previous.includes('Z')?['DOWN']:[]);
    trail.push(held);
    sim.step(1/60,{me:packet(held,previous)},{snapshot:false});
    previous=held;
    peak=Math.max(peak,me.y);
    if(sim.drainEvents().some(e=>e.type==='hit' && e.actorId===me.id && e.targetId===them.id && e.amount>0))hit=true;
    if(me.grounded&&f>8){landed=true;break;}
  }
  assert.ok(landed);
  if(kind==='straight'){
    assert.ok(peak<1200);
    assert.equal(me.lineId,4);
    return;
  }
  assert.deepEqual(trail.slice(0,4),[[toward],[],[toward],[toward,'UP']]);
  assert.ok(trail.some(keys=>keys.includes(back)));
  assert.equal(me.lineId,1);
  if(retreat){
    assert.ok(me.x*dir>200 && peak>=1200);
    assert.ok(!hit && !trail.flat().includes('Z'));
  } else {
    assert.ok(trail.some(keys=>keys.includes('Z')));
    assert.ok(hit && them.hp<them.hpMax);
  }
}
for(const id of ['RF','LK','GM']){
  for(const dir of [1,-1])test(id+' reverses a dash jump and strikes the upper deck on side '+dir,()=>{
    run(id,dir,'pursue');
  });
  test(id+' reaches high ground away from armor without spending a skill',()=>run(id,1,'evade'));
  test(id+' cannot reach the same deck with a straight dash jump',()=>run(id,1,'straight'));
}

test('a different lane, a locked jump, an active skill or a protected target blocks the ascent',()=>{
  const sim=game('RF'),[a,b]=sim.state.actors;
  const jump=createHighJump({combatProfile:actor=>sim.profileFor(actor)});
  assert.equal(jump.keys(a,{...b,z:b.z+120},map,0,[],[]),null);
  assert.equal(jump.keys({...a,canNotJumpTime:1},b,map,1,[],[]),null);
  assert.equal(jump.keys(a,b,map,2,[],['S']),null);
  assert.equal(jump.keys(a,{...b,superArmor:true},map,3,[],[]),null);
  assert.deepEqual(jump.keys(a,b,map,4,[],[]),['RIGHT']);
  assert.equal(jump.keys(a,{...b,grounded:false},map,5,['RIGHT'],[]),null);
});

test('high ground gives room to sidestep above a funded opponent without blocking an attack',()=>{
  const sim=game('RF',-250,0);
  const [low,high]=sim.state.actors;
  const jump=createHighJump({combatProfile:actor=>sim.profileFor(actor)});
  low.mp=0;
  assert.equal(jump.keys(high,low,map,1,[],['DOWN']),null);
  low.mp=150;
  let previous=[];
  const initial=high.x;
  for(let frame=2;frame<=16;frame++){
    const held=jump.keys(high,low,map,frame,previous,['DOWN']);
    assert.ok(held && !held.includes('DOWN'));
    sim.step(1/60,{them:packet(held,previous)},{snapshot:false});
    sim.drainEvents();
    assert.equal(high.lineId,1);
    previous=held;
  }
  assert.ok(high.x>initial+60);
  assert.equal(jump.keys(high,low,map,17,previous,['DOWN']),null,'read window expires');
  jump.reset();
  assert.equal(jump.keys(high,low,map,18,previous,['Z']),null);
  assert.equal(jump.keys(high,low,map,19,previous,['AWAKEN']),null);
});

// Only the initial resource and physical Awakening input are supplied.
// The full controller must use the remaining stop to connect before it ends.
for (const id of ['RF','LK','GM']) test(id+' converts a live Awakening stop into an upper-platform catch',()=>{
  const sim=game(id), [me,them]=sim.state.actors;
  me.mp=0;
  me.awakening.orbs=1;
  them.mp=120;
  const ai=createSparringAI(id,{seed,skillAvailability:i=>sim.skillAvailability(me.id,i),
    combatProfile:actor=>sim.profileFor(actor)});
  sim.step(1/60,{me:packet(['AWAKEN'],[])},{snapshot:false});
  let events=sim.drainEvents(),caught=false,confirmed=false;
  for(let frame=0;frame<120&&!confirmed;frame++){
    const input=ai.input(me,them,events,map);
    const frozen=them.worldStop>0 && them.sourceStopQueues.world.at(-1)?.sourceId===me.id;
    sim.step(1/60,{me:input},{snapshot:false});
    events=sim.drainEvents();
    if(!events.some(e=>e.type==='hit' && e.actorId===me.id && e.targetId===them.id && e.amount>0))continue;
    if(!caught){
      assert.ok(frozen);
      assert.equal(me.state,'RSI_JUMP_COMBO_Z');
      caught=true;
    } else if(me.lineId===1 && me.state==='RSI_COMBO_Z')confirmed=true;
  }
  assert.ok(caught && confirmed,'hit before the freeze expires and follow with a grounded Z');
});
