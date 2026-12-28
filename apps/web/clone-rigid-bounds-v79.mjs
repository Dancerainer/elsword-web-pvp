import {Engine,Geometry,Mesh,Scene,VertexBuffer} from '@babylonjs/core';
const stockAdd=Scene.prototype.addMesh,stockRefresh=Mesh.prototype.refreshBoundingInfo,stockData=Mesh.prototype._getData;
const stockPush=Scene.prototype.pushGeometry,stockApply=Geometry.prototype.applyToMesh,
 stockClone=Mesh.prototype.clone,stockCopy=Mesh.prototype._copySource;
const retired=new WeakMap();

// In 9.29 Geometry.applyToMesh sets the geometry and clears _positions, then
// calls Scene.pushGeometry. During stock cloning the last scene mesh is the
// new destination. Mesh._copySource assigns its source later, and the ready
// observable is constructed after refreshBoundingInfo. Never lend to an
// already constructed mesh, even when it has just been added to the scene.
function withRetiredClouds(scene,geometries,clone){
 const start=scene.meshes.length;
 function pushGeometry(geometry){
  const result=Reflect.apply(stockPush,this,arguments);
  if(this!==scene||arguments.length!==1||scene.meshes.length<=start||!geometries.has(geometry))return result;
  const mesh=scene.meshes[scene.meshes.length-1],data=mesh?._internalAbstractMeshDataInfo;
  if(data?._positions!==null||mesh._geometry!==geometry||mesh._scene!==scene||
     mesh._internalMeshDataInfo?._source!==null||Object.hasOwn(mesh,'onMeshReadyObservable')||
     Object.getPrototypeOf(mesh)!==Mesh.prototype||mesh._getData!==stockData||mesh.refreshBoundingInfo!==stockRefresh)return result;
  const cloud=retired.get(geometry)?.deref();
  if(cloud&&cloud.length===geometry.getTotalVertices()){
   // Exclusive loan. Even if the clone throws or escapes, this array will
   // never re-enter the pool until the ordinary retirement loop detaches it.
   retired.delete(geometry);data._positions=cloud;
  }
  return result;
 }
 Object.defineProperty(scene,'pushGeometry',{value:pushGeometry,writable:true,configurable:true});
 try{return clone();}
 finally{if(scene.pushGeometry===pushGeometry)delete scene.pushGeometry;}
}

/** Preserve stock Mesh properties, bounds, geometry and future picking.
 * Opt in only for synchronous, unexposed private FX prewarm clones. The
 * optional weak scratch can disappear between preparation batches. */
export function cloneRigidBoundsWithoutVertexCache(container,scene,clone,{enabled=false,reusePickingCloud=false}={}){
 if(!enabled||Engine.Version!=='9.29.0'||scene.addMesh!==stockAdd||
  Mesh.prototype.refreshBoundingInfo!==stockRefresh||Mesh.prototype._getData!==stockData||
  container.skeletons.length||container.meshes.some(mesh=>Object.getPrototypeOf(mesh)!==Mesh.prototype||
   mesh.skeleton||mesh.morphTargetManager||mesh.bakedVertexAnimationManager||mesh.refreshBoundingInfo!==stockRefresh||mesh._getData!==stockData))return clone();
 const sources=new Set(container.meshes),geometries=new Set(container.meshes.map(mesh=>mesh.geometry));
 const eligible=reusePickingCloud&&typeof WeakRef==='function'&&scene.pushGeometry===stockPush&&
  !Object.hasOwn(scene,'pushGeometry')&&Object.isExtensible(scene)&&Mesh.prototype._copySource===stockCopy&&
  container.meshes.every(mesh=>mesh.getScene()===scene&&mesh.clone===stockClone&&!mesh.metadata?.clone&&!mesh.onClonedObservable.hasObservers()&&
   (!mesh.geometry||Object.getPrototypeOf(mesh.geometry)===Geometry.prototype&&mesh.geometry.applyToMesh===stockApply&&
     mesh.geometry.getScene()===scene&&mesh.geometry.isReady()&&!mesh.geometry.isVertexBufferUpdatable(VertexBuffer.PositionKind)));
 const result=eligible&&container.meshes.some(mesh=>retired.has(mesh.geometry))?
   withRetiredClouds(scene,geometries,clone):clone();
 const roots=Array.isArray(result?.rootNodes)?result.rootNodes:result instanceof Mesh?[result]:[];
 for(const root of roots){
  const meshes=root.getChildMeshes();if(root instanceof Mesh)meshes.push(root);
  for(const mesh of meshes){
   if(sources.has(mesh)||Object.getPrototypeOf(mesh)!==Mesh.prototype||mesh.getScene()!==scene||!mesh.geometry||!geometries.has(mesh.geometry)||
    mesh.skeleton||mesh.morphTargetManager||mesh.bakedVertexAnimationManager||mesh.refreshBoundingInfo!==stockRefresh||mesh._getData!==stockData)continue;
   const data=mesh._internalAbstractMeshDataInfo,cloud=data?._positions;
   if(Array.isArray(cloud)&&cloud.length===mesh.getTotalVertices()){
    data._positions=null;
    if(eligible&&sources.has(mesh.source)&&mesh.source.geometry===mesh.geometry&&cloud.length&&
       !mesh.source.onClonedObservable.hasObservers()&&cloud!==mesh.source._internalAbstractMeshDataInfo._positions&&
       cloud!==mesh.geometry._positions)retired.set(mesh.geometry,new WeakRef(cloud));
   }
  }
 }
 return result;
}
