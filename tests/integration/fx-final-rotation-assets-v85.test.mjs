import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {NullEngine,Scene} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {createActorView,sampleAnimation} from '../../apps/web/actor-presentation.mjs';

const assetRoot=resolve(process.env.WEBPVP_CHARACTER_ASSETS??resolve(import.meta.dirname,'../../artifacts'));
const cases=[
 ['rf','rf/fx/meshes/Raven_SI_A_RF_Shadow_Step_Mesh01','Normal'],
 ['lk','lk/fx/meshes/Effect_ElSword_FlameGagerLand','FlameGagerLand'],
 ['vc','vc/fx/meshes/IGNITION_CROW_BIRD','IGNITION_CROW_CROW_START'],
 ['rs','rs/fx/meshes/Elsword_RS_DashJumpComboXa_Mesh01','Normal'],
 ['is','is/fx/meshes/elsword_SA_rageCutter_sheath','Normal'],
 ['bm','rf/fx/meshes/Motion_Raven_RageMode_Nasod','Guard'],
 ['gm','gm/fx/meshes/SGM_ProjectileWeaponM01','Normal'],
 ['bh','bh/fx/meshes/WindBlade_MagicSquare03','Normal'],
 ['ca','ca/fx/meshes/Brutal_Cutter_Weapon_T','Normal'],
 ['lp','lp/fx/meshes/ADD_MAGNETRON_DYNAMO_MESH','Normal'],
 ['mm','mm/fx/meshes/ADD_MAGNETRON_DYNAMO_MESH','Normal'],
 ['de','lp/fx/meshes/ADD_Ultimate_Fury_Attack_Mesh','Attack'],
];
for(const [family,stem,clipName]of cases)test(`real ${family.toUpperCase()} FX full hierarchy/geometry retains exact world matrices and bounds with final quaternion commits`,
 {skip:!process.env.WEBPVP_CHARACTER_ASSETS&&!existsSync(resolve(assetRoot,stem+'.glb'))},async()=>{
 const engine=new NullEngine(),scene=new Scene(engine);let container,a,b;
 try{
  const pose=JSON.parse(readFileSync(resolve(assetRoot,stem+'.pose.json')));
  container=await loadPoseContainer(scene,resolve(assetRoot,stem+'.glb'));
  a=createActorView(container,scene,'stock',.01,pose);b=createActorView(container,scene,'optimized',.01,pose,{reuseSample:true});
  assert.ok(a.clips.has(clipName),clipName);assert.equal(a.meshes.length,b.meshes.length);
  let oldUpdates=0,newUpdates=0;
  for(let frame=0;frame<180;frame++){
   const oldBefore=a.bindPose.reduce((sum,p)=>sum+p.target._childUpdateId,0),newBefore=b.bindPose.reduce((sum,p)=>sum+p.target._childUpdateId,0);
   // Alternating moving/frozen, looping and held final clocks exercises real
   // original channels without deriving expected values from this candidate.
   const time=frame<120?frame/60:frame<150?2:3+(frame-150)/60;
   const transition=frame>=90&&frame<110?{enabled:true,fromName:clipName,fromTime:.2,fromLoop:true,fromSpeed:.7,
    durationSeconds:.2,elapsedSeconds:(frame-90)/120}:null;
   for(const v of [a,b])sampleAnimation(v,clipName,time,true,transition,frame>=150);
   // NullEngine has no render loop. Advance the same scene clock used by a
   // browser render, otherwise same-frame caching masks all dirty SRT work.
   scene.incrementRenderId();
   for(let i=0;i<a.bindPose.length;i++){
    const x=a.bindPose[i].target,y=b.bindPose[i].target;
    assert.deepEqual(y.position.asArray(),x.position.asArray());assert.deepEqual(y.scaling.asArray(),x.scaling.asArray());
    assert.deepEqual(y.rotationQuaternion?.asArray(),x.rotationQuaternion?.asArray());
    assert.deepEqual(Array.from(y.computeWorldMatrix().m),Array.from(x.computeWorldMatrix().m));
   }
   for(let i=0;i<a.meshes.length;i++){
    const x=a.meshes[i],y=b.meshes[i];
    assert.deepEqual(Array.from(y.computeWorldMatrix().m),Array.from(x.computeWorldMatrix().m));
    assert.deepEqual(y.getBoundingInfo().boundingBox.vectorsWorld.map(v=>v.asArray()),x.getBoundingInfo().boundingBox.vectorsWorld.map(v=>v.asArray()));
    assert.deepEqual(y.getBoundingInfo().boundingSphere.centerWorld.asArray(),x.getBoundingInfo().boundingSphere.centerWorld.asArray());
    assert.equal(y.getBoundingInfo().boundingSphere.radiusWorld,x.getBoundingInfo().boundingSphere.radiusWorld);
   }
   oldUpdates+=a.bindPose.reduce((sum,p)=>sum+p.target._childUpdateId,0)-oldBefore;
   newUpdates+=b.bindPose.reduce((sum,p)=>sum+p.target._childUpdateId,0)-newBefore;
  }
  // Independent source inventory identifies GM/CA/LP/MM as constant SRT
  // clips. The other eight moving clips deliberately retain the stock path;
  // they remain full pose/matrix/bounds negative controls, not skipped cases.
  if(['gm','ca','lp','mm'].includes(family))assert.ok(newUpdates<oldUpdates,JSON.stringify({family,oldUpdates,newUpdates}));
  else assert.equal(newUpdates,oldUpdates,JSON.stringify({family,oldUpdates,newUpdates}));
  console.log(JSON.stringify({scope:'actual GLB/pose headless geometry oracle, not GPU/FPS',family,stem,frames:180,oldWorldUpdates:oldUpdates,newWorldUpdates:newUpdates,savedWorldUpdates:oldUpdates-newUpdates}));
 }finally{a?.dispose();b?.dispose();container?.dispose();scene.dispose();engine.dispose();}
});
