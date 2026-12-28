import {Engine,InstantiatedEntries,Mesh,TransformNode} from '@babylonjs/core';

function plainIdentity(node){
  const p=node.position,r=node.rotation,q=node.rotationQuaternion,s=node.scaling;
  return p.x===0&&p.y===0&&p.z===0&&r.x===0&&r.y===0&&r.z===0&&
    (!q||q.x===0&&q.y===0&&q.z===0&&q.w===1)&&s.x===1&&s.y===1&&s.z===1&&
    node.scalingDeterminant===1&&!node.isWorldMatrixFrozen&&!node.billboardMode&&
    !node.infiniteDistance&&!node._usePivotMatrix&&!node._transformToBoneReferal&&
    node.isEnabled(false)&&!node.animations.length&&!node.behaviors.length&&
    !node.onAfterWorldMatrixUpdateObservable.hasObservers()&&!node.onEnabledStateChangedObservable.hasObservers()&&
    !node._nodeDataStorage?._onEffectiveEnabledStateChangedObservable?.hasObservers();
}

// A private static PT_MESH may contain just one drawable under the two
// empty identity nodes. Clone that leaf with Babylon's normal clone path.
// Neither empty node carries animation, material state or sort geometry.
// Their source names map to the same world transform in the private view.
export function cloneStaticFxLeaf(container,scene,id){
 if(Engine.Version!=='9.29.0'||!scene.useRightHandedSystem||container.scene!==scene||
    container.animationGroups.length||container.skeletons.length||container.meshes.length!==2||
    container.transformNodes.length!==1||container.morphTargetManagers.length||
    container.lights.length||container.cameras.length||container.particleSystems.length)return null;
 const [empty,leaf]=container.meshes,[base]=container.transformNodes;
 if(empty.name!=='__root__'||base.name!=='Scene_Root'||empty.parent||base.parent!==empty||leaf.parent!==base||
    Object.getPrototypeOf(empty)!==Mesh.prototype||Object.getPrototypeOf(base)!==TransformNode.prototype||
    Object.getPrototypeOf(leaf)!==Mesh.prototype||leaf.clone!==Mesh.prototype.clone||
    empty.geometry||empty.subMeshes?.length||empty.skeleton||empty.material||empty.hasLODLevels||
    empty.actionManager||base.actionManager||empty.instances?.length||empty.hasThinInstances||
    empty.getChildren().length!==1||base.getChildren().length!==1||leaf.getChildren().length||
    !plainIdentity(empty)||!plainIdentity(base)||!leaf.isEnabled()||!leaf.geometry||!leaf.material||
    leaf.material.getClassName()==='MultiMaterial'||leaf.actionManager||leaf.skeleton||leaf.hasLODLevels||
    leaf.instances?.length||leaf.hasThinInstances||leaf.morphTargetManager||leaf.bakedVertexAnimationManager||
    leaf.name==='Bip01'||leaf.name==='__root__'||leaf.name==='Scene_Root'||
    leaf.animations.length||leaf.behaviors.length||leaf.isWorldMatrixFrozen||leaf._transformToBoneReferal||
    empty.onClonedObservable.hasObservers()||base.onClonedObservable.hasObservers()||leaf.onClonedObservable.hasObservers())return null;
 const entries=new InstantiatedEntries();
 const mesh=leaf.clone('Clone of '+leaf.name,null,true);
 mesh.name=id+'_'+leaf.name;
 mesh.position.copyFrom(leaf.position);
 if(mesh.rotationQuaternion&&leaf.rotationQuaternion)mesh.rotationQuaternion.copyFrom(leaf.rotationQuaternion);
 mesh.rotation.copyFrom(leaf.rotation);mesh.scaling.copyFrom(leaf.scaling);
 if(!scene.materials.includes(mesh.material))scene.addMaterial(mesh.material);
 entries.rootNodes.push(mesh);
 return entries;
}

// Only called during construction of a private, already validated rigid FX
// clone. Babylon evaluates a Mesh's world, readiness and LOD before checking
// its layerMask. The imported empty mesh therefore costs an active candidate
// even on layer zero. Skip the two fixed identity ancestors below the actual
// animated/frozen view root. Keep both node identities and the original mesh
// list for lookup, child sort keys, material ownership and recursive disposal.
export function shortenStaticFxRoots(view){
  const {root,meshes,nodesBySourceName}=view;
  if(Engine.Version!=='9.29.0'||!root.getScene().useRightHandedSystem||
    view.groups.length||view.skeletons.length||view.bip01||meshes.length<2)return false;
  const empty=nodesBySourceName.get('__root__'),base=nodesBySourceName.get('Scene_Root');
  if(!empty||!base||empty!==meshes[0]||empty.parent!==root||base.parent!==empty||
    Object.getPrototypeOf(empty)!==Mesh.prototype||Object.getPrototypeOf(base)!==TransformNode.prototype||
    empty.layerMask!==0||empty.geometry||empty.subMeshes?.length||empty.skeleton||empty.hasLODLevels||
    empty.actionManager||empty.instances?.length||empty.hasThinInstances||
    root.getChildren().length!==1||empty.getChildren().length!==1||
    !plainIdentity(empty)||!plainIdentity(base))return false;
  // Take a snapshot before moving children. Node.parent leaves their local
  // SRT intact and marks the new parent relationship dirty. In particular,
  // non-identity pivots such as NAJANG's Dummy01 stay in the drawable chain.
  const children=base.getChildren();
  if(!children.length||children.some(node=>!(node instanceof TransformNode)||
    node.animations.length||node.behaviors.length||node.isWorldMatrixFrozen||node._transformToBoneReferal))return false;
  for(const node of children)node.parent=root;
  empty.setEnabled(false);
  return true;
}
