import test from 'node:test';
import assert from 'node:assert/strict';
import {AssetContainer,MeshBuilder,NullEngine,PBRMaterial,Scene} from '@babylonjs/core';
import {createActorView,sampleAnimation} from '../../apps/web/actor-presentation.mjs';
import {createPrivateActorTiming} from '../../apps/web/actor-source-timing-v92.mjs';
import {installOwnedFxMaterialUpdates} from '../../apps/web/fx-owned-material-updates.mjs';

function fixture(t){
  const engine=new NullEngine(),scene=new Scene(engine,{useMaterialMeshMap:true});
  const container=new AssetContainer(scene),source=new PBRMaterial('source',scene);
  const leaf=MeshBuilder.CreatePlane('plane',{},scene);leaf.material=source;
  container.materials.push(source);container.meshes.push(leaf);container.removeAllFromScene();
  const pose={schemaVersion:1,frames:[],clips:[]},privateSourceTiming=createPrivateActorTiming(pose);
  const create=(id,options={})=>createActorView(container,scene,id,.01,pose,
    {cloneMaterials:false,privateSourceTiming,reuseSample:true,...options});
  t.after(()=>{container.dispose();scene.dispose();engine.dispose();});
  return {create,scene,container,source,leaf};
}

test('static private caches stay unallocated through a missing clip and disposal, and remain independent when used',t=>{
  const {create}=fixture(t),a=create('a'),b=create('b'),idle=create('idle');
  const ordinary=create('ordinary',{privateSourceTiming:null});
  const fields=['frameRates','nativeBindings','missing'];
  assert.equal(sampleAnimation(idle,'absent',.2),false);
  idle.dispose();idle.dispose();
  for(const key of fields){
    assert.equal(typeof Object.getOwnPropertyDescriptor(idle,key).get,'function');
    const Type=key==='missing'?Set:Map;
    assert.ok(Object.getOwnPropertyDescriptor(ordinary,key).value instanceof Type);
    assert.ok(a[key] instanceof Type);
    assert.notEqual(a[key],b[key]);assert.equal(a[key],a[key]);
    if(Type===Set)a[key].add('a');else a[key].set('a',1);
    assert.equal(b[key].size,0);
  }
  b.missing.add('live');b.nativeBindings=new Map([['clip',[]]]);
  const held=fields.map(key=>a[key]);
  a.dispose();assert.ok(held.every(store=>store.size===0));
  assert.ok(b.missing.has('live'));assert.ok(b.nativeBindings.has('clip'));
  b.dispose();ordinary.dispose();
});

test('no owned materials leaves shared resources and observers untouched even after a later addition',t=>{
  const {create,scene,source,leaf}=fixture(t),a=create('a'),b=create('b');
  const dispose=a.dispose,dirty=source._markAllSubMeshesAsDirty;
  const observers=scene.onMeshRemovedObservable.observers.length;
  const first=installOwnedFxMaterialUpdates(a),second=installOwnedFxMaterialUpdates(b);
  const expected={installed:0,scopedCalls:0,visitedMeshes:0,fallbacks:0,released:true,active:0};
  assert.notEqual(first,second);assert.deepEqual(first.proof(),expected);
  first.proof().installed=1;assert.deepEqual(first.proof(),expected);
  assert.equal(a.dispose,dispose);assert.equal(scene.onMeshRemovedObservable.observers.length,observers);
  assert.equal(a.meshes[0].material,source);assert.equal(a.ownedMaterials.length,0);
  a.ownedMaterials.push(source);
  first.release();first.release();assert.deepEqual(first.proof(),expected);
  assert.equal(a.ownedMaterials.pop(),source);
  assert.equal(source._markAllSubMeshesAsDirty,dirty);
  a.dispose();a.dispose();assert.deepEqual(second.proof(),expected);
  assert.equal(b.meshes[0].material,source);assert.ok(!leaf.geometry.isDisposed());
  second.release();b.dispose();assert.ok(!leaf.geometry.isDisposed());
});

test('owned PBR material still installs and releases independently from an empty sibling',t=>{
  const {create,source}=fixture(t),shared=create('shared'),privateView=create('private',{cloneMaterials:true});
  const idle=installOwnedFxMaterialUpdates(shared),active=installOwnedFxMaterialUpdates(privateView);
  assert.notEqual(privateView.meshes[0].material,source);
  assert.equal(active.proof().installed,1);assert.equal(active.proof().active,1);
  idle.release();shared.dispose();assert.equal(active.proof().active,1);
  privateView.dispose();assert.equal(active.proof().active,0);assert.ok(active.proof().released);
});

test('only newly owned material, texture and morph entries appended while cloning are released',t=>{
  const {container,scene,create}=fixture(t);
  const released=[],entries=[];
  // Simulate a loader registering both source objects and private copies in
  // the same synchronous append window. Restore the real lists before teardown.
  const instantiate=container.instantiateModelsToScene.bind(container);
  container.instantiateModelsToScene=(...args)=>{
    const result=instantiate(...args);
    for(const key of ['materials','multiMaterials','textures','morphTargetManagers']){
      const shared={dispose(){released.push('shared '+key);}},own={dispose(){released.push(key);}};
      container[key].push(shared);scene[key].push(shared,own);entries.push({key,shared,own});
    }
    return result;
  };
  try{
    const view=create('mixed');
    assert.deepEqual(view.ownedMaterials,entries.slice(0,2).map(row=>row.own));
    view.dispose();view.dispose();
    assert.deepEqual(released,['materials','multiMaterials','textures','morphTargetManagers']);
  }finally{
    for(const {key,shared,own} of entries){
      container[key].splice(container[key].indexOf(shared),1);
      for(const item of [shared,own])scene[key].splice(scene[key].indexOf(item),1);
    }
  }
});
