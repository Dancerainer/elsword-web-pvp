import {Engine,Mesh,SubMesh} from '@babylonjs/core';
import {orderNativeMeshPass} from './native-sequence-render-order.mjs';
import {isRigidPartTemplate} from './rigid-part-palette.mjs';

const plainRender=Mesh.prototype.render,plainClone=Mesh.prototype.clone;
const plainPass=SubMesh.prototype.render,clonePass=SubMesh.prototype.clone,inFrustum=SubMesh.prototype.isInFrustum;

// Caller has already qualified a private REAL_COLOR ADD particle. Only
// complete draws of an ordinary rigid glTF are interchangeable here.
export function canShareCompoundDraws(scene,t,container,capacity){
  const engine=scene.getEngine();
  if(Engine.Version!=='9.29.0'||engine.webGLVersion!==2||engine.isWebGPU||engine.snapshotRendering||
    scene.useOrderIndependentTransparency||scene._activeMeshesFrozen||scene._renderingManager?.maintainStateBetweenFrames||
    !Number.isSafeInteger(capacity)||capacity<2||capacity>8||isRigidPartTemplate(t)||
    container.scene!==scene||container.skeletons.length||container.morphTargetManagers.length||
    container.lights.length||container.cameras.length||container.particleSystems.length)return false;
  const declared=t.fields.DrawCount;
  if(declared!==capacity&&!(capacity===3&&Array.isArray(declared?.random)&&declared.random.length===2&&
    declared.random[0]===2&&declared.random[1]===3))return false;
  for(const node of container.transformNodes)if(node.onClonedObservable.hasObservers()||node.behaviors.length)return false;
  for(const group of container.animationGroups){
    if(group.isStarted||!group.targetedAnimations?.length||
      group.targetedAnimations.some(row=>!['position','rotationQuaternion','scaling'].includes(row.animation.targetProperty)))return false;
  }
  let drawables=0;
  for(const m of container.meshes){
    if(Object.getPrototypeOf(m)!==Mesh.prototype||m.clone!==plainClone||m.render!==plainRender||
      m.onClonedObservable.hasObservers()||m.actionManager||m.behaviors.length||m.skeleton||
      m.hasLODLevels||m.instances?.length||m.hasThinInstances||m.morphTargetManager||m.bakedVertexAnimationManager||
      m.renderOverlay||m.renderOutline||m._edgesRenderer?.isEnabled||m.renderingGroupId!==0)return false;
    const hooks=m._internalMeshDataInfo;
    if(hooks?._onBeforeRenderObservable?.hasObservers()||hooks?._onAfterRenderObservable?.hasObservers()||
       hooks?._onBeforeDrawObservable?.hasObservers()||hooks?._onBeforeBindObservable?.hasObservers())return false;
    const n=m.getTotalVertices();
    if(!n)continue;
    const sub=m.subMeshes?.[0];
    if(m.subMeshes?.length!==1||Object.getPrototypeOf(sub)!==SubMesh.prototype||
      sub.render!==plainPass||sub.clone!==clonePass||sub.isInFrustum!==inFrustum||
      sub.getMesh()!==m||sub.getRenderingMesh()!==m||!sub.getBoundingInfo()||
      sub.verticesStart!==0||sub.verticesCount!==n||sub.indexStart!==0||
      (!m.isUnIndexed&&sub.indexCount!==m.getTotalIndices())||m.material.animations?.length)return false;
    drawables++;
  }
  return drawables>1;
}

// Babylon 9.29 Scene._activeMesh force-pushes the only submesh after
// the complete mesh passes culling. Keep that exact decision on every
// copy. An unindexed glTF's own submesh box can be empty. Testing it
// a second time would make visible particles disappear near the camera.
const selectedWithMesh=()=>true;

export function prepareCompoundPasses(meshes,pool){
  const {capacity}=pool,variants=[],orders=new Array(capacity);
  for(const mesh of meshes){
    const passes=mesh.subMeshes,first=passes[0],byCount=[];
    first.isInFrustum=selectedWithMesh;
    orderNativeMeshPass(first,0,orders);
    for(let i=1;i<capacity;i++){
      byCount[i]=passes.slice();
      const pass=first.clone(mesh);
      pass.isInFrustum=selectedWithMesh;
      orderNativeMeshPass(pass,i,orders);
    }
    byCount[capacity]=passes;
    variants.push(byCount);
  }
  return {meshes,variants,pool,orders,count:capacity};
}

// Prepare all wrappers before shader readiness. On normal retirement and
// scene disposal reattach the complete list so Babylon releases every pass.
export function selectCompoundPasses(state,count=state.pool.capacity){
  if(state.count===count)return;
  for(let i=0;i<state.meshes.length;i++)state.meshes[i].subMeshes=state.variants[i][count];
  state.count=count;
}

// Concurrent professions interleave whole-model reservations. Keep the
// original stack of logical slots, including reversals on release and reuse.
export function reserveCompoundSlot(pool){
  pool.free.push(pool.scene.getUniqueId());
  pool.reserved++;
}
export function acquireCompoundPasses(state,count){
  const {pool,orders}=state;
  for(let i=0;i<count;i++){
    if(!pool.free.length)reserveCompoundSlot(pool);
    orders[i]=pool.free.pop();
  }
  selectCompoundPasses(state,count);
}
export function releaseCompoundPasses(state){
  for(let i=0;i<state.count;i++)state.pool.free.push(state.orders[i]);
  selectCompoundPasses(state);
}
