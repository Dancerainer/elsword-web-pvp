import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshBuilder,NullEngine,Quaternion,Scene,TransformNode} from '@babylonjs/core';
import {installNativeCharacterEdge,updateNativeCharacterEdge} from '../../apps/web/native-character-edge.mjs';
import {captureActorPresentation,createActorRenderClock,interpolateActorPresentation} from '../../apps/web/actor-render-clock.mjs';

test('a stable native edge retains its local pose and follows parent, Euler and quaternion edits',()=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  try{
    const parent=new TransformNode('arm',scene);
    const source=MeshBuilder.CreateBox('weapon',{},scene);
    source.parent=parent;source.renderOutline=true;
    const {edge}=installNativeCharacterEdge(source);
    let updated=0;
    edge.onAfterWorldMatrixUpdateObservable.add(()=>updated++);
    function sync(){
      updateNativeCharacterEdge(source);
      scene.incrementRenderId();
      parent.computeWorldMatrix();
      assert.deepEqual(edge.computeWorldMatrix().m,source.computeWorldMatrix().m);
    }
    sync();
    const initial=updated;
    sync();sync();assert.equal(updated,initial);
    parent.position.x=42;sync();assert.ok(updated>initial);
    source.rotation.x=.25;source.position.y=-0;source.scaling.z=1.25;sync();
    assert.ok(Object.is(edge.position.y,-0));
    source.rotationQuaternion=Quaternion.FromEulerAngles(.1,.2,.3);sync();
    assert.notEqual(edge.rotationQuaternion,source.rotationQuaternion);
    const rotated=updated;
    sync();assert.equal(updated,rotated);
    source.rotationQuaternion.w=.6;sync();
    source.rotationQuaternion=null;source.rotation.z=1;sync();
    assert.equal(edge.rotationQuaternion,null);
  }finally{scene.dispose();engine.dispose();}
});

test('private render snapshots interpolate the same fields as a full capture during catch-up',()=>{
  const clock=createActorRenderClock(),actors=[1,2].map(id=>({
    id,x:3*id,y:1,z:0,deathAlpha:1,state:'move',stateSerial:1,
    animationName:'dash',animationTime:0,animationTransitionSerial:1,
    presentationTransition:{serial:1,enabled:true,elapsedSeconds:0,source:{time:0}},
    core:{phase:'follow',x:5,y:0,z:0,animationName:'idle',animationTime:0},
  }));
  clock.reset(actors);
  let prior=actors.map(captureActorPresentation);
  for(let i=1;i<=6;i++){
    for(const actor of actors){
      actor.x+=2;actor.y-=3;actor.deathAlpha-=.1;actor.animationTime+=.1;
      actor.core.x+=1;actor.core.animationTime+=.05;
      actor.presentationTransition.source.time=i;
      actor.presentationTransition.elapsedSeconds+=.25;
    }
    if(i===2)actors[0].presentationTransition.serial++;
    if(i===3)actors[1].core.phase='attack';
    if(i===4)actors[0].animationTime=0;
    if(i===5)actors[1].animationTransitionSerial++;
    actors.reverse();clock.push(actors);
    for(const f of [0,.37,1])assert.deepEqual(clock.sample(actors,f),actors.map(actor=>
      interpolateActorPresentation(prior.find(p=>p.id===actor.id),actor,f)));
    prior=actors.map(captureActorPresentation);
  }
});
