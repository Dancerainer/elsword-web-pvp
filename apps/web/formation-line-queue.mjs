import {Engine,Mesh,SubMesh} from '@babylonjs/core';

const lines=new WeakMap();
const packed={worlds:new Float32Array(8*16),colors:new Float32Array(8*6*4),passes:0};
// Eight Line12 billboards, two child world matrices and one colour each.
const pairWorlds=new Float32Array(8*32),pairColors=new Float32Array(8*4);
const pairs=Array.from({length:9},(_,n)=>n>1?{worlds:pairWorlds.subarray(0,n*32),colors:pairColors.subarray(0,n*4)}:null);
let drawing=false;

// Registration belongs to the private Line05 / Line12 shaders. Profession
// views can own different programs while using the same cached GLB source.
// Never join by mesh name, URL, geometry size or image dimensions alone.
export function registerFormationLine(mesh,source,material,layers,paired=false){
 const vertices=paired?558:828;
 if(paired&&layers.parts.mesh!==mesh)return;
 const sub=mesh.subMeshes?.[0];
 if(Engine.Version!=='9.29.0'||!sub||mesh.subMeshes.length!==1||!mesh.isUnIndexed||
    !mesh.geometry||mesh.getTotalVertices()!==vertices||mesh.getTotalIndices()||
    !source.albedoTexture||source.albedoTexture!==material.albedoTexture)return;
 layers.lineBatch=null;
 lines.set(sub,{mesh,geometry:mesh.geometry,source,material,layers,paired,vertices,
  binds:material.onBindObservable.observers.length,unbinds:material.onUnBindObservable.observers.length,
  bind:material.bindForSubMesh,ready:material.isReady});
}
export function unregisterFormationLine(mesh){
 const sub=mesh.subMeshes?.[0];
 if(sub)lines.delete(sub);
}

function compatible(row,sub,first,passes,effect){
 const {mesh:m,material:a}=row,info=m._internalMeshDataInfo;
 return row.paired===first.paired&&(!row.paired||a===first.material&&row.layers.uv.x===0&&row.layers.uv.y===0)&&
  row.source===first.source&&row.geometry===first.geometry&&m.geometry===row.geometry&&
  m.material===a&&sub.getMaterial()===a&&a.albedoTexture===row.source.albedoTexture&&
  a._textures.nativeTexture===a.albedoTexture&&m.subMeshes.length===1&&m.subMeshes[0]===sub&&
  m.isUnIndexed&&sub.verticesStart===0&&sub.verticesCount===row.vertices&&m.isEnabled()&&m.isVisible&&m.visibility===1&&
  m.alphaIndex===first.mesh.alphaIndex&&m.sideOrientation===first.mesh.sideOrientation&&m.layerMask===first.mesh.layerMask&&
  m._instanceDataStorage.overridenInstanceCount===passes&&!m.instances.length&&!m.hasThinInstances&&
  !m.skeleton&&!m.morphTargetManager&&!m.bakedVertexAnimationManager&&!m.hasLODLevels&&
  m.render===Mesh.prototype.render&&sub.render===SubMesh.prototype.render&&
  !m.renderOutline&&!m.renderOverlay&&!m._edgesRenderer?.isEnabled&&!m._occlusionDataStorage?.occlusionType&&
  !info._onBeforeRenderObservable?.hasObservers()&&!info._onBeforeBindObservable?.hasObservers()&&
  !info._onBeforeDrawObservable?.hasObservers()&&!info._onAfterRenderObservable?.hasObservers()&&
  a.alpha===1&&a.alphaMode===Engine.ALPHA_COMBINE&&a.disableDepthWrite&&!a.forceDepthWrite&&!a.backFaceCulling&&
  !a.needDepthPrePass&&!a.separateCullingPass&&!a.disableColorWrite&&!a.depthFunction&&!a.stencil.enabled&&
  !a.zOffset&&!a.zOffsetUnits&&a.fillMode===0&&!a.isFrozen&&!a.customShaderNameResolve&&
  !a.clipPlane&&!a.clipPlane2&&!a.clipPlane3&&!a.clipPlane4&&!a.clipPlane5&&!a.clipPlane6&&
  a.bindForSubMesh===row.bind&&a.isReady===row.ready&&
  a.onBindObservable.observers.length===row.binds&&a.onUnBindObservable.observers.length===row.unbinds&&
  !sub._drawWrapperOverride&&sub._drawWrapper._wasPreviouslyReady&&sub.effect===effect;
}

// The original children are never registered. In a tied sequence the packed
// mesh is disabled and its two independent submeshes draw as usual.
function drawPaired(sorted,index,first,passes,effect){
 if((passes!==undefined&&passes!==0)||lines.get(sorted[index+1]).material!==first.material)return 0;
 let count=0;
 for(;count<8&&index+count<sorted.length;count++){
  const sub=sorted[index+count],row=lines.get(sub);
  if(!row||!compatible(row,sub,first,passes,effect))break;
 }
 if(count<2)return 0;
 const batch=pairs[count];
 drawing=true;
 try{
  for(let i=0;i<count;i++){
   const state=lines.get(sorted[index+i]).layers;
   // Read the two original child worlds at draw time, after the scene's
   // render ID changes. The billboard root alone is not a substitute.
   batch.worlds.set(state.parts.sampleWorlds(),i*32);
   state.color.toArray(batch.colors,i*4);
  }
  first.layers.lineBatch=batch;
  first.mesh.overridenInstanceCount=count;
  sorted[index].render(true);
  return count;
 }finally{
  first.mesh.overridenInstanceCount=passes;
  first.layers.lineBatch=null;
  drawing=false;
 }
}

// Only called in a validated, already sorted transparent draw loop. Retain
// every mesh's culling and sort position. The first other item ends the run.
// Line05 uses two passes per faded layer. Line12 uses two part worlds per line.
export function drawFormationLines(sorted,index){
 const lead=sorted[index],first=lines.get(lead);
 if(!first||drawing||index+1>=sorted.length||!lines.has(sorted[index+1]))return 0;
 const mesh=first.mesh,passes=mesh._instanceDataStorage.overridenInstanceCount,effect=lead.effect;
 if(!effect?.isReady())return 0;
 if(first.paired)return drawPaired(sorted,index,first,passes,effect);
 if(passes!==2&&passes!==4&&passes!==6)return 0;
 let count=0;
 for(;count<8&&index+count<sorted.length;count++){
  const sub=sorted[index+count],row=lines.get(sub);
  if(!row||!compatible(row,sub,first,passes,effect))break;
  row.mesh.getWorldMatrix().copyToArray(packed.worlds,count*16);
  const base=count*passes*4,colors=row.layers.colors;
  for(let i=0;i<passes*4;i++)packed.colors[base+i]=colors[i];
 }
 if(count<2)return 0;
 drawing=true;packed.passes=passes;
 first.layers.lineBatch=packed;
 try{
  mesh.overridenInstanceCount=count*passes;
  lead.render(true);
  return count;
 }finally{
  mesh.overridenInstanceCount=passes;
  first.layers.lineBatch=null;
  drawing=false;
 }
}
