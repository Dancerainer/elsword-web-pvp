import test from 'node:test';
import assert from 'node:assert/strict';
import {AssetContainer,Animation,AnimationGroup,NullEngine,Scene,TransformNode,Vector3} from '@babylonjs/core';
import {createActorView,sampleAnimation} from '../../apps/web/actor-presentation.mjs';
import {createPrivateActorTiming,privateActorTiming} from '../../apps/web/actor-source-timing-v92.mjs';
function fixture(){
 const engine=new NullEngine(),scene=new Scene(engine),container=new AssetContainer(scene),node=new TransformNode('Bip01',scene);
 const group=new AnimationGroup('Move',scene),animation=new Animation('move','position',60,Animation.ANIMATIONTYPE_VECTOR3);
 animation.setKeys([{frame:0,value:Vector3.Zero()},{frame:60,value:new Vector3(10,20,30)}]);group.addTargetedAnimation(animation,node);
 container.transformNodes=[node];container.rootNodes=[node];container.animationGroups=[group];
 const pose={schemaVersion:1,frames:[],clips:[{name:'Move',durationSeconds:1,nativePlaybackField:2,tracks:[]}]};
 const handle=createPrivateActorTiming(pose),a=createActorView(container,scene,'private-a',.01,pose,{privateSourceTiming:handle,reuseSample:true}),b=createActorView(container,scene,'private-b',.01,pose,{privateSourceTiming:handle,reuseSample:true}),c=createActorView(container,scene,'ordinary',.01,pose);
 return {a,b,c,pose,handle,scene,container,dispose(){a.dispose();b.dispose();c.dispose();container.dispose();scene.dispose();engine.dispose();}};
}
test('private timing shares only opaque source values; ordinary timing remains mutable and independent',()=>{
 const f=fixture();try{
  assert.equal(f.a.sourceDurations,f.b.sourceDurations);assert.equal(f.a.sourcePlayback,f.b.sourcePlayback);
  assert.equal(f.a.sourcePlayback.set,undefined);assert.equal(f.a.sourcePlayback.clear,undefined);
  assert.notEqual(f.a.bip01,f.b.bip01);assert.notEqual(f.a.nativeBindings,f.b.nativeBindings);
  f.c.sourcePlayback.set('Move',1);assert.equal(f.a.sourcePlayback.get('Move'),2);
  f.pose.clips[0].durationSeconds=9;assert.equal(f.a.sourceDurations.get('Move'),1);
  assert.throws(()=>privateActorTiming(f.handle,{}),/mismatch/);
  for(const time of [0,.25,.5,1,1.25,1.75,2,2.25]){
   sampleAnimation(f.a,'Move',time,false);sampleAnimation(f.b,'Move',time,false);
   assert.deepEqual(f.a.bip01.position.asArray(),f.b.bip01.position.asArray());
   const expected=time%2<=1?time%2:2-time%2;assert.ok(Math.abs(f.a.bip01.position.x-10*expected)<1e-8);
  }
  assert.equal(f.a.channelBindings,null);
 }finally{f.dispose();}
});
test('disposing a shared view does not clear siblings or a subsequently created view',()=>{
 const f=fixture();try{
  f.a.dispose();f.a.dispose();assert.equal(f.a.sourcePlayback,null);
  assert.equal(f.b.sourceDurations.get('Move'),1);sampleAnimation(f.b,'Move',.5,false);assert.equal(f.b.bip01.position.x,5);
  const next=createActorView(f.container,f.scene,'later',.01,f.pose,{privateSourceTiming:f.handle});
  assert.equal(next.sourceDurations.get('Move'),1);next.dispose();
 }finally{f.dispose();}
});
test('source snapshot preserves duplicate names, missing duration derivation and zero',()=>{
 const channels={translation:{times:[0,.75]},rotation:{times:[0,.5]},scale:{times:[0,.25]}};
 const pose={clips:[{name:'same',durationSeconds:9,tracks:[]},{name:'same',tracks:[channels],nativePlaybackField:null},{name:'zero',durationSeconds:-0,tracks:[]}]};
 const row=privateActorTiming(createPrivateActorTiming(pose),pose);
 assert.equal(row.durations.get('same'),.75);assert.equal(row.playback.get('same'),null);assert.ok(Object.is(row.durations.get('zero'),-0));
});
