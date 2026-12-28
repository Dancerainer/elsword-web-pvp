import {Engine,ShaderMaterial} from '@babylonjs/core';

const stockReady=ShaderMaterial.prototype.isReady,installed=new WeakMap();
const referenceKeys=['attributes','uniforms','uniformBuffers','samplers'];
const scalarKeys=['shaderLanguage','useClipPlane','extraInitializationsAsync'];
function sameList(a,b){
 if(!Array.isArray(a)||a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
 return true;
}

/** Only installed on our private REAL_COLOR rigid FX shader. Stock Babylon
 * still compiles every new variant. Reuse a successful readiness result while
 * its actual DrawWrapper, defines, shader options and live mesh variant match.
 * This does not freeze a material: bind/onBind still upload every owner's
 * colour, UV, visibility, texture matrix and clip-plane equation every draw.
 * Unknown deformation/instance/multiview/custom paths always use stock code. */
export function installRigidEffectReadiness(material){
 if(installed.has(material)||Engine.Version!=='9.29.0'||material.isReady!==stockReady)return;
 const scene=material.getScene(),engine=scene.getEngine(),rows=new WeakMap();
 let revision=0,configuration=null;
 const stats={hits:0,stock:0};installed.set(material,stats);
 function unchanged(){
  if(!configuration||configuration.path!==material.shaderPath||
   configuration.vertex!==material.shaderPath.vertexSource||configuration.fragment!==material.shaderPath.fragmentSource)return false;
  const options=material.options;
  if(options!==configuration.options||!sameList(options.defines,configuration.defines))return false;
  // In stock 9.29 these lists are consumed by createEffect only when the
  // generated defines change. In-place edits alone do not rebuild its effect.
  // Compare their identities here; every new variant still delegates to stock
  // with the CURRENT list contents. Do not rescan all uniform names per draw.
  for(const key of referenceKeys)if(options[key]!==configuration[key])return false;
  for(const key of scalarKeys)if(options[key]!==configuration[key])return false;
  return true;
 }
 function rememberConfiguration(){
  const options=material.options;
  if(!Array.isArray(options.defines))return false;
  configuration={options,path:material.shaderPath,vertex:material.shaderPath.vertexSource,fragment:material.shaderPath.fragmentSource,defines:options.defines.slice()};
  for(const key of referenceKeys)configuration[key]=options[key];
  for(const key of scalarKeys)configuration[key]=options[key];
  revision++;return true;
 }
 material.isReady=function(mesh,useInstances,subMesh){
  if(this!==material)return stockReady.call(this,mesh,useInstances,subMesh);
  let eligible=mesh&&!useInstances&&!material.isFrozen&&!mesh.skeleton&&!mesh.morphTargetManager&&
   !mesh.bakedVertexAnimationManager&&!mesh.hasThinInstances&&!material.useVertexPulling&&
   !material._useLogarithmicDepth&&!material.customShaderNameResolve&&
   !(engine.getCaps().multiview&&scene.activeCamera?.outputRenderTarget?.getViewCount()>1);
  let wrapper,bits;
  if(eligible){
   if(!unchanged()&&!rememberConfiguration())eligible=false;
  }
  if(eligible){
   wrapper=subMesh&&material._storeEffectOnSubMeshes?subMesh._drawWrapper:material._drawWrapper;
   bits=(mesh.isVerticesDataPresent('color')?1:0)|(material.needAlphaTestingForMesh(mesh)?2:0)|
    (scene.fogEnabled&&mesh.applyFog&&scene.fogMode!==0?4:0);
   if(material.options.useClipPlane!==false){
    if(material.clipPlane??scene.clipPlane)bits|=8;
    if(material.clipPlane2??scene.clipPlane2)bits|=16;
    if(material.clipPlane3??scene.clipPlane3)bits|=32;
    if(material.clipPlane4??scene.clipPlane4)bits|=64;
    if(material.clipPlane5??scene.clipPlane5)bits|=128;
    if(material.clipPlane6??scene.clipPlane6)bits|=256;
   }
   const saved=wrapper&&rows.get(wrapper);
   if(saved&&saved.revision===revision&&saved.bits===bits&&saved.effect===wrapper.effect&&
    saved.defines===wrapper.defines&&wrapper._wasPreviouslyReady&&!wrapper._wasPreviouslyUsingInstances&&wrapper.effect?.isReady()){
    let ready=true;
    for(const key in material._textures)if(!material._textures[key].isReady()){ready=false;break;}
    if(ready)for(const key in material._internalTextures)if(!material._internalTextures[key].isReady){ready=false;break;}
    if(ready){stats.hits++;return true;}
   }
  }
  stats.stock++;
  const ready=stockReady.call(material,mesh,useInstances,subMesh);
  // Stock may append clip/fog uniforms, so snapshot AFTER successful setup.
  if(eligible&&ready){
   if(!unchanged())rememberConfiguration();
   wrapper=subMesh&&material._storeEffectOnSubMeshes?subMesh._drawWrapper:material._drawWrapper;
   if(wrapper){let saved=rows.get(wrapper);if(!saved){saved={};rows.set(wrapper,saved);}
    saved.revision=revision;saved.bits=bits;saved.effect=wrapper.effect;saved.defines=wrapper.defines;}
  }
  return ready;
 };
}
export const rigidEffectReadinessProof=material=>{const row=installed.get(material);return row?{...row}:null;};
