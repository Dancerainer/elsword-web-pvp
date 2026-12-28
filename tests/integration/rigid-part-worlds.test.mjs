import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {NullEngine,Scene,FreeCamera,Vector3,Quaternion,Matrix} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {createActorView,sampleAnimation} from '../../apps/web/actor-presentation.mjs';
import {createRigidPartPalette} from '../../apps/web/rigid-part-palette.mjs';

const root=characterAssets;
for(const [id,name] of [
 ['mm','ADD_Star_Fall_Attack_Mesh_Attack'],['mm','ADD_Star_Fall_Attack_Mesh_Start'],
 ['de','ATT_Stardust_Shower_P05'],['mm','ADD_Star_Fall_FollowDrone_Mesh_Stat'],
 ['mm','ADD_Shooting_Chaser_AttackM'],['lp','ADD_Effect_Line12_5'],['mm','ADD_Star_Fall_Explode_002']
]){
 const skip=skipModelTest(id);
 test(name+' uses exact packed matrices across consecutive poses, unpack, repack and observed transforms',{skip},async t=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  t.after(()=>{scene.dispose();engine.dispose();});
  engine._webGLVersion=2;engine.getCaps().instancedArrays=true;engine.getCaps().maxVertexUniformVectors=256;
  scene.useRightHandedSystem=true;
  new FreeCamera('camera',new Vector3(0,0,10),scene);
  const read=file=>JSON.parse(readFileSync(resolve(root,id,file),'utf8'));
  const template=read('fx/index.json').templates[name],pose=read(template.poseData);
  const container=await loadPoseContainer(scene,resolve(root,id,template.glb),{embeddedTextures:true});
  const create=key=>createActorView(container,scene,key,.01,pose,{cloneMaterials:false,reuseSample:true,omitRigidPickingCache:true});
  const view=create('batch'),reference=create('stock'),stock=reference.meshes.slice(1);
  const batch=createRigidPartPalette(view,template,new Map());
  batch.setPacked(true);
  const target=batch.meshes.at(-1);
  let observed=0,observer,parentObservers;
  for(let i=0;i<85;i++){
   if(i===40)batch.setPacked(false);
   if(i===43)batch.setPacked(true);
   if(i===50)observer=target.onAfterWorldMatrixUpdateObservable.add(()=>observed++);
   if(i===53)target.onAfterWorldMatrixUpdateObservable.remove(observer);
   if(i===63)parentObservers=[view,reference].map(v=>v.meshes[0].onAfterWorldMatrixUpdateObservable.add(()=>{
    v.meshes[1].position.x+=.85;
   }));
   if(i===66)parentObservers.forEach((handle,j)=>[view,reference][j].meshes[0].onAfterWorldMatrixUpdateObservable.remove(handle));
   for(const v of [view,reference]){
    if(i===58)v.root.freezeWorldMatrix(Matrix.Translation(-2,3,1));
    if(i===61)v.root.unfreezeWorldMatrix();
    if(!v.root.isWorldMatrixFrozen){
     v.root.position.set(i*.013,3,-2);v.root.rotationQuaternion=Quaternion.RotationYawPitchRoll(.27,i*.035,-.04);
     v.root.scaling.set(i%3===1?-.01:.01,.04,.02);
    }
    if(pose.clips.length){
     const clip=pose.clips[Math.floor(i/8)%pose.clips.length];
     sampleAnimation(v,clip.name,(i%8)*.131,true);
    }
    if(i===69||i===71)v.meshes.at(-1).setPivotMatrix(Matrix.Translation(i===69?.8:0,0,0));
   }
   scene.incrementRenderId();
   const data=batch.sampleWorlds();
   // Check that consecutive packed draws actually skip the disabled sources.
   if(i===39)assert.notEqual(target._currentRenderId,scene.getRenderId());
   if(i===41||i===51||i===64||i===70)assert.equal(target._currentRenderId,scene.getRenderId());
   if(i===52)assert.ok(observed>0);
   for(const [j,m] of stock.entries())
    assert.deepEqual(data.slice(j*16,j*16+16),m.computeWorldMatrix().m,'frame '+i+' part '+j);
  }
  view.dispose();reference.dispose();container.dispose();
 });
}
