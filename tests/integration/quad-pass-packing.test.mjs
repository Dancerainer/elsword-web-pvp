import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine,Scene,FreeCamera,Vector3} from '@babylonjs/core';
import {createEffectsView} from '../helpers/effects-view-ready.mjs';
import {createProfessionEffects} from '../../apps/web/profession-effects.mjs';
import {profile,visualIndex} from '../helpers/rf-passive-fixture-v12.mjs';
import {nativeSequenceRenderOrder} from '../../apps/web/native-sequence-render-order.mjs';

const name='RavenHandFireP03';
async function fixture(t){
  const engine=new NullEngine(),scene=new Scene(engine);
  new FreeCamera('quad-camera',new Vector3(0,0,10),scene);
  const template=structuredClone(visualIndex.templates[name]);
  Object.assign(template.fields,{DrawCount:5,NumParticles:4,TriggerCount:4,Emitrate:180,Lifetime:1});
  const make=()=>createEffectsView({scene,engine,index:{templates:{[name]:template}},
    profile:{...profile,states:{},skillCatalog:[],damageEffects:{},buffTemplates:{},
      resourceOnlyEffectSets:[],resourceOnlyTemplates:[]},samplers:{},loadout:[]});
  const views={a:await make(),b:await make()},fx=createProfessionEffects(views,'a');
  t.after(()=>{fx.clear();scene.dispose();engine.dispose();});
  const state={actors:Object.keys(views).map(id=>({id,professionId:id,facing:1,awakening:{remaining:0,orbs:0}})),effects:[]};
  const start=(id,z)=>fx.event({type:'effectStarted',effectId:id,actorId:id,name,definition:{},
    birthAnchor:{position:[0,0,z],facing:1}},state);
  const batches=()=>scene.meshes.filter(m=>m.name.startsWith('native-particle:'+name+'|')&&m.isEnabled()&&m.thinInstanceCount>0);
  const rows=()=>batches().flatMap(m=>Array.from({length:m.thinInstanceCount},(_,i)=>[
    ...m._thinInstanceDataStorage.matrixData.slice(i*16,i*16+16),
    ...m._userThinInstanceBuffersStorage.data.fxColor.slice(i*4,i*4+4)]));
  return {fx,views,state,start,batches,rows};
}

test('one upload retains five complete texture passes, colors, order and live rows across growth',async t=>{
  const {fx,views,state,start,batches,rows}=await fixture(t);
  start('a',0);
  for(let tick=0;tick<3;tick++){
    fx.step(1/60,state);
    views.a.render();
    const expected=rows();
    const bounds=mesh=>{
      const {boundingBox:box,boundingSphere:sphere}=mesh.getBoundingInfo();
      return [...box.minimumWorld.asArray(),...box.maximumWorld.asArray(),...sphere.centerWorld.asArray(),sphere.radiusWorld];
    };
    const expectedBounds=bounds(batches()[0]);
    assert.equal(batches().length,5);
    assert.ok(expected.length>=10);
    fx.render();
    assert.equal(batches().length,1);
    assert.deepEqual(bounds(batches()[0]),expectedBounds);
    assert.deepEqual(rows(),expected);
  }
  fx.clear();assert.deepEqual(rows(),[]);
});

test('matching emitter IDs from different runtimes preserve interleaved passes only when distances tie',async t=>{
  const {fx,state,start,batches}=await fixture(t);
  for(const z of [0,1000]){
    start('a',0);start('b',z);fx.step(1/60,state);fx.render();
    assert.equal(batches().length,z===0?10:2);
    if(z===0)assert.deepEqual(batches().map(m=>nativeSequenceRenderOrder(m).drawOrder).sort(),[0,0,1,1,2,2,3,3,4,4]);
    fx.clear();
  }
});
