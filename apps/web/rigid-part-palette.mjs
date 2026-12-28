import {Engine,Matrix,Mesh,TransformNode} from '@babylonjs/core';
import {sameTexture} from './rigid-material-groups.mjs';

// Only these REAL_COLOR models have been checked for independent SRT tracks,
// constant visibility and one unindexed triangle list per material child.
const layouts=new Map([
 ['ATT_Stardust_Shower_P05',['ATT_Stardust_Shower_Rupture.X',22]],
 ['ADD_Star_Fall_Attack_Mesh_Attack',['ADD_Star_Fall_Attack_Mesh.X',10]],
 ['ADD_Star_Fall_Attack_Mesh_Start',['ADD_Star_Fall_Attack_Mesh.X',10]],
 ['ADD_Star_Fall_FollowDrone_Mesh_Stat',['ADD_Star_Fall_FollowDrone_Mesh.X',11]],
 ['ADD_Shooting_Chaser_AttackM',['ADD_Shooting_Chaser_AttackM.X',4]],
 ['ADD_Star_Fall_Explode_002',['aisha_active_energySpurt_circle.X',3]],
 // The two line halves billboard as one root. Their local offsets and
 // triangle order stay independent, even while the camera turns.
 ['ADD_Effect_Line12_5',['ADD_Effect_Line04.Y',2,'BT_ALL']],
]);

const stockCompute=TransformNode.prototype.computeWorldMatrix,stockGet=TransformNode.prototype.getWorldMatrix,meshGet=Mesh.prototype.getWorldMatrix,
 stockParent=TransformNode.prototype._getEffectiveParent,meshParent=Mesh.prototype._getEffectiveParent;
// One set of scratch matrices for the renderer. There are no calls to
// application hooks between products. Only the private Float32 output escapes.
const local=Matrix.Identity(),scratch=[];

// Only the ancestors of the drawable parts are needed. The parent-first
// order lets adjacent parts share a common chain. Keep the original geometry
// order for output even when a drawable is itself another part's parent.
function planWorlds(root,meshes){
 const nodes=[root],parents=[0],out=[-1];
 function add(n,depth=0){
  if(depth>48)return -1;
  const existing=nodes.indexOf(n);if(existing>=0)return existing;
  if(!n||n.getScene()!==root.getScene()||
     (Object.getPrototypeOf(n)!==Mesh.prototype&&Object.getPrototypeOf(n)!==TransformNode.prototype))return -1;
  const index=add(n.parent,depth+1);
  if(index<0||nodes.length>48)return -1;
  nodes.push(n);parents.push(index);out.push(-1);
  return nodes.length-1;
 }
 for(let i=0;i<meshes.length;i++){
  const index=add(meshes[i]);if(index<=0)return null;
  out[index]=16*i;
 }
 while(scratch.length<nodes.length)scratch.push(Matrix.Identity());
 return {nodes,parents,out};
}

// The original meshes of a packed part palette are disabled. Their
// shader only consumes a copied world matrix. After the first ordinary
// evaluation use the same single-precision SRT and parent products, without
// activating the source meshes or changing their cache state.
function writeWorlds(plan,root,output){
 const {nodes,parents,out}=plan;
 // The empty parent must also be ordinary. Its update callback could
 // change a child before Babylon has sampled that child's local transform.
 if(root.onAfterWorldMatrixUpdateObservable.hasObservers()||root.computeWorldMatrix!==stockCompute||
    (root.getWorldMatrix!==stockGet&&root.getWorldMatrix!==meshGet))return false;
 const id=root.getScene().getRenderId(),base=root.getWorldMatrix();
 if(!(base.m instanceof Float32Array)||!(local.m instanceof Float32Array))return false;
 for(let i=1;i<nodes.length;i++){
  const n=nodes[i],p=parents[i];
  if(n.parent!==nodes[p]||n.computeWorldMatrix!==stockCompute||(n.getWorldMatrix!==stockGet&&n.getWorldMatrix!==meshGet)||
     (n._getEffectiveParent!==stockParent&&n._getEffectiveParent!==meshParent)||
     n._currentRenderId===id||!n._poseMatrix||n.isWorldMatrixFrozen||n.billboardMode||n.infiniteDistance||
     n.scalingDeterminant!==1||n._usePivotMatrix||n._transformToBoneReferal||n.reIntegrateRotationIntoRotationQuaternion||
     n.onAfterWorldMatrixUpdateObservable.hasObservers()||n.behaviors.length||n._masterMesh)return false;
  let matrix=n._localMatrix;
  if(n._isDirty||!n._isSynchronized()){
   if(!n.rotationQuaternion)return false;
   Matrix.ComposeToRef(n.scaling,n.rotationQuaternion,n.position,local);
   matrix=local;
  }
  const world=scratch[i];
  matrix.multiplyToRef(p?scratch[p]:base,world);
  if(out[i]>=0)world.copyToArray(output,out[i]);
 }
 return true;
}

function shareGeometry(mesh,meshes,cache,template){
 const cached=cache.get(template);
 if(cached&&!cached.geometry.isDisposed()){
  if(!meshes.every((m,i)=>m.geometry===cached.sources[i]))return false;
  cached.geometry.applyToMesh(mesh);
  return true;
 }
 const count=meshes.reduce((sum,m)=>sum+m.getTotalVertices(),0);
 const positions=new Float32Array(count*3),uv=new Float32Array(count*2),parts=new Float32Array(count);
 let offset=0;
 // Preserve the sequence's childOrder, including transparent overlapping
 // triangles. No indexing, welding, transform baking or reordering.
 for(let i=0;i<meshes.length;i++){
  const m=meshes[i],n=m.getTotalVertices(),p=m.getVerticesData('position'),t=m.getVerticesData('uv');
  if(p?.length!==n*3||t?.length!==n*2)return false;
  positions.set(p,offset*3);uv.set(t,offset*2);parts.fill(i,offset,offset+n);
  offset+=n;
 }
 mesh.setVerticesData('position',positions);
 mesh.setVerticesData('uv',uv);
 mesh.setVerticesData('nativePart',parts,false,1);
 cache.set(template,{geometry:mesh.geometry,sources:meshes.map(m=>m.geometry)});
 return true;
}

export const isRigidPartTemplate=t=>layouts.has(t.name);

/** Called before material substitution for a validated, private rigid view.
 * The source tree remains intact: several drawable nodes also animate other
 * children. Only one sibling tree participates in scene selection at a time. */
export function createRigidPartPalette(view,template,cache){
 const layout=layouts.get(template.name);
 if(!layout)return null;
 const {root}=view,scene=root.getScene(),engine=scene.getEngine(),f=template.fields;
 if(Engine.Version!=='9.29.0'||engine.webGLVersion!==2||engine.snapshotRendering||
    !(engine.getCaps().maxVertexUniformVectors>=128)||view.skeletons.length||
    (f.Mesh??f.MeshName)!==layout[0]||f.BillBoardType!==(layout[2]??'BT_NONE')||f.UseSlashTrace||
    layout[2]&&(f.particleType!=='PT_MESH'||view.groups.length>0)||
    template.events.some(e=>e.property.toUpperCase()==='TEX0UV'))return null;
 const [empty,...meshes]=view.meshes,first=meshes[0],source=first?.material;
 if(meshes.length!==layout[1]||empty.parent!==root||empty.geometry||empty.subMeshes?.length||
    root.getChildren().length!==1||!empty.isEnabled())return null;
 for(const m of meshes){
  const sub=m.subMeshes?.[0],n=m.getTotalVertices();
  if(!m.isDescendantOf(empty)||!m.isEnabled()||!m.isVisible||m.visibility!==1||
     m.layerMask!==first.layerMask||m.alphaIndex!==first.alphaIndex||m.renderingGroupId!==first.renderingGroupId||
     m.sideOrientation!==first.sideOrientation||m.hasLODLevels||m.billboardMode||m.infiniteDistance||
     m.renderOverlay||m.renderOutline||m._edgesRenderer?.isEnabled||
     !n||n%3||!m.isUnIndexed||m.getTotalIndices()||m.subMeshes?.length!==1||
     sub.verticesStart!==0||sub.verticesCount!==n||m.material?.animations?.length||
     !sameTexture(source?.albedoTexture,m.material?.albedoTexture))return null;
 }
 const mesh=new Mesh(view.id+'-parts',scene);
 mesh.isUnIndexed=true;
 if(!shareGeometry(mesh,meshes,cache,template)){mesh.dispose();return null;}
 mesh.parent=root;mesh.isPickable=false;mesh.setEnabled(false);
 mesh.alphaIndex=first.alphaIndex;mesh.layerMask=first.layerMask;
 mesh.renderingGroupId=first.renderingGroupId;mesh.sideOrientation=first.sideOrientation;
 // The static union of local positions is not a bound for animated parts.
 mesh.alwaysSelectAsActiveMesh=true;
 const worlds=new Float32Array(meshes.length*16);
 let plan;
 return {mesh,meshes,source,setPacked(enabled){
  if(mesh.isEnabled(false)===enabled)return;
  empty.setEnabled(!enabled);mesh.setEnabled(enabled);
 },sampleWorlds(){
  // Called on bind, after Babylon advances the scene render ID. Reading
  // before that point can reuse last frame's matrices for disabled nodes.
  if(view.reuseSample&&mesh.isEnabled()&&!empty.isEnabled(false)){
   // The empty parent remains Babylon's synchronization boundary. Freezing
   // the root can replace its world without incrementing its child update ID.
   if(plan===undefined)plan=planWorlds(empty,meshes);
   if(plan&&writeWorlds(plan,empty,worlds))return worlds;
  }
  for(let i=0;i<meshes.length;i++)meshes[i].computeWorldMatrix().copyToArray(worlds,i*16);
  return worlds;
 }};
}
