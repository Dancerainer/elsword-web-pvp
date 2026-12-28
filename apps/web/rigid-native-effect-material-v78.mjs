import {Engine,PBRMaterial,ShaderMaterial,Vector2,Vector4,Texture,TransformNode,
 PBRBRDFConfiguration,PBRClearCoatConfiguration,PBRIridescenceConfiguration,
 PBRAnisotropicConfiguration,PBRSheenConfiguration,PBRSubSurfaceConfiguration,DetailMapConfiguration} from '@babylonjs/core';
import '@babylonjs/core/Shaders/ShadersInclude/clipPlaneVertexDeclaration.js';
import '@babylonjs/core/Shaders/ShadersInclude/clipPlaneVertex.js';
import '@babylonjs/core/Shaders/ShadersInclude/clipPlaneFragmentDeclaration.js';
import '@babylonjs/core/Shaders/ShadersInclude/clipPlaneFragment.js';
import {installRigidEffectBinding} from './rigid-effect-binding.mjs';
import {installRigidEffectReadiness} from './rigid-effect-readiness-v82.mjs';

import {registerFormationLine,unregisterFormationLine} from './formation-line-queue.mjs';

const plugins=[['brdf',PBRBRDFConfiguration],['clearCoat',PBRClearCoatConfiguration],
 ['iridescence',PBRIridescenceConfiguration],['anisotropy',PBRAnisotropicConfiguration],
 ['sheen',PBRSheenConfiguration],['subSurface',PBRSubSurfaceConfiguration],['detailMap',DetailMapConfiguration]];
const stockReady=PBRMaterial.prototype.isReadyForSubMesh;
const lightweightMaterials=new WeakSet();
export const isRigidNativeEffectMaterial=material=>lightweightMaterials.has(material);
const formationUV=new Map([
 ['ADD_NAJANG_01','ADD_NAJANG_01.Y'],['ADD_NAJANG_01_1','ADD_NAJANG_01.Y'],
 ['ADD_NAJANG_02','ADD_NAJANG_02.Y'],['ADD_NAJANG_02_1','ADD_NAJANG_02.Y'],
 ['ADD_NAJANG_03','ADD_NAJANG_03.Y'],['ADD_NAJANG_03_1','ADD_NAJANG_03.Y'],
]);
export const supportsRigidFormationUV=template=>formationUV.get(template?.name)===template?.fields?.Mesh&&
 template?.fields?.particleType==='PT_MESH'&&template.events.some(e=>e.property.toUpperCase()==='TEX0UV');
const vertex=`precision highp float;
attribute vec3 position;
#ifdef NATIVE_PARTS
attribute float nativePart;
uniform mat4 nativePartWorlds[22];
#ifdef PAIRED_LINES
uniform int pairedBatch;
uniform vec4 pairedColors[8];
flat varying vec4 nativeEffectColor;
#endif
#endif
#ifdef FORMATION_LAYERS
#ifdef FORMATION_LINES
uniform vec4 formationColors[48];
uniform mat4 lineWorlds[8];
uniform int linePasses;
#else
uniform vec4 formationColors[8];
#endif
#ifdef PARTICLE_WORLDS
uniform mat4 particleWorlds[8];
uniform int particlePasses;
#elif !defined(FORMATION_LINES)
uniform vec2 formationOffsets[8];
#endif
flat varying vec4 nativeEffectColor;
#endif
#ifdef NATIVE_TEXTURE
attribute vec2 uv;
uniform mat4 nativeTextureMatrix;
#ifndef FORMATION_LAYERS
uniform vec2 nativeUVOffset;
#endif
varying vec2 vNativeUV;
#endif
uniform mat4 world;
uniform mat4 viewProjection;
#include<clipPlaneVertexDeclaration>
void main(){
#ifdef FORMATION_LAYERS
#ifdef PARTICLE_WORLDS
 int particle=gl_InstanceID / particlePasses;
 nativeEffectColor=formationColors[particle];
 vec2 nativeUVOffset=vec2(0.0);
 vec4 worldPos=particleWorlds[particle]*vec4(position,1.0);
#else
 nativeEffectColor=formationColors[gl_InstanceID];
#ifdef FORMATION_LINES
 vec2 nativeUVOffset=vec2(0.0);
#else
 vec2 nativeUVOffset=formationOffsets[gl_InstanceID];
#endif
#endif
#endif
#ifdef PAIRED_LINES
 int pairIndex=pairedBatch>0?gl_InstanceID:0;
 nativeEffectColor=pairedColors[pairIndex];
 vec4 worldPos=nativePartWorlds[pairIndex*2+int(nativePart)]*vec4(position,1.0);
#elif defined(NATIVE_PARTS)
 vec4 worldPos=nativePartWorlds[int(nativePart)]*vec4(position,1.0);
#elif defined(FORMATION_LINES)
 vec4 worldPos;
 if(linePasses>0)worldPos=lineWorlds[gl_InstanceID / linePasses]*vec4(position,1.0);
 else worldPos=world*vec4(position,1.0);
#elif !defined(PARTICLE_WORLDS)
 vec4 worldPos=world*vec4(position,1.0);
#endif
 gl_Position=viewProjection*worldPos;
#ifdef NATIVE_TEXTURE
 vNativeUV=vec2(nativeTextureMatrix*vec4(uv,1.0,0.0))+nativeUVOffset;
#endif
#include<clipPlaneVertex>
}`;
const fragment=`precision highp float;
#if defined(FORMATION_LAYERS) || defined(PAIRED_LINES)
flat varying vec4 nativeEffectColor;
#else
uniform vec4 nativeEffectColor;
#endif
uniform float nativeVisibility;
#ifdef NATIVE_TEXTURE
uniform sampler2D nativeTexture;
uniform float nativeHardwareSRGB;
varying vec2 vNativeUV;
#endif
#include<clipPlaneFragmentDeclaration>
void main(){
#include<clipPlaneFragment>
 vec4 texel=vec4(1.0);
#ifdef NATIVE_TEXTURE
 texel=texture2D(nativeTexture,vNativeUV);
 if(nativeHardwareSRGB>0.5)texel.rgb=mix(12.92*texel.rgb,
  1.055*pow(max(texel.rgb,vec3(0.0)),vec3(1.0/2.4))-0.055,step(vec3(0.0031308),texel.rgb));
#endif
 gl_FragColor=texel*clamp(nativeEffectColor,0.0,1.0);
 gl_FragColor.a*=nativeVisibility;
}`;

/** Dedicated original REAL_COLOR output for rigid, ordinary glTF FX only.
 * The caller retains geometry, node animation, sequence order and blend/depth
 * scope. No skin/morph/Prism/cartoon/custom plugin may enter this path. Source
 * materials are read-only; only the new shader belongs to the view. */
export function canUseRigidNativeEffectMaterial(template,container){
 const f=template?.fields;
 if(Engine.Version!=='9.29.0'||!f||!template.glb||
  (f.RenderType??f.MeshRenderType??'RT_REAL_COLOR')!=='RT_REAL_COLOR'||
  template.name?.startsWith('AN_PARTICLE_PRISM_')||container.multiMaterials.length||
  !container.meshes.some(mesh=>mesh.getTotalVertices()>0))return false;
 for(const group of container.animationGroups??[])for(const entry of group.targetedAnimations)
  if(!(entry.target instanceof TransformNode)||!['position','scaling','rotationQuaternion','rotation'].includes(entry.animation.targetProperty))return false;
 for(const mesh of container.meshes){
  if(!mesh.getTotalVertices())continue;
  const m=mesh.material,manager=m?.pluginManager,texture=m?.albedoTexture;
  if(mesh.skeleton||mesh.morphTargetManager||mesh.bakedVertexAnimationManager||mesh.hasThinInstances||mesh.instances?.length||
   !mesh.isVerticesDataPresent('position')||
   Object.getPrototypeOf(m??{})!==PBRMaterial.prototype||m.isReadyForSubMesh!==stockReady||
   m.customShaderNameResolve||m.bumpTexture||!manager||manager._plugins?.length!==plugins.length||
   !plugins.every(([key,Type])=>Object.getPrototypeOf(m[key]??{})===Type.prototype)||
   manager._plugins.some(plugin=>!plugins.some(([key])=>m[key]===plugin))||
   texture&&(texture.isCube||texture.is3D||texture.is2DArray||texture.coordinatesIndex!==0||
    texture.coordinatesMode!==Texture.EXPLICIT_MODE||!mesh.isVerticesDataPresent('uv')))return false;
 }
 return true;
}

/** For an already validated private rigid template, one drawable with one
 * submesh means every DrawCount pass repeats the same particle pose.
 * PT_SKINMESH also describes rigid glTFs with ordinary SRT animation.
 * Their pose is sampled once per particle, just as when the other views
 * used copySampledAnimation. Never instance actual deforming geometry.
 * A compound model must keep whole-model order (A B A B, not A A B B).
 * Never group distinct particles, sampled colours or UV offsets. */
export function canRepeatRigidParticleDraw(engine,container){
 if(Engine.Version!=='9.29.0'||engine.webGLVersion!==2||!engine.getCaps().instancedArrays||
    container.skeletons.length||engine.snapshotRendering)return false;
 for(const group of container.animationGroups){
  if(group.isStarted||!group.targetedAnimations?.length)return false;
  for(const {target,animation} of group.targetedAnimations)
   if(!(target instanceof TransformNode)||!['position','scaling','rotationQuaternion'].includes(animation?.targetProperty))return false;
 }
 let single=null;
 for(const mesh of container.meshes){
  if(!mesh.getTotalVertices())continue;
  if(single||mesh.skeleton||mesh.morphTargetManager||mesh.bakedVertexAnimationManager||mesh.hasThinInstances||mesh.instances?.length||
     mesh.subMeshes?.length!==1||!('overridenInstanceCount' in mesh)||
     mesh.renderOverlay||mesh.renderOutline||mesh._edgesRenderer?.isEnabled)return false;
  single=mesh;
 }
 return single!==null;
}

export function createRigidNativeEffectMaterial(source,scene,name,{stateForMesh=null,formationLayers=false,partPalette=false,pairedLines=false}={}){
 // Only the merged two-piece palette supplies paired colours and matrices.
 if(pairedLines&&(!stateForMesh||!partPalette||formationLayers))throw new TypeError('Invalid paired line program');
 const texture=source.albedoTexture??null,color=new Vector4(1,1,1,1),uv=new Vector2();
 const material=new ShaderMaterial(name,scene,{vertexSource:vertex,fragmentSource:fragment},{
  attributes:partPalette?['position','uv','nativePart']:texture?['position','uv']:['position'],
  uniforms:['world','viewProjection','nativeVisibility',...(partPalette?['nativePartWorlds']:[]),
   ...(formationLayers==='worlds'?['formationColors','particleWorlds','particlePasses']:
       formationLayers==='lines'?['formationColors','lineWorlds','linePasses']:
       formationLayers?['formationColors','formationOffsets']:
       pairedLines?['pairedColors','pairedBatch','nativeUVOffset']:['nativeEffectColor','nativeUVOffset']),
   ...(texture?['nativeTextureMatrix','nativeHardwareSRGB']:[])],
  samplers:texture?['nativeTexture']:[],defines:[...(texture?['#define NATIVE_TEXTURE']:[]),...(formationLayers?['#define FORMATION_LAYERS']:[]),
   ...(formationLayers==='worlds'?['#define PARTICLE_WORLDS']:[]),...(formationLayers==='lines'?['#define FORMATION_LINES']:[]),...(partPalette?['#define NATIVE_PARTS']:[]),
   ...(pairedLines?['#define PAIRED_LINES']:[])],
  needAlphaBlending:true,useClipPlane:true,
 });
 installRigidEffectReadiness(material);
 lightweightMaterials.add(material);
 if(!stateForMesh)material.setVector4('nativeEffectColor',color);
 material.setFloat('nativeVisibility',1);
 material.onBindObservable.add(mesh=>{
  const effect=material.getEffect();if(!effect)return;
  effect.setFloat('nativeVisibility',mesh?.visibility??1);
  if(stateForMesh){const state=stateForMesh(mesh);if(!state)throw new TypeError('Rigid FX mesh has no registered material state');
   if(formationLayers){
    const lines=state.layers.lineBatch;
    effect.setFloatArray4('formationColors',lines?.colors??state.layers.colors);
    if(formationLayers==='worlds'){
     effect.setInt('particlePasses',state.layers.passes);
     effect.setMatrices('particleWorlds',state.layers.worlds);
    }else if(formationLayers==='lines'){
     effect.setInt('linePasses',lines?.passes??0);
     if(lines)effect.setMatrices('lineWorlds',lines.worlds);
    }else effect.setFloatArray2('formationOffsets',state.layers.offsets);
   }else if(pairedLines){
    const batch=state.lineBatch;
    effect.setMatrices('nativePartWorlds',batch?.worlds??state.parts.sampleWorlds());
    effect.setInt('pairedBatch',batch?1:0);
    if(batch)effect.setFloatArray4('pairedColors',batch.colors);
    else effect.setFloat4('pairedColors',state.color.x,state.color.y,state.color.z,state.color.w);
    effect.setFloat2('nativeUVOffset',state.uv.x,state.uv.y);
   }else{
    if(partPalette)effect.setMatrices('nativePartWorlds',state.parts.sampleWorlds());
    effect.setFloat4('nativeEffectColor',state.color.x,state.color.y,state.color.z,state.color.w);
    if(texture)effect.setFloat2('nativeUVOffset',state.uv.x,state.uv.y);
   }
   if(texture){
    effect.setMatrix('nativeTextureMatrix',texture.getTextureMatrix());
    effect.setFloat('nativeHardwareSRGB',texture.getInternalTexture()?._useSRGBBuffer===true?1:0);}
  }
 });
 if(texture){material.setTexture('nativeTexture',texture);if(!stateForMesh)material.setVector2('nativeUVOffset',uv);material.setMatrix('nativeTextureMatrix',texture.getTextureMatrix());
  material.setFloat('nativeHardwareSRGB',texture.getInternalTexture()?._useSRGBBuffer===true?1:0);}
 // This ordinary property is the existing renderer's immutable mesh texture
 // identity. Texture events still do not replace an original mesh material.
 Object.defineProperty(material,'albedoTexture',{value:texture,writable:true,configurable:true});
 if(stateForMesh)installRigidEffectBinding(material);
 return {material,color:{setColor(value){
  if(!Array.isArray(value)||value.length!==4||value.some(n=>!Number.isFinite(n)))throw new TypeError('Invalid rigid native colour');
  color.set(value[0],value[1],value[2],value[3]);
  if(texture){material.setMatrix('nativeTextureMatrix',texture.getTextureMatrix());
   material.setFloat('nativeHardwareSRGB',texture.getInternalTexture()?._useSRGBBuffer===true?1:0);}
 }},uv:{setUV(value){
  if(!Array.isArray(value)||value.length!==2||value.some(n=>!Number.isFinite(n)))throw new TypeError('Invalid rigid native UV');
  uv.set(value[0],value[1]);
 }}};
}

/** One renderer/template owns this pool. Its original texture/blend/depth pass
 * is immutable; colour/UV/visibility are uploaded for the actual mesh on EVERY
 * draw, including consecutive owners sharing a material. No actor/costume or
 * outside view can acquire this renderer's pooled material. */
export function createRigidNativeEffectMaterialPool({scene,name='rigid-fx',onMaterial=()=>{},formationLayers=false,pairedLines=false}){
 const programs=new Map(),states=new WeakMap();let serial=0,disposed=false,owners=0;
 const observer=scene.onDisposeObservable.addOnce(dispose);
 function dispose(){
  if(disposed)return;disposed=true;scene.onDisposeObservable.remove(observer);
  for(const row of programs.values())row.program.material.dispose(false,false);
  programs.clear();owners=0;
 }
 return {
  acquire(source,meshes,parts=null){
   if(disposed||!meshes.length||new Set(meshes).size!==meshes.length||
    meshes.some(mesh=>mesh.isDisposed()||mesh.getScene()!==scene||states.has(mesh)))throw new TypeError('Invalid private rigid FX material owner');
   // The packed shader and its original per-child fallback share a
   // texture. Shared geometry identifies the separate palette variant.
   const key=parts?parts.mesh.geometry:source;
   let row=programs.get(key);
   if(!row){const program=createRigidNativeEffectMaterial(source,scene,name+':'+(++serial),{
     stateForMesh:mesh=>states.get(mesh),formationLayers,partPalette:!!parts,pairedLines:pairedLines&&!!parts});
    try{onMaterial(program.material);}catch(error){program.material.dispose(false,false);throw error;}
    row={program,users:0};programs.set(key,row);
    program.material.onDisposeObservable.addOnce(()=>{if(programs.get(key)===row)programs.delete(key);});
   }
   const layers=formationLayers?{colors:new Float32Array(32)}:null;
   if(layers){
    layers.color=layers.colors.subarray(0,4);
    if(formationLayers==='worlds'){layers.worlds=new Float32Array(128);layers.passes=1;}
    else {layers.offsets=new Float32Array(16);layers.uv=layers.offsets.subarray(0,2);}
   }
   const state={color:new Vector4(1,1,1,1),uv:new Vector2(),layers,parts};let released=false;
   for(const mesh of meshes){
    states.set(mesh,state);
    if(formationLayers==='lines')registerFormationLine(mesh,source,row.program.material,layers);
    if(pairedLines&&parts)registerFormationLine(mesh,source,row.program.material,state,true);
   }
   row.users++;owners++;
   return {material:row.program.material,layers,color:{setColor(value){
    if(!Array.isArray(value)||value.length!==4||value.some(n=>!Number.isFinite(n)))throw new TypeError('Invalid shared rigid native colour');
    state.color.set(value[0],value[1],value[2],value[3]);
    if(layers)layers.colors.set(value);
   }},uv:{setUV(value){
    if(!Array.isArray(value)||value.length!==2||value.some(n=>!Number.isFinite(n)))throw new TypeError('Invalid shared rigid native UV');
    state.uv.set(value[0],value[1]);
    if(layers?.offsets)layers.offsets.set(value);
   }},release(){
    if(released)return;released=true;
    for(const mesh of meshes)if(states.get(mesh)===state){
     states.delete(mesh);
     if(formationLayers==='lines'||pairedLines&&parts)unregisterFormationLine(mesh);
    }
    if(!disposed){owners--;if(--row.users===0){row.program.material.dispose(false,false);programs.delete(key);}}
   }};
  },
  proof:()=>({programs:programs.size,owners,disposed}),dispose,
 };
}
