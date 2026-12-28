import test from 'node:test';
import assert from 'node:assert/strict';
import ravenIndex from '../../contracts/rf-awakening-bead-fx-v15.json' with {type:'json'};
import {createAwakeningBeadView} from '../../apps/web/awakening-bead.mjs';
import {createSwordHudParticleController,SWORD_HUD_TEMPLATES} from '../../apps/web/way-of-sword-particles.mjs';

// Only count submissions. The original HUD controllers and particle clocks
// run normally, without a browser or image downloads.
function fixture(){
  const calls={clear:0,draw:0,viewport:0,writes:0};
  const gl=new Proxy({
    clear(){calls.clear++;},drawArrays(){calls.draw++;},viewport(){calls.viewport++;},
    getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,
  },{get:(target,key)=>target[key]??(()=>({}))});
  const dataset=new Proxy({},{set(target,key,value){calls.writes++;target[key]=value;return true;}});
  const canvas={style:{},dataset,getContext:()=>gl,setAttribute(){},addEventListener(){},removeEventListener(){},remove(){}};
  class Image {set src(url){if(url)queueMicrotask(()=>this.onload?.());}}
  return {calls,dataset,options:{document:{defaultView:{Image},createElement:()=>canvas},host:{append(){}}}};
}

function swordFixture(){
  const index={swordHudAnchors:{blue:[10,20,0],red:[20,10,0]},templates:{}};
  for(const name of SWORD_HUD_TEMPLATES)index.templates[name]={name,kind:'particle',events:[],unsupported:[],
    textures:{test:{file:'spark.png'}},fields:{particleType:'PT_2D_PLANE',Emitrate:20,NumParticles:1,Lifetime:.2,
      SourceBlendMode:'D3DBLEND_SRCALPHA',DestBlendMode:'D3DBLEND_DESTALPHA'}};
  const actor=state=>({id:'a',professionId:'LK',wayOfSword:{state,point:120},wayOfSwordLimits:{vigor:4800,destruction:-4800}});
  return {index,controllerFactory:createSwordHudParticleController,active:actor(2),idle:actor(0)};
}

for(const kind of ['bead','sword'])test(kind+' HUD clears once while empty and resumes all passes after a delayed birth',async t=>{
  const {active,idle,...source}=kind==='bead'?{index:ravenIndex,active:3,idle:0}:swordFixture();
  const {calls,dataset,options}=fixture();
  const view=await createAwakeningBeadView({...options,...source});
  t.after(()=>view.dispose());
  assert.equal(view.proof().ready,true);
  view.render(0,idle);view.render(.1,idle);
  assert.deepEqual(calls,{clear:1,draw:0,viewport:1,writes:2});
  view.render(0,active);
  assert.equal(dataset.active,'true');assert.equal(dataset.particles,'0');
  assert.equal(calls.clear,1);
  view.render(.05,active);
  assert.ok(view.runtime.count>0);assert.equal(dataset.particles,String(view.runtime.count));
  assert.equal(calls.clear,2);assert.equal(calls.draw,3);
  view.render(0,active);
  assert.equal(calls.clear,3);assert.equal(calls.draw,6);
  view.render(0,idle);view.render(.1,idle);
  assert.equal(dataset.active,'false');assert.equal(dataset.particles,'0');
  assert.equal(calls.clear,4);assert.equal(calls.draw,6);
  view.render(.05,active);assert.equal(calls.draw,9);
  view.clear();view.render(0,idle);view.render(0,idle);
  assert.equal(calls.clear,6);assert.equal(view.proof().particles,0);
});

test('an empty HUD reconfigures and clears the new drawing buffer when DPR changes',async t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'devicePixelRatio');
  t.after(()=>{if(original)Object.defineProperty(globalThis,'devicePixelRatio',original);else delete globalThis.devicePixelRatio;});
  const {calls,options}=fixture();
  const view=await createAwakeningBeadView({...options,index:ravenIndex});
  t.after(()=>view.dispose());
  for(const ratio of [1,1,2,2]){
    Object.defineProperty(globalThis,'devicePixelRatio',{value:ratio,configurable:true});
    view.render(0,0);
  }
  assert.deepEqual(calls,{clear:2,draw:0,viewport:2,writes:2});
});
