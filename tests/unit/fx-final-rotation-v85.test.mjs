import test from 'node:test';
import assert from 'node:assert/strict';
import {Quaternion,NullEngine,Scene,TransformNode} from '@babylonjs/core';
import {createFinalFxRotationCommit} from '../../apps/web/fx-final-rotation-v85.mjs';
const staticBinding=(target,raw,property='rotationQuaternion')=>({target,property,channel:{times:[0,1],values:[[...raw],[...raw]]},sampleValue:Float64Array.from(raw)});

test('final FX quaternion commit matches the stock normalization arithmetic including raw nonunit and signed zero',()=>{
 const target={rotationQuaternion:Quaternion.Identity()},binding=staticBinding(target,[0,-.258819043636322,0,.9659258127212524]);
 const plan=createFinalFxRotationCommit([binding],[{target}]);
 for(const raw of [[-.7071067690849304,0,0,.7071067690849304],[0,-.258819043636322,0,.9659258127212524],
  [-0,0,-0,1],[0,0,0,.9999999403953552],[0,0,0,0],[1e-200,-1e-200,0,1e-200],[1e100,1e100,-1e100,1e100]]){
  const expected=Quaternion.FromArray(raw).normalize();binding.sampleValue.set(raw);
  assert.equal(plan.prepare(),true);plan.commit();assert.deepEqual(target.rotationQuaternion.asArray(),expected.asArray());
 }
});

test('complete private plans preserve last duplicate channel and sparse target final normalization',()=>{
 const target={rotationQuaternion:Quaternion.Identity()},sparse={rotationQuaternion:new Quaternion(0,0,0,.9999999403953552)};
 const bindings=[[0,0,.2,.3],[0,.7071067690849304,0,.7071067690849304]].map(value=>staticBinding(target,value));
 const plan=createFinalFxRotationCommit(bindings,[{target},{target:sparse}]);
 assert.equal(plan.prepare(),true);plan.commit();
 assert.deepEqual(target.rotationQuaternion.asArray(),Quaternion.FromArray(bindings[1].sampleValue).normalize().asArray());
 assert.deepEqual(sparse.rotationQuaternion.asArray(),[0,0,0,1]);
 assert.equal(createFinalFxRotationCommit(bindings,[{target},{target}]),null,'duplicate final normalizations retain original order');
 assert.equal(createFinalFxRotationCommit(bindings,[{target:sparse}]),null,'a missing sampled output cannot be omitted');
 assert.equal(createFinalFxRotationCommit([{target,property:'position.x',channel:null}],[{target}]),null);
 target.rotationQuaternion=null;assert.equal(plan.prepare(),false,'missing required output retains original error path');
 target.rotationQuaternion=Quaternion.Identity();target.rotationQuaternion.normalize=()=>target.rotationQuaternion;
 assert.equal(plan.prepare(),false,'custom normalizer retains the original consumer');
});

test('an unchanged final author rotation does not invalidate its real Babylon world matrix',()=>{
 const engine=new NullEngine(),scene=new Scene(engine),node=new TransformNode('private-fx',scene);
 try{node.rotationQuaternion=Quaternion.Identity();
  const binding=staticBinding(node,[0,-.258819043636322,0,.9659258127212524]);
  const plan=createFinalFxRotationCommit([binding],[{target:node}]);assert.equal(plan.prepare(),true);plan.commit();node.computeWorldMatrix();
  const before=node._childUpdateId,world=Array.from(node.getWorldMatrix().m);
  // A real render increments this id. Without it Babylon intentionally returns
  // the prior matrix before examining quaternion dirtiness on the same frame.
  for(let i=0;i<240;i++){assert.equal(plan.prepare(),true);plan.commit();scene.incrementRenderId();node.computeWorldMatrix();assert.deepEqual(Array.from(node.getWorldMatrix().m),world);}
  assert.equal(node._childUpdateId,before);
  for(let i=0;i<240;i++){node.rotationQuaternion.set(...binding.sampleValue).normalize();scene.incrementRenderId();node.computeWorldMatrix();assert.deepEqual(Array.from(node.getWorldMatrix().m),world);}
  assert.equal(node._childUpdateId-before,240,'stock raw/final toggles do cause 240 redundant world calculations');
 }finally{scene.dispose();engine.dispose();}
});

test('authored moving SRT groups use the stock path while static nonunit groups remain eligible',()=>{
 const target={rotationQuaternion:Quaternion.Identity()},q=staticBinding(target,[0,.7071067690849304,0,.7071067690849304]);
 for(const property of ['position','scaling','rotationQuaternion']){
  const changing=staticBinding(target,property==='rotationQuaternion'?[0,0,0,1]:[0,0,0],property);changing.channel.values[1][0]=1;
  assert.equal(createFinalFxRotationCommit([q,changing],[{target}]),null,`${property} needs the stock moving path`);
 }
 const parent={rotationQuaternion:Quaternion.Identity()},parentMove=staticBinding(parent,[0,0,0],'position');
 target.parent=parent;parentMove.channel.values[1][0]=10;
 assert.equal(createFinalFxRotationCommit([q,parentMove],[{target},{target:parent}]),null,'a moving ancestor keeps the entire group on the stock path');
 assert.equal(createFinalFxRotationCommit([staticBinding(target,[0,0,0,1])],[{target}]),null,'unit-only group has no raw/final write to remove');
 const packed={...q,channel:{times:[0,1],stride:4,values:Float64Array.from([...q.sampleValue,...q.sampleValue])}};
 const plan=createFinalFxRotationCommit([packed],[{target}]);assert.ok(plan);assert.equal(plan.prepare(),true);
 target.rotationQuaternion=new Quaternion();assert.equal(plan.prepare(),true,'stock quaternion replacement retains support');
 const original=Quaternion.prototype.normalize;
 try{Quaternion.prototype.normalize=function(){return this;};assert.equal(plan.prepare(),false,'prototype method changes retain the original consumer');}
 finally{Quaternion.prototype.normalize=original;}
 assert.equal(plan.prepare(),true);
});
