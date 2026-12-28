// Only the private native particle constructor registers these equal-shape
// planes. Arbitrary caller meshes and actor/costume materials cannot opt in
// through a material name or a network-provided flag.
const meshes=new WeakSet();
export function registerNativeQuadPreparationMesh(mesh){meshes.add(mesh);return mesh;}

export function nativeQuadPreparationVariant(mesh,options={}){
  if(!meshes.has(mesh)||!mesh.material||mesh.isDisposed?.()||mesh.skeleton||mesh.morphTargetManager||mesh.bakedVertexAnimationManager||mesh.instances?.length
    ||mesh.getTotalVertices()!==4||mesh.getTotalIndices()!==6||Object.keys(options).some(key=>key!=='useInstances'))return null;
  if(!['position','uv','normal'].every(kind=>mesh.isVerticesDataPresent(kind)))return null;
  const scene=mesh.getScene();
  if(scene.activeCamera?.outputRenderTarget?.getViewCount()>1)return null;
  return [options.useInstances===true?1:0,mesh.hasThinInstances?1:0,mesh.isVerticesDataPresent('color')?1:0,
    mesh.isVerticesDataPresent('instanceColor')?1:0,scene.fogEnabled&&mesh.applyFog&&scene.fogMode!==0?1:0,
    mesh.material.needAlphaTestingForMesh?.(mesh)?1:0,
    ...['clipPlane','clipPlane2','clipPlane3','clipPlane4','clipPlane5','clipPlane6'].map(key=>mesh.material[key]??scene[key]?1:0)].join(':');
}

const listKeys=['attributes','uniforms','uniformBuffers','samplers','defines'];
const scalarKeys=['shaderLanguage','useClipPlane','extraInitializationsAsync'];
export function nativeQuadPreparationProgram(material){
  const options=material.options,path=material.shaderPath;
  if(!options||typeof material.customShaderNameResolve==='function'||material.useVertexPulling||material._useLogarithmicDepth)return null;
  const row={options,path,vertex:path?.vertexSource,fragment:path?.fragmentSource,isReady:material.isReady,isReadyForSubMesh:material.isReadyForSubMesh};
  for(const key of listKeys){if(!Array.isArray(options[key]))return null;row[key]=options[key].slice();}
  for(const key of scalarKeys)row[key]=options[key];
  return row;
}
export function sameNativeQuadPreparationProgram(material,row){
  if(!row||row.options!==material.options||row.path!==material.shaderPath||row.vertex!==material.shaderPath?.vertexSource||row.fragment!==material.shaderPath?.fragmentSource
    ||row.isReady!==material.isReady||row.isReadyForSubMesh!==material.isReadyForSubMesh)return false;
  for(const key of scalarKeys)if(row[key]!==material.options[key])return false;
  for(const key of listKeys){const value=material.options[key],prior=row[key];if(!Array.isArray(value)||value.length!==prior.length||value.some((item,index)=>item!==prior[index]))return false;}
  return true;
}
