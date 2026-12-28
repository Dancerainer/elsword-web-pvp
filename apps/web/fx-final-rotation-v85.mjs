import {Engine,Quaternion} from '@babylonjs/core';
import {setQuaternionExact} from './transform-values.mjs';
const methodNames=['set','normalize','normalizeFromLength','length','lengthSquared','scaleInPlace'];
const stockMethods=methodNames.map(key=>Quaternion.prototype[key]);

function staticNonunitGroup(bindings){
 let nonunit=false;
 for(const binding of bindings){
  const width=binding.property==='rotationQuaternion'?4:['position','scaling'].includes(binding.property)?3:0;
  const {times,values,stride}=binding.channel??{};
  if(!width||!times?.length||!values||stride!==undefined&&stride!==width||values.length!==times.length*(stride??1))return false;
  for(let component=0;component<width;component++){
   const first=stride===undefined?values[0]?.[component]:values[component];if(!Number.isFinite(first))return false;
   for(let key=1;key<times.length;key++)if(!Object.is(first,stride===undefined?values[key]?.[component]:values[key*stride+component]))return false;
  }
  if(width===4){const q=stride===undefined?values[0]:values,length=Math.sqrt(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]+q[3]*q[3]);
   if(length!==0&&length!==1)nonunit=true;}
 }
 return nonunit;
}

/** Private complete-SRT FX only. Sampling still produces the original raw
 * quaternion; normalization is deferred until all channels have been sampled.
 * Commit the final value once, so a constant nonunit author key cannot dirty
 * a node on every tick merely by writing raw -> normalized -> raw again.
 *
 * The scratch uses Babylon's actual normalize implementation and arithmetic.
 * Duplicate rotation channels retain last-channel-wins order, and sparse
 * targets normalize their existing rotation exactly as the original final
 * bindPose pass did. Transition blending is deliberately not accepted here.
 *
 * Measured moving clips can need every world matrix despite fewer quaternion
 * writes. Restrict this path to groups whose complete animated SRT channels
 * are constant and contain a nonunit rotation. This is evaluated once from
 * authored data, without a profession, asset-name or skill allowlist.
 */
export function createFinalFxRotationCommit(bindings,bindPose){
 if(Engine.Version!=='9.29.0'||!Array.isArray(bindPose)||!staticNonunitGroup(bindings))return null;
 const targets=new Set();for(const pose of bindPose){if(!pose?.target||targets.has(pose.target))return null;targets.add(pose.target);}
 for(const binding of bindings)if(binding.property==='rotationQuaternion'&&!targets.has(binding.target))return null;
 const last=new Map();for(const binding of bindings)if(binding.property==='rotationQuaternion')last.set(binding.target,binding);
 const rows=bindPose.map(pose=>({target:pose.target,binding:last.get(pose.target)??null,quaternion:null})),scratch=new Quaternion();
 return {
  prepare(){
   // Private glTF nodes normally retain stock Quaternion objects. An unknown
   // instance/custom normalizer keeps the original write-then-normalize path.
   if(bindPose.length!==rows.length)return false;
   for(let j=0;j<methodNames.length;j++)if(scratch[methodNames[j]]!==stockMethods[j])return false;
   for(let i=0;i<rows.length;i++){const row=rows[i];if(bindPose[i]?.target!==row.target)return false;
    const q=row.target.rotationQuaternion;row.quaternion=q;
    if(!q&&row.binding)return false;
    if(q){if(Object.getPrototypeOf(q)!==Quaternion.prototype)return false;
     for(let j=0;j<methodNames.length;j++)if(q[methodNames[j]]!==stockMethods[j])return false;}}
   return true;
  },
  commit(){for(const {quaternion:q,binding}of rows){
   if(!q)continue;
   const value=binding?.sampleValue;
   if(value)scratch.set(value[0],value[1],value[2],value[3]);else scratch.set(q.x,q.y,q.z,q.w);
   scratch.normalize();setQuaternionExact(q,scratch.x,scratch.y,scratch.z,scratch.w);
  }},
 };
}
