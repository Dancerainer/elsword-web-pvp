import {InternalTextureSource,Texture} from '@babylonjs/core';

// glTF creates a wrapper per material, even for the same embedded image.
// Keep procedural/animated inputs and incomplete loads on their own bindings.
function staticImage(t){
 if(!t||Object.getPrototypeOf(t)!==Texture.prototype||t.animations?.length||t.isRenderTarget||
    t.loadingError||t.isCube||t.is3D||t.is2DArray||t.coordinatesIndex!==0||
    t.coordinatesMode!==Texture.EXPLICIT_MODE||t.getTextureMatrix!==Texture.prototype.getTextureMatrix)return null;
 const image=t.getInternalTexture();
 return image?.isReady&&image.source===InternalTextureSource.Url?image:null;
}

export function sameTexture(a,b){
 const image=staticImage(a);
 return image!==null&&image===staticImage(b)&&a.invertY===b.invertY&&a.gammaSpace===b.gammaSpace&&
  a.wrapU===b.wrapU&&a.wrapV===b.wrapV&&a.wrapR===b.wrapR&&a.samplingMode===b.samplingMode&&
  a.anisotropicFilteringLevel===b.anisotropicFilteringLevel&&a.getTextureMatrix().equals(b.getTextureMatrix());
}

// Call before substitution on one validated private rigid template. The
// shader reads only the source albedo texture. Colour and UV are view-owned.
export function groupRigidSources(sourceMeshes){
 if(sourceMeshes.length<2)return null;
 const sources=new Map(),members=new Map();
 let merged=false;
 for(const mesh of sourceMeshes){
  const source=mesh.material;
  if(!source||sources.has(mesh))return null;
  let key=source;
  if(!members.has(source)&&!source.animations?.length){
   for(const prior of members.keys()){
    if(prior.animations?.length||!sameTexture(prior.albedoTexture,source.albedoTexture))continue;
    key=prior;merged=true;break;
   }
  }
  sources.set(mesh,key);
  if(!members.has(key))members.set(key,[]);
  members.get(key).push(mesh);
 }
 return merged?{sources,members}:null;
}
