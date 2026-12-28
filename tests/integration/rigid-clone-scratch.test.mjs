import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {AssetContainer,Mesh,MeshBuilder,NullEngine,Ray,Scene,Vector3} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {cloneRigidBoundsWithoutVertexCache} from '../../apps/web/clone-rigid-bounds-v79.mjs';

function fixture(t){
 const engine=new NullEngine(),scene=new Scene(engine);
 scene.useRightHandedSystem=true;
 t.after(()=>{scene.dispose();engine.dispose();});
 return scene;
}
function sample(scene,container,source,enabled=true){
 let cloud;
 const mesh=cloneRigidBoundsWithoutVertexCache(container,scene,()=>{
  const copy=source.clone('clone',null,true);
  cloud=copy._internalAbstractMeshDataInfo._positions;
  return copy;
 },{enabled:true,reusePickingCloud:enabled});
 assert.equal(mesh._internalAbstractMeshDataInfo._positions,null);
 assert.ok(cloud.length>0);
 assert.equal(mesh.geometry,source.geometry);
 assert.equal(mesh._getData,Mesh.prototype._getData);
 assert.equal(Object.hasOwn(mesh,'_getData'),false);
 return {mesh,cloud};
}
function bounds(mesh){
 mesh.computeWorldMatrix(true);
 const {boundingBox:b,boundingSphere:s}=mesh.getBoundingInfo();
 return [b.minimum.asArray(),b.maximum.asArray(),b.minimumWorld.asArray(),b.maximumWorld.asArray(),s.centerWorld.asArray(),s.radiusWorld];
}

test('only the detached same-geometry cloud is lent again, preserving stock picking and refresh',t=>{
 const scene=fixture(t),container=new AssetContainer(scene),source=MeshBuilder.CreateBox('source',{},scene);
 container.meshes=[source];source.position.set(2,3,4);source.scaling.set(3,2,1);source.refreshBoundingInfo(true,true);
 const original=source._internalAbstractMeshDataInfo._positions,values=original.map(p=>p.asArray());
 const baseline=sample(scene,container,source,false),a=sample(scene,container,source),b=sample(scene,container,source);
 assert.notEqual(a.cloud,original);assert.notEqual(a.cloud,baseline.cloud);
 assert.equal(b.cloud,a.cloud);assert.deepEqual(b.cloud.map(p=>p.asArray()),values);
 assert.equal(source._internalAbstractMeshDataInfo._positions,original);
 assert.deepEqual(original.map(p=>p.asArray()),values);
 assert.deepEqual(bounds(b.mesh),bounds(baseline.mesh));
 const ray=new Ray(new Vector3(2,3,-10),new Vector3(0,0,1));
 const first=ray.intersectsMesh(baseline.mesh),second=ray.intersectsMesh(b.mesh);
 assert.ok(first.hit&&second.hit);assert.deepEqual(second.pickedPoint.asArray(),first.pickedPoint.asArray());
 b.mesh.refreshBoundingInfo(true,true);
 const rebuilt=b.mesh._internalAbstractMeshDataInfo._positions;
 assert.notEqual(rebuilt,b.cloud);assert.deepEqual(rebuilt.map(p=>p.asArray()),values);
 const other=MeshBuilder.CreateBox('other',{},scene);container.meshes=[other];
 assert.notEqual(sample(scene,container,other).cloud,b.cloud);
});

test('observer, custom callback, dynamic vertices and failed loan preserve isolation',t=>{
 const scene=fixture(t),container=new AssetContainer(scene),source=MeshBuilder.CreateSphere('source',{segments:5},scene);
 container.meshes=[source];
 const run=()=>sample(scene,container,source),first=run(),stock=scene.pushGeometry;
 let held;
 const observer=source.onClonedObservable.add(mesh=>{held=mesh._internalAbstractMeshDataInfo._positions;});
 const observed=run();assert.equal(observed.cloud,held);assert.notEqual(held,first.cloud);
 source.onClonedObservable.remove(observer);
 let escaped;
 assert.throws(()=>cloneRigidBoundsWithoutVertexCache(container,scene,()=>{
  escaped=source.clone('escaped',null,true);throw Error('interrupted');
 },{enabled:true,reusePickingCloud:true}),/interrupted/);
 assert.equal(scene.pushGeometry,stock);assert.equal(Object.hasOwn(scene,'pushGeometry'),false);
 const loan=escaped._internalAbstractMeshDataInfo._positions;
 assert.equal(loan,first.cloud);assert.notEqual(run().cloud,loan);
 assert.equal(escaped._internalAbstractMeshDataInfo._positions,loan);
 const custom=scene.pushGeometry=function(...args){return stock.apply(this,args);};
 assert.notEqual(run().cloud,run().cloud);assert.equal(scene.pushGeometry,custom);delete scene.pushGeometry;
 const moving=MeshBuilder.CreateBox('moving',{updatable:true},scene);container.meshes=[moving];
 assert.notEqual(sample(scene,container,moving).cloud,sample(scene,container,moving).cloud);
});

const assets=resolve(characterAssets,'de');
const file=resolve(assets,'fx/index.json');
test('real DE P05 and P06 repeat all native coordinates, bounds and material references',{
 skip:skipModelTest('de'),
},async t=>{
 const scene=fixture(t),templates=JSON.parse(readFileSync(file,'utf8')).templates;
 for(const suffix of ['P05','P06']){
  const row=templates['ATT_Stardust_Shower_Ball_'+suffix];
  const container=await loadPoseContainer(scene,resolve(assets,row.glb),{embeddedTextures:true});
  const source=container.meshes.find(mesh=>mesh.getTotalVertices()>0);
  const baseline=sample(scene,container,source,false),a=sample(scene,container,source),b=sample(scene,container,source);
  assert.equal(a.cloud,b.cloud);assert.notEqual(b.cloud,baseline.cloud);
  assert.equal(b.cloud.length,source.getTotalVertices());
  assert.deepEqual(b.cloud.map(p=>p.asArray()),baseline.cloud.map(p=>p.asArray()));
  assert.equal(b.mesh.material,baseline.mesh.material);assert.deepEqual(bounds(b.mesh),bounds(baseline.mesh));
  for(const {mesh} of [baseline,a,b])mesh.dispose();
  container.dispose();
 }
});
