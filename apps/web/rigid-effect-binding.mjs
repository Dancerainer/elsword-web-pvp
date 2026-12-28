import {Engine,ShaderMaterial} from '@babylonjs/core';
import {BindClipPlane} from '@babylonjs/core/Materials/clipPlaneMaterialHelper.js';

const stock=ShaderMaterial.prototype;
const bind=stock.bind,bindWorld=stock.bindOnlyWorldMatrix,bindSub=stock.bindForSubMesh;

// Private pooled REAL_COLOR programs set all initial uniforms once. Per-view
// values (including palettes) are written to the effect by the bind observer.
// Return to the general binder permanently if a caller later adds a uniform,
// changes a texture or alters shader defines.
function invalidate(name){
 const original=stock[name];
 return function(...args){
  if(this.bindForSubMesh===bindRigid)this.bindForSubMesh=bindSub;
  this[name]=original;
  return original.apply(this,args);
 };
}
const checkUniform=invalidate('_checkUniform'),arrayTexture=invalidate('setTextureArray'),
 internalTexture=invalidate('setInternalTexture'),setTexture=invalidate('setTexture'),
 setDefine=invalidate('setDefine');

function bindRigid(world,mesh,subMesh){
 const s=this._scene,o=this._options,effect=subMesh?.effect;
 // Keep the engine's full path for override passes and non-rigid variants.
 if(!effect||!this._storeEffectOnSubMeshes||subMesh._drawWrapperOverride||
    this.bind!==bind||this.bindOnlyWorldMatrix!==bindWorld||this.customShaderNameResolve||
    !mesh||mesh.skeleton||mesh.morphTargetManager||mesh.bakedVertexAnimationManager||
    this._multiview||this._vertexPullingMetadata||this._useLogarithmicDepth||
    o.uniformBuffers.length||o.samplers.length>1||o.samplerObjects.length||o.storageBuffers.length||
    o.externalTextures.length||this.shaderPath!==this._rigidPath||
    this.shaderPath.vertexSource!==this._rigidVertex||this.shaderPath.fragmentSource!==this._rigidFragment||
    o.uniforms.length!==this._rigidUniforms||s.fogEnabled&&mesh.applyFog&&s.fogMode!==0)
   return bindSub.call(this,world,mesh,subMesh);
 this._activeEffect=effect;
 effect.setMatrix('world',world);
 if(this._mustRebind(s,effect,subMesh,mesh.visibility)){
  effect.setMatrix('viewProjection',s.getTransformMatrix());
  BindClipPlane(effect,this,s);
  const texture=this._textures.nativeTexture;
  if(texture)effect.setTexture('nativeTexture',texture);
  effect.setFloat('nativeVisibility',this._floats.nativeVisibility);
  if(this._matrices.nativeTextureMatrix){
   effect.setFloat('nativeHardwareSRGB',this._floats.nativeHardwareSRGB);
   effect.setMatrix('nativeTextureMatrix',this._matrices.nativeTextureMatrix);
  }
 }
 // Babylon updates its cached material/effect and visibility, invokes every
 // registered observer (including native blend/depth), and owns unbinding.
 this._afterBind(mesh,effect,subMesh);
}

export function installRigidEffectBinding(material){
 if(Engine.Version!=='9.29.0'||material.getScene().getEngine().webGLVersion!==2||
    material.bindForSubMesh!==bindSub||material.bind!==bind||material._checkUniform!==stock._checkUniform||
    material.setDefine!==stock.setDefine||material.setTexture!==stock.setTexture||
    material.setTextureArray!==stock.setTextureArray||material.setInternalTexture!==stock.setInternalTexture)return;
 material._rigidPath=material.shaderPath;
 material._rigidVertex=material.shaderPath.vertexSource;
 material._rigidFragment=material.shaderPath.fragmentSource;
 // Stock readiness adds six clip plane uniforms even with no active plane.
 material._rigidUniforms=material.options.uniforms.length+6;
 material._checkUniform=checkUniform;
 material.setTextureArray=arrayTexture;
 material.setTexture=setTexture;
 material.setDefine=setDefine;
 material.setInternalTexture=internalTexture;
 material.bindForSubMesh=bindRigid;
}
