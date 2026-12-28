import {Engine,Matrix,TransformNode} from '@babylonjs/core';
const freeze=TransformNode.prototype.freezeWorldMatrix,unfreeze=TransformNode.prototype.unfreezeWorldMatrix,
 getWorld=TransformNode.prototype.getWorldMatrix;

/** Private FX roots already hold an absolute authored bone matrix. Reapplying
 * the identical frozen matrix needlessly advances the parent update ID and
 * dirties every descendant's world matrix/bounds, including held hitstop poses.
 * Keep every matrix component exact. Changed/dirty/custom/observed roots use
 * the original unfreeze-before-write sequence, preserving moving attachments.
 * No mesh/node methods, prototypes, constructors or object layouts are changed. */
export function syncFxBoneWorld(root,world,values){
 let same=Engine.Version==='9.29.0'&&Object.getPrototypeOf(root)===TransformNode.prototype&&
  root.freezeWorldMatrix===freeze&&root.unfreezeWorldMatrix===unfreeze&&root.getWorldMatrix===getWorld&&
  root.isWorldMatrixFrozen&&root._isDirty===false&&!root.onAfterWorldMatrixUpdateObservable.hasObservers()&&
  root.getWorldMatrix()===world&&values.length===16;
 if(same){const m=world.m;for(let i=0;i<16;i++)if(!Number.isFinite(values[i])||!Object.is(values[i],m[i])){same=false;break;}}
 if(same)return false;
 // The frozen world aliases this buffer. Advance the parent's normal update
 // ID BEFORE overwriting it, or children can retain their previous position.
 root.unfreezeWorldMatrix();Matrix.FromArrayToRef(values,0,world);root.freezeWorldMatrix(world);
 return true;
}
