import {nativeSequenceRenderOrder} from './native-sequence-render-order.mjs';
import {Engine,Mesh,TransformNode} from '@babylonjs/core';
import {Matrix} from '@babylonjs/core/Maths/math.vector.pure.js';
import {syncFxBoneWorld} from './fx-bone-world-v82.mjs';
import {writeNativeEffectBoneMatrix} from './native-effect-bone-matrix.mjs';

// Each arm/weapon layer needs a sampled matrix for equality and sort
// checks. Only a visible lead needs to propagate it to Babylon's hierarchy.
// Keep a private copy so a split, a new lead or a diagnostic read can use
// the latest pose, even if the same source array is overwritten next tick.
export function stageFormationLayer(view,bone,size,scale,units,values,prior=null){
  view.sourceBoneValues??=new Float32Array(16);
  // A ring belongs to one emitter and one render. Its followers can copy
  // the converted matrix only for exactly equal sizes and the same sampled
  // bone/scale. Retain separate typed arrays for splits and pose inspection.
  if(prior&&prior.bone===bone&&prior.scale===scale&&prior.units===units&&
     Object.is(size[0],prior.size[0])&&Object.is(size[1],prior.size[1])&&Object.is(size[2],prior.size[2])){
    view.sourceBoneValues.set(prior[0].sourceBoneValues);
    // The render-local list is appended in particle order. Only a copy of
    // its first pose can skip the later 16-component comparison to that lead.
    if(prior.copiedLayers!==undefined&&prior.length<=8&&prior[prior.length-1]===view)
      prior.copiedLayers|=1<<(prior.length-1);
  }else writeNativeEffectBoneMatrix(bone,view.sourceBoneValues,size,scale,units);
  const source=view.sourceMaterials[0];
  const layers=view.layers,c=values.Color,uv=values.Tex0UV;
  if(layers.staticAttachment&&Array.isArray(c)&&c.length===4&&Number.isFinite(c[0])&&Number.isFinite(c[1])&&
     Number.isFinite(c[2])&&Number.isFinite(c[3])&&(!source.rigidUV||
     Array.isArray(uv)&&uv.length===2&&Number.isFinite(uv[0])&&Number.isFinite(uv[1]))){
    // These are the first rows of this view's own Float32 palettes. Avoid
    // updating the unused single-colour Vector4/Vector2 as well. Every view
    // keeps a current first row for a late split or promotion to lead.
    layers.color[0]=c[0];layers.color[1]=c[1];layers.color[2]=c[2];layers.color[3]=c[3];
    if(source.rigidUV){layers.uv[0]=uv[0];layers.uv[1]=uv[1];}
  }else{
    source.rigidUV?.setUV(uv);
    source.nativeColor.setColor(c);
  }
  view.layers.deferred=true;
}

export function commitFormationWorld(view){
  if(!view.layers?.deferred)return;
  view.sourceBoneWorld??=Matrix.Identity();
  syncFxBoneWorld(view.root,view.sourceBoneWorld,view.sourceBoneValues);
  view.layers.deferred=false;
}

// ADD's arm rings and weapon lines have up to four translucent particles
// on the same bone, drawn once or twice. Keep each layer's color, UV and
// blend operation. Only combine identical, frozen transforms of a single
// static mesh. Different sizes during the initial fade need separate draws.
function sameAttachment(a,b,copied){
  const left=a.repeatMesh,right=b.repeatMesh;
  if(a.splitDraws||b.splitDraws||!a.root.isWorldMatrixFrozen&&!a.layers.deferred||!b.root.isWorldMatrixFrozen&&!b.layers.deferred||
    left.material!==right.material||left.visibility!==right.visibility||left.isVisible!==right.isVisible||
    left.alphaIndex!==right.alphaIndex||nativeSequenceRenderOrder(left).distance!==nativeSequenceRenderOrder(right).distance)return false;
  if(copied)return true;
  const x=a.sourceBoneValues,y=b.sourceBoneValues;
  if(!x||!y)return false;
  for(let i=0;i<16;i++)if(!Object.is(x[i],y[i]))return false;
  return true;
}

function mayInterleave(plans,own,id,distance){
  for(const plan of plans){
    if(plan===own)continue;
    const emitter=plan.emitters.get(id);
    if(!emitter)continue;
    for(const particleId of emitter.particles){
      const other=plan.liveMeshes.get(particleId)?.[0];
      if(other&&nativeSequenceRenderOrder(other.repeatMesh??other.meshes[0])?.distance===distance)return true;
    }
  }
  return false;
}

// canRepeatRigidParticleDraw has verified a single rigid drawable. A
// PT_SKINMESH track here is an ordinary SRT animation of rigid nodes.
// The renderer samples each pose independently before gathering worlds.
const sprites=new Map([
  ['ATT_Stardust_Shower_Ball_P04','Dark_Drabaki_Dead_01.Y'],
  ['ATT_Stardust_Shower_Ball_P05','ADD_LS_Win01.Y'],
  ['ATT_Stardust_Shower_Ball_P06','ADD_PARTICLE_ACCELERATOR_SPARK02.Y'],
]);
const animatedBursts=new Map([
  ['ATT_Stardust_Shower_Ball_P07','Bat_StandUpAttack.X'],
  ['ADD_Star_Fall_Attack_01','ADD_Cube_Map01_02.X'],
  ['ADD_PSYCHIC_STORM_06','ADD_PSYCHIC_STORM_02.X'],
]);
// These MM particles already receive the complete BT_NONE pose before
// grouping. Chaser has a fixed local axis and offset, the drones also have
// rigid SRT tracks. Never replace these matrices with a camera billboard.
const mmBursts=new Map([
  ['ADD_Shooting_Chaser_03',['ADD_Cube_Map01_03.Y',14,0]],
  ['ADD_MM_Drone_Activator_04',['ADD_Cube_Map01_01.X',15,1]],
  ['ADD_MM_Drone_Activator_02',['ADD_MM_tech002.x',14,1]],
]);
export function supportsParticleWorlds(t,container){
  const f=t.fields;
  if(f.ZWriteEnable!==false||!f.Mesh||t.events.some(e=>e.property.toUpperCase()==='TEX0UV'))return false;
  const mm=mmBursts.get(t.name);
  if(mm){
    const [mesh,layer,tracks]=mm;
    return t.kind==='particle'&&f.Mesh===mesh&&f.Layer===layer&&f.DrawCount===2&&
      f.BillBoardType==='BT_NONE'&&f.particleType===(tracks?'PT_SKINMESH':'PT_MESH')&&
      container.animationGroups.length===tracks&&f.ZEnable!==false&&
      f.SourceBlendMode==='D3DBLEND_SRCALPHA'&&f.DestBlendMode==='D3DBLEND_DESTALPHA'&&
      t.events.every(e=>['COLOR','SIZE','ROTATE','VELOCITY'].includes(e.property.toUpperCase()));
  }
  if(!container.animationGroups.length)return f.particleType==='PT_MESH'&&f.BillBoardType==='BT_ALL'&&sprites.get(t.name)===f.Mesh;
  return f.particleType==='PT_SKINMESH'&&f.BillBoardType==='BT_NONE'&&animatedBursts.get(t.name)===f.Mesh;
}

const stockCompute=TransformNode.prototype.computeWorldMatrix;
const starRoot=new Matrix(),starLocal=new Matrix();
function plainStarTransform(node,prototype){
  return Object.getPrototypeOf(node)===prototype&&node.computeWorldMatrix===stockCompute&&
    node._getEffectiveParent===prototype._getEffectiveParent&&node.rotationQuaternion&&
    node.scalingDeterminant===1&&!node._usePivotMatrix&&!node._transformToBoneReferal&&
    !node.billboardMode&&!node.infiniteDistance&&!node.reIntegrateRotationIntoRotationQuaternion&&
    !node.isWorldMatrixFrozen&&node._poseMatrix&&!node.animations.length&&!node.behaviors.length&&
    !node.onAfterWorldMatrixUpdateObservable.hasObservers();
}

// After shortenStaticFxRoots, a static star is a direct child of its particle
// root. A follower that stays disabled only needs its palette entry. Keep the
// first forced evaluation for Babylon's pose and local matrix initialization.
// The local matrix includes the model's small offsets and P04's axis change.
// Compose the root at the same precision before multiplying, just as Babylon
// does. Leads, including a promoted follower, always refresh the live tree.
function writeHiddenStarWorld(view,mesh,worlds,offset){
  const root=view.root;
  if(Engine.Version!=='9.29.0'||view.groups?.length!==0||view.skeletons?.length!==0||
     mesh.parent!==root||root.parent||root.isEnabled(false)||
     !plainStarTransform(root,TransformNode.prototype)||!plainStarTransform(mesh,Mesh.prototype)||
     mesh._isDirty||!mesh._isSynchronized()||!(starRoot.m instanceof Float32Array)||
     !(root._worldMatrix.m instanceof Float32Array)||!(mesh._localMatrix.m instanceof Float32Array))return false;
  Matrix.ComposeToRef(root.scaling,root.rotationQuaternion,root.position,starRoot);
  Matrix.ComposeToRef(mesh.scaling,mesh.rotationQuaternion,mesh.position,starLocal);
  starLocal.multiplyToArray(starRoot,worlds,offset);
  return true;
}

// Traced stardust sprites have individual angles and sizes. Keep the exact
// world matrix for each and use the same order as the native transparent
// queue. A shared draw cannot be culled using just its first particle's box,
// so let the GPU clip each primitive on that draw.
function drawStars(views,pack){
  let lead=null,count=0;
  for(const view of views){
    view.pendingRing=false;
    const mesh=view.repeatMesh,prev=lead?.repeatMesh;
    if(!pack||!lead||count===8||lead.splitDraws||view.splitDraws||view.repeatCount!==lead.repeatCount||
       prev.geometry!==mesh.geometry||prev.material!==mesh.material||prev.alphaIndex!==mesh.alphaIndex||
       prev.layerMask!==mesh.layerMask||prev.visibility!==mesh.visibility||prev.isVisible!==mesh.isVisible||
       nativeSequenceRenderOrder(prev).distance!==nativeSequenceRenderOrder(mesh).distance){
      lead=view;count=0;
    }
    const target=lead.layers;
    target.passes=view.repeatCount;
    if(!count||!writeHiddenStarWorld(view,mesh,target.worlds,count*16))
      target.worlds.set(mesh.computeWorldMatrix(true).m,count*16);
    if(count)target.colors.set(view.layers.color,count*4);
    count++;
    const total=count*target.passes;
    if(!lead.splitDraws)lead.repeatMesh.overridenInstanceCount=total>1?total:0;
    lead.repeatMesh.alwaysSelectAsActiveMesh=count>1;
    if(view.root.isEnabled(false)!==(view===lead))view.root.setEnabled(view===lead);
  }
}

export function drawFormationLayers(own,plans){
  for(const [id,views] of own.rings){
    const order=nativeSequenceRenderOrder(views[0].repeatMesh);
    const pack=views.length>1&&plans&&!mayInterleave(plans,own,id,order.distance);
    if(views[0].layers.worlds){drawStars(views,pack);continue;}
    let lead=null,count=0;
    for(let index=0;index<views.length;index++){
      const view=views[index];
      view.pendingRing=false;
      const copied=lead===views[0]&&index<8&&(views.copiedLayers&(1<<index));
      if(!pack||!lead||count+view.repeatCount>8||!sameAttachment(lead,view,copied)){
        lead=view;count=0;
        commitFormationWorld(view);
      }
      const {colors,offsets}=lead.layers;
      for(let i=0;i<view.repeatCount;i++){
        if(count>0){
          colors.set(view.layers.color,count*4);
          offsets.set(view.layers.uv,count*2);
        }
        count++;
      }
      if(!lead.splitDraws)lead.repeatMesh.overridenInstanceCount=count>1?count:0;
      if(view.root.isEnabled(false)!==(view===lead))view.root.setEnabled(view===lead);
    }
  }
  own.rings.clear();
}
