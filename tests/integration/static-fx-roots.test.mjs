import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import {resolve} from 'node:path';
import {Matrix,Mesh,MeshBuilder,NullEngine,Quaternion,Scene,TransformNode,Vector3} from '@babylonjs/core';
import {createActorView,getActorNativePoints} from '../../apps/web/actor-presentation.mjs';
import {installActiveMeshCandidates} from '../../apps/web/active-mesh-candidates.mjs';
import {syncFxBoneWorld} from '../../apps/web/fx-bone-world-v82.mjs';
import {shortenStaticFxRoots} from '../../apps/web/static-fx-roots.mjs';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';

function fixture(t){
  const engine=new NullEngine(),scene=new Scene(engine);
  scene.useRightHandedSystem=true;
  t.after(()=>{scene.dispose();engine.dispose();});
  return scene;
}

function model(scene){
  const root=new TransformNode('private',scene),empty=new Mesh('__root__',scene);
  const base=new TransformNode('Scene_Root',scene),joint=new TransformNode('Dummy01',scene);
  const first=MeshBuilder.CreatePlane('first',{},scene),second=MeshBuilder.CreatePlane('second',{},scene);
  empty.parent=root;empty.layerMask=0;base.parent=empty;first.parent=joint;joint.parent=base;second.parent=base;
  joint.scaling.set(.8,.7,.6);joint.rotationQuaternion=Quaternion.RotationYawPitchRoll(.1,.3,-.2);
  first.position.set(1,2,3);second.position.set(-4,5,-6);
  const nodesBySourceName=new Map(root.getDescendants().map(node=>[node.name,node]));
  return {root,empty,base,joint,first,second,nodesBySourceName,meshes:root.getChildMeshes(),groups:[],skeletons:[]};
}

test('only two identity ancestors are skipped through moving, frozen and reused FX poses',t=>{
  const scene=fixture(t),a=model(scene),b=model(scene),order=b.meshes.slice();
  assert.equal(shortenStaticFxRoots(b),true);
  assert.equal(b.joint.parent,b.root);assert.equal(b.first.parent,b.joint);assert.equal(b.second.parent,b.root);
  assert.equal(b.empty.isEnabled(false),false);
  assert.deepEqual(b.root.getChildMeshes(),order);
  const index=installActiveMeshCandidates(scene,{sceneMeshProvider:scene.getActiveMeshCandidates});
  const worlds=[Matrix.Identity(),Matrix.Identity()];
  const names=[...a.nodesBySourceName.keys()];
  for(let frame=0;frame<6;frame++){
    scene.incrementRenderId();
    for(const [i,v] of [a,b].entries()){
      v.root.setEnabled(frame!==3);v.second.setEnabled(frame!==2);
      if(frame>=1&&frame<=4){
        const pose=Matrix.Compose(new Vector3(-.2,.6,.8),Quaternion.RotationYawPitchRoll(.4,frame*.1,.5),new Vector3(1,frame,3));
        syncFxBoneWorld(v.root,worlds[i],pose.m);
      }else{
        if(v.root.isWorldMatrixFrozen)v.root.unfreezeWorldMatrix();
        v.root.scaling.setAll(.01);v.root.position.set(2,frame,7);
      }
    }
    index.commitEnabledChanges();
    const candidates=scene.getActiveMeshCandidates();
    assert.ok(!candidates.data.slice(0,candidates.length).includes(b.empty));
    for(const key of ['first','second']){
      assert.equal(b[key].isEnabled(),a[key].isEnabled());
      assert.deepEqual(b[key].computeWorldMatrix().m,a[key].computeWorldMatrix().m);
      assert.deepEqual(b[key].getBoundingInfo().boundingBox.minimumWorld.asArray(),
        a[key].getBoundingInfo().boundingBox.minimumWorld.asArray());
    }
    assert.deepEqual(getActorNativePoints(b,names),getActorNativePoints(a,names));
  }
  index.dispose();
});

test('non-identity, observed, animated and non-private layouts retain their original parents',t=>{
  const scene=fixture(t);
  for(const change of [
    v=>{v.empty.position.z=.001;},v=>{v.base.scaling.y=-1;},v=>{v.base.rotation.z=.2;},
    v=>{v.empty.layerMask=1;},v=>{v.base.setEnabled(false);},v=>{v.base.billboardMode=7;},
    v=>{v.groups.push({});},v=>{v.skeletons.push({});},v=>{v.joint.freezeWorldMatrix();},
    v=>{v.base.onAfterWorldMatrixUpdateObservable.add(()=>{});},
    v=>{new TransformNode('external',scene).parent=v.empty;},
    ()=>{scene.useRightHandedSystem=false;},
  ]){
    const v=model(scene);change(v);
    assert.equal(shortenStaticFxRoots(v),false,String(change));
    assert.equal(v.joint.parent,v.base);assert.equal(v.second.parent,v.base);
    assert.equal(v.empty.isEnabled(false),true);
    v.root.dispose();
  }
});

const assets=resolve(characterAssets,'lp');
const indexFile=resolve(assets,'fx/index.json');
test('converted formation GLBs keep their exact world matrices, node lookup and recursive disposal',{
  skip:skipModelTest('lp'),
},async t=>{
  const scene=fixture(t),templates=JSON.parse(readFileSync(indexFile,'utf8')).templates;
  for(const name of ['ADD_NAJANG_01','ADD_Effect_Line12_5','ADD_Effect_Line05_2']){
    const container=await loadPoseContainer(scene,resolve(assets,templates[name].glb),{materials:true});
    const view=createActorView(container,scene,'fx-'+name,.01,null,{cloneMaterials:false,omitRigidPickingCache:true});
    const nodes=[...view.nodesBySourceName],meshes=view.meshes.slice();
    meshes[0].layerMask=0;
    view.root.position.set(1.25,2.75,-3);view.root.rotationQuaternion=Quaternion.RotationYawPitchRoll(.3,-.1,.4);
    const poses=meshes.map(m=>m.computeWorldMatrix(true).m.slice());
    assert.equal(shortenStaticFxRoots(view),true,name);
    assert.deepEqual(view.root.getChildMeshes(),meshes);
    for(const [id,node]of nodes)assert.equal(view.nodesBySourceName.get(id),node);
    for(const [i,m]of meshes.entries())assert.deepEqual(m.computeWorldMatrix(true).m,poses[i]);
    view.dispose();
    for(const [,node]of nodes)assert.ok(node.isDisposed());
    assert.equal(scene.meshes.length,0);assert.equal(scene.transformNodes.length,0);
    container.dispose();
  }
});
