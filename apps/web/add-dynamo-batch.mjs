import {Engine,Mesh,PBRMaterial,ShaderMaterial,SubMesh} from '@babylonjs/core';
import {RenderingGroup} from '@babylonjs/core/Rendering/renderingGroup.js';
import {nativeCharacterEdge} from './native-character-edge.mjs';
import {characterToonMaterial} from './character-toon-material.mjs';
import {sameTexture} from './rigid-material-groups.mjs';

const sizes=new Map([['lp',288],['mm',72],['de',1056]]);
const scenes=new WeakMap(),painter=RenderingGroup.PainterSortCompare,
  stockOpaque=RenderingGroup.prototype._renderOpaqueSorted,stockSorted=RenderingGroup._RenderSorted;

// Only the six rigid, unindexed, immutable copies from a single actor's
// original Dynamo are candidates. Keep every original in scene selection,
// including both its frustum test and its own animated weapon attachment.
function matchingGeometry(first,mesh,count){
  if(mesh.getTotalVertices()!==count||!mesh.isUnIndexed||mesh.getTotalIndices()||
    mesh.getVerticesDataKinds().length!==3||mesh.subMeshes.length!==1||
    mesh.subMeshes[0].verticesStart!==0||mesh.subMeshes[0].verticesCount!==count)return false;
  for(const kind of ['position','normal','uv']){
    const a=first.getVerticesData(kind),b=mesh.getVerticesData(kind);
    if(!a||a.length!==b?.length||mesh.getVertexBuffer(kind).isUpdatable())return false;
    for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))return false;
  }
  return true;
}

function sameToon(first,m){
  const a=characterToonMaterial(first),b=characterToonMaterial(m);
  return a&&b&&!a.rim&&!b.rim&&a.damage===b.damage&&a.invincible===b.invincible&&
    a.awakenedWeapon===b.awakenedWeapon&&(!a.damage||a.direction.every((n,i)=>n===b.direction[i]))&&
    first.albedoColor.equals(m.albedoColor)&&sameTexture(first.albedoTexture,m.albedoTexture)&&
    !m.unlit&&m.disableLighting&&!m.bumpTexture&&!m.opacityTexture&&!m.customShaderNameResolve;
}

function canDraw(run){
  const first=run.meshes[0],material=first.material,negative=first._getWorldMatrixDeterminant()<0;
  for(let i=0;i<6;i++){
    const mesh=run.meshes[i],sub=run.subs[i],m=mesh.material;
    if(m!==run.materials[i]||mesh.geometry!==run.geometry[i]||mesh.subMeshes?.length!==1||
      mesh.subMeshes[0]!==sub||sub.getMaterial()!==m||mesh.visibility!==1||
      mesh.skeleton||mesh.morphTargetManager||mesh.bakedVertexAnimationManager||
      mesh.hasThinInstances||mesh.instances.length||mesh.hasLODLevels||mesh.renderOverlay||
      mesh._edgesRenderer?.isEnabled||mesh._occlusionDataStorage?.occlusionType||
      mesh.render!==Mesh.prototype.render||sub.render!==SubMesh.prototype.render||
      mesh.sideOrientation!==first.sideOrientation||(mesh._getWorldMatrixDeterminant()<0)!==negative||
      m.alpha!==1||m.needDepthPrePass||m.backFaceCulling!==material.backFaceCulling||
      m.cullBackFaces!==material.cullBackFaces||m.sideOrientation!==material.sideOrientation||
      m.disableDepthWrite||m.separateCullingPass||m.fillMode!==0||m.zOffset||m.zOffsetUnits||
      m.depthFunction||m.stencil.enabled||m.disableColorWrite)return false;
    if(run.edges){
      const row=run.edges[i],source=run.sources[i];
      if(row.material!==m||!row.color.equals(run.edges[0].color)||
         source.outlineWidth!==run.sources[0].outlineWidth)return false;
    }else if(!sameToon(material,m))return false;
  }
  return true;
}

function createRun(scene,sources,edges=null){
  const meshes=(edges?edges.map(row=>row.edge):sources.slice()).sort((a,b)=>a.material.uniqueId-b.material.uniqueId);
  const first=meshes[0],proxy=new Mesh(first.name+':dynamo-batch',scene);
  proxy.setEnabled(false);proxy.isPickable=false;proxy.isUnIndexed=true;
  first.geometry.applyToMesh(proxy);proxy.material=first.material;proxy.sideOrientation=first.sideOrientation;
  // The disabled source has no transform of its own in the draw. Culling
  // orientation must include the actor's reflection, including facing flips.
  proxy._getWorldMatrixDeterminant=()=>first._getWorldMatrixDeterminant();
  return {sources,edges:edges&&meshes.map(m=>edges.find(edge=>edge.edge===m)),meshes,proxy,
    subs:meshes.map(m=>m.subMeshes[0]),geometry:meshes.map(m=>m.geometry),materials:meshes.map(m=>m.material)};
}

function submit(run,sorted,start,scene){
  for(let i=1;i<6;i++)if(sorted[start+i]!==run.subs[i])return false;
  if(!canDraw(run))return false;
  const proxy=run.proxy,sub=proxy.subMeshes[0],renderId=scene.getRenderId();
  // A separate submesh holds the INSTANCES variant. While it compiles, the
  // original draws remain ready, including when only some mounts are visible.
  if(!proxy.material.isReadyForSubMesh(proxy,sub,true))return false;
  if(run.lastRender===renderId)return false;
  run.lastRender=renderId;
  proxy._preActivate();
  for(const mesh of run.meshes)proxy._registerInstanceForRenderId(mesh,renderId);
  sub.render(false);
  return true;
}

function acquireQueue(scene){
  let state=scenes.get(scene);
  if(state)return state;
  const runs=new Map(),engine=scene.getEngine();
  let group,busy=false;
  function opaque(queue){
    if(busy||queue!==this._opaqueSubMeshes||this._opaqueSortCompareFn!==painter||
      RenderingGroup._RenderSorted!==stockSorted||scene._activeMeshesFrozenButKeepClipping||
      scene.needsPreviousWorldMatrices||engine.snapshotRendering||!engine.getCaps().instancedArrays||
      scene._isInIntermediateRendering()||scene.activeCameras?.length>1)return stockOpaque.call(this,queue);
    // Babylon 9.29 _RenderSorted's opaque branch, matching its stable sort
    // and draw order. Test actual adjacency after clipping, never assume that
    // the material IDs are consecutive. No public queue entries are replaced.
    busy=true;
    try{
      const sorted=queue.data.slice(0,queue.length).sort(painter);
      for(let i=0;i<sorted.length;i++){
        const sub=sorted[i],run=runs.get(sub);
        if(run&&submit(run,sorted,i,scene))i+=5;
        else sub.render(false);
      }
    }finally{busy=false;}
  }
  function restore(){if(group?._renderOpaque===opaque)group._renderOpaque=stockOpaque;}
  const observer=scene.onBeforeRenderingGroupObservable.add(info=>{
    if(info.renderingGroupId!==0||info.renderingManager!==scene.renderingManager)return;
    const current=info.renderingManager.getRenderingGroup(0);
    if(group!==current){restore();group=current;}
    if(group._renderOpaque===stockOpaque)group._renderOpaque=opaque;
  });
  state={runs,release(){
    if(runs.size)return;
    restore();scene.onBeforeRenderingGroupObservable.remove(observer);scenes.delete(scene);
  }};
  scenes.set(scene,state);return state;
}

export function installDynamoDraws(view,key,weapons){
  if(!sizes.has(key)||weapons.size!==6||!view.root||view.costume)return null;
  const scene=view.root.getScene(),engine=scene.getEngine();
  if(Engine.Version!=='9.29.0'||engine.webGLVersion!==2||!engine.getCaps().instancedArrays||engine.snapshotRendering)return null;
  const sources=[...weapons],edges=sources.map(nativeCharacterEdge);
  for(let i=0;i<6;i++){
    const mesh=sources[i],row=edges[i];
    if(!mesh.name.endsWith('_'+key.toUpperCase()+'_Dynamo0'+(i+1)+'_Unnamed')||
      !(mesh.material instanceof PBRMaterial)||!characterToonMaterial(mesh.material)||
      !(row?.material instanceof ShaderMaterial)||row.edge.geometry!==mesh.geometry||
      !matchingGeometry(sources[0],mesh,sizes.get(key)))return null;
  }
  const queue=acquireQueue(scene),runs=[createRun(scene,sources),createRun(scene,sources,edges)];
  for(const run of runs)queue.runs.set(run.subs[0],run);
  const observer=view.root.onDisposeObservable.addOnce(dispose);
  let disposed=false;
  function dispose(){
    if(disposed)return;
    disposed=true;view.root.onDisposeObservable.remove(observer);
    for(const run of runs){queue.runs.delete(run.subs[0]);run.proxy.dispose();}
    queue.release();
  }
  return {dispose};
}
