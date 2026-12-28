import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {NullEngine,Quaternion,Scene} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {createActorView,getActorNativePoints} from '../../apps/web/actor-presentation.mjs';
import {nativeSequenceRenderOrder,setNativeSequenceRenderOrderFields} from '../../apps/web/native-sequence-render-order.mjs';

const assets=resolve(characterAssets,'de');
const file=resolve(assets,'fx/index.json');
test('static stars keep the native child ordinal, material, hierarchy world and lookups with one drawable clone',{
 skip:skipModelTest('de')
},async t=>{
 const engine=new NullEngine(),scene=new Scene(engine);
 scene.useRightHandedSystem=true;
 t.after(()=>{scene.dispose();engine.dispose();});
 const templates=JSON.parse(readFileSync(file,'utf8')).templates;
 for(const name of ['ATT_Stardust_Shower_Ball_P04','ATT_Stardust_Shower_Ball_P05','ATT_Stardust_Shower_Ball_P06']){
  const container=await loadPoseContainer(scene,resolve(assets,templates[name].glb),{embeddedTextures:true});
  const create=(id,compactStaticFx)=>createActorView(container,scene,id,.01,null,
    {cloneMaterials:false,omitRigidPickingCache:true,compactStaticFx});
  const a=create('ordinary',false),b=create('compact',true);
  assert.equal(a.meshes.length,2);
  assert.equal(b.meshes.length,1,name);
  assert.equal(b.nativeChildOffset,1);
  assert.equal(scene.meshes.length,3);
  assert.equal(b.meshes[0].parent,b.root);
  assert.ok(b.meshes[0].material===a.meshes[1].material&&b.meshes[0].geometry===a.meshes[1].geometry);
  const names=[...a.nodesBySourceName.keys()];
  for(const angle of [.1,1.03,-.52]){
   scene.incrementRenderId();
   for(const v of [a,b]){
    v.root.rotationQuaternion=Quaternion.RotationYawPitchRoll(angle,.28,-.41);
    v.root.position.set(1.37,2.22,-7.3);v.root.scaling.set(.03,-.02,.01);
    setNativeSequenceRenderOrderFields(v.meshes,21,[3,4,-8],[0,1,-2],17,3,v.nativeChildOffset);
   }
   assert.deepEqual(nativeSequenceRenderOrder(b.meshes[0]),nativeSequenceRenderOrder(a.meshes[1]));
   assert.deepEqual(b.meshes[0].computeWorldMatrix(true).m,a.meshes[1].computeWorldMatrix(true).m);
   assert.deepEqual(getActorNativePoints(b,names),getActorNativePoints(a,names));
  }
  b.dispose();assert.equal(scene.meshes.length,2);
  assert.ok(!a.meshes[1].isDisposed()&&!a.meshes[1].geometry.isDisposed());
  a.dispose();
  const base=container.transformNodes[0];
  base.position.x=.01;
  const fallback=create('translated',true);
  assert.equal(fallback.meshes.length,2);
  assert.equal(fallback.nativeChildOffset,0);
  fallback.dispose();base.position.x=0;
  const observed=container.meshes[0].onClonedObservable.add(()=>{});
  const other=create('observed',true);
  assert.equal(other.meshes.length,2);
  other.dispose();container.meshes[0].onClonedObservable.remove(observed);
  assert.equal(scene.meshes.length,0);
  assert.equal(scene.transformNodes.length,0);
  container.dispose();
 }
});
