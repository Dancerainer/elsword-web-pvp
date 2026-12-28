import {ShaderMaterial,Vector4} from '@babylonjs/core';
import {installCharacterBoundsMath} from './rigid-bounds-math-v95.mjs';
import {setQuaternionExact,setVector3Exact} from './transform-values.mjs';
const vertex=`precision highp float;attribute vec3 position;attribute vec3 normal;
uniform mat4 viewProjection;uniform float nativeWidth;
#include<instancesDeclaration>
#include<bonesDeclaration>
void main(){vec3 positionUpdated=position;
#include<instancesVertex>
#include<bonesVertex>
vec4 worldPosition=finalWorld*vec4(position,1.0);
// No normalization: VertSkinningBlackEdge consumes the raw palette normal.
worldPosition.xyz+=mat3(finalWorld)*normal*nativeWidth;
gl_Position=viewProjection*worldPosition;}`;
const fragment=`precision highp float;uniform vec4 nativeEdgeColor;
void main(){gl_FragColor=nativeEdgeColor;}`;
const installed=new WeakMap();
const scenes=new WeakSet();
export function installNativeCharacterEdge(mesh){
  let row=installed.get(mesh);if(row)return row;
  if(!mesh.getTotalVertices()||!mesh.isVerticesDataPresent('normal'))return null;
  const scene=mesh.getScene();if(!scenes.has(scene)){
    const renderer=scene.getOutlineRenderer(),original=renderer.render;
    renderer.render=function(subMesh,batch,overlay,...args){
      if(!overlay&&installed.has(subMesh.getRenderingMesh()))return;
      return original.call(this,subMesh,batch,overlay,...args);
    };scenes.add(scene);
  }
  const edge=mesh.clone(mesh.name+':native-edge',mesh.parent,true),material=new ShaderMaterial(edge.name,mesh.getScene(),{vertexSource:vertex,fragmentSource:fragment},
    {attributes:['position','normal','matricesIndices','matricesWeights'],uniforms:['world','viewProjection','mBones','nativeWidth','nativeEdgeColor']});
  edge.material=material;edge.skeleton=mesh.skeleton;edge.renderOutline=false;edge.isPickable=false;
  edge.metadata={...edge.metadata,nativeCharacterEdge:true};material.backFaceCulling=true;material.cullBackFaces=false;
  const color=new Vector4(0,0,0,1);
  material.setFloat('nativeWidth',mesh.outlineWidth);material.setVector4('nativeEdgeColor',color);edge.setEnabled(false);
  installCharacterBoundsMath(mesh);installCharacterBoundsMath(edge);
  row={edge,material,color};installed.set(mesh,row);
  mesh.onDisposeObservable.addOnce(()=>{edge.dispose();material.dispose();installed.delete(mesh);});return row;
}
export function updateNativeCharacterEdge(mesh){
  const row=installed.get(mesh);if(!row)return;
  // Most animated parts move through the parent or shared bone palette.
  // Rewriting an identical local pose invalidates Babylon's world matrix.
  const edge=row.edge,p=mesh.position,s=mesh.scaling,r=mesh.rotation,q=mesh.rotationQuaternion;
  setVector3Exact(edge.position,p.x,p.y,p.z);
  setVector3Exact(edge.scaling,s.x,s.y,s.z);
  setVector3Exact(edge.rotation,r.x,r.y,r.z);
  if(q){
    if(edge.rotationQuaternion)setQuaternionExact(edge.rotationQuaternion,q.x,q.y,q.z,q.w);
    else edge.rotationQuaternion=q.clone();
  }else if(edge.rotationQuaternion)edge.rotationQuaternion=null;
  row.edge.visibility=mesh.visibility;row.edge.alphaIndex=mesh.alphaIndex;row.edge.renderingGroupId=mesh.renderingGroupId;
  row.edge.setEnabled(mesh.renderOutline===true&&mesh.isVisible&&mesh.isEnabled()&&mesh.visibility>0);
  row.material.setFloat('nativeWidth',mesh.outlineWidth);const c=mesh.outlineColor;
  row.color.set(c.r,c.g,c.b,mesh.visibility);row.material.setVector4('nativeEdgeColor',row.color);
  // The source second pass has a solid edge, so it deliberately ignores the
  // surface alpha-test texture. Suppress Babylon's different outline pass.
}
export function nativeCharacterEdge(mesh){return installed.get(mesh);}
