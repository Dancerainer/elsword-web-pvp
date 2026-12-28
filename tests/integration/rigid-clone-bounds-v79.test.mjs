import test from 'node:test';
import assert from 'node:assert/strict';
import {AssetContainer,Mesh,MeshBuilder,NullEngine,Ray,Scene,Vector3} from '@babylonjs/core';
import {cloneRigidBoundsWithoutVertexCache} from '../../apps/web/clone-rigid-bounds-v79.mjs';

test('rigid clone keeps exact bounds/picking while omitting per-vertex clone objects; future refresh is stock',()=>{
 const engine=new NullEngine(),scene=new Scene(engine),source=MeshBuilder.CreateSphere('source',{segments:12},scene),container=new AssetContainer(scene);
 source.position.set(2,3,4);source.scaling.set(2,3,4);source.refreshBoundingInfo(true,true);source.computeWorldMatrix(true);
 container.meshes=[source];const sourceCloud=source._internalAbstractMeshDataInfo._positions,sourceValues=sourceCloud.map(p=>p.asArray()),positions=[...source.getVerticesData('position')];
 const originalAdd=scene.addMesh,originalRefresh=Mesh.prototype.refreshBoundingInfo;
 let ordinary,optimized;
 try{
  ordinary=source.clone('ordinary',null,true);
  optimized=cloneRigidBoundsWithoutVertexCache(container,scene,()=>source.clone('optimized',null,true),{enabled:true});
  assert.ok(ordinary._internalAbstractMeshDataInfo._positions.length>100);assert.equal(optimized._internalAbstractMeshDataInfo._positions,null);
  assert.equal(optimized._getData,Mesh.prototype._getData);assert.equal(Object.hasOwn(optimized,'_getData'),false,'stock constructor and mesh layout stay untouched');
  assert.equal(optimized.refreshBoundingInfo,originalRefresh);assert.equal(Object.hasOwn(optimized,'refreshBoundingInfo'),false);assert.equal(scene.addMesh,originalAdd);
  const bounds=m=>{const b=m.getBoundingInfo();return [b.boundingBox.minimum.asArray(),b.boundingBox.maximum.asArray(),b.boundingBox.minimumWorld.asArray(),b.boundingBox.maximumWorld.asArray(),b.boundingSphere.centerWorld.asArray(),b.boundingSphere.radiusWorld];};
  assert.deepEqual(bounds(optimized),bounds(ordinary));assert.deepEqual([...optimized.getVerticesData('position')],positions);
  const ray=new Ray(new Vector3(2,3,-10),new Vector3(0,0,1));
  for(const mesh of [ordinary,optimized]){mesh.computeWorldMatrix(true);const result=ray.intersectsMesh(mesh);assert.equal(result.hit,true);assert.ok(result.pickedPoint);}
  const a=ray.intersectsMesh(ordinary),b=ray.intersectsMesh(optimized);assert.equal(a.distance,b.distance);assert.deepEqual(a.pickedPoint.asArray(),b.pickedPoint.asArray());
  assert.equal(source._internalAbstractMeshDataInfo._positions,sourceCloud);assert.deepEqual(sourceCloud.map(p=>p.asArray()),sourceValues);
  optimized.refreshBoundingInfo(true,true);assert.deepEqual(optimized._internalAbstractMeshDataInfo._positions.map(p=>p.asArray()),ordinary._internalAbstractMeshDataInfo._positions.map(p=>p.asArray()),'future explicit refresh rebuilds the original cache normally');
 }finally{scene.dispose();engine.dispose();}
});

test('unknown/deforming clone paths fall back and synchronous failure restores every descriptor',()=>{
 const engine=new NullEngine(),scene=new Scene(engine),source=MeshBuilder.CreateBox('source',{},scene),container=new AssetContainer(scene);container.meshes=[source];
 const clone=()=>source.clone('copy',null,true),originalAdd=scene.addMesh,originalRefresh=Mesh.prototype.refreshBoundingInfo;
 try{
  container.skeletons=[{}];const bone=cloneRigidBoundsWithoutVertexCache(container,scene,clone,{enabled:true});assert.ok(bone._internalAbstractMeshDataInfo._positions.length);container.skeletons=[];
  source.refreshBoundingInfo=function(...args){return originalRefresh.apply(this,args);};const custom=cloneRigidBoundsWithoutVertexCache(container,scene,clone,{enabled:true});assert.ok(custom._internalAbstractMeshDataInfo._positions.length);delete source.refreshBoundingInfo;
  let failed;
  assert.throws(()=>cloneRigidBoundsWithoutVertexCache(container,scene,()=>{failed=new Mesh('interrupted',scene);throw Error('test interrupted');},{enabled:true}),/test interrupted/);
  assert.equal(scene.addMesh,originalAdd);assert.equal(Object.hasOwn(scene,'addMesh'),false);assert.equal(failed.refreshBoundingInfo,originalRefresh);assert.equal(Object.hasOwn(failed,'refreshBoundingInfo'),false);
  assert.equal(failed._getData,Mesh.prototype._getData,'no interception survives a failed constructor');
 }finally{container.skeletons=[];scene.dispose();engine.dispose();}
});
