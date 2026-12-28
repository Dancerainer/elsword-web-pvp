import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix,Mesh,NullEngine,Quaternion,Scene,TransformNode,Vector3} from '@babylonjs/core';
import {drawFormationLayers} from '../../apps/web/formation-layer-draws.mjs';
import {setNativeSequenceMeshOrder} from '../../apps/web/native-sequence-render-order.mjs';

function stars(t){
  const engine=new NullEngine(),scene=new Scene(engine);
  scene.useRightHandedSystem=true;
  t.after(()=>{scene.dispose();engine.dispose();});
  function create(i){
    const root=new TransformNode('root'+i,scene),mesh=new Mesh('star'+i,scene);
    mesh.parent=root;
    // Nonidentity sprite orientation and a submillimetre model offset.
    mesh.rotationQuaternion=Quaternion.RotationYawPitchRoll(1.2,-.35,.9);
    mesh.position.set(0,0,-.000012109450835851021);
    root.rotationQuaternion=Quaternion.Identity();
    root.setEnabled(false);
    setNativeSequenceMeshOrder(mesh,5,[40,0,0],[0,0,0],i);
    const colors=new Float32Array(32);
    return {root,groups:[],skeletons:[],repeatCount:3,repeatMesh:mesh,
      layers:{worlds:new Float32Array(128),color:colors.subarray(0,4),colors}};
  }
  const a=create(1),b=create(2);
  function draw(views=[a,b]){
    const own={rings:new Map([[5,views]])};
    drawFormationLayers(own,[own]);
  }
  draw();
  return {a,b,draw,scene};
}

test('a disabled star uses the exact parent and local Float32 product until promoted',t=>{
  const {a,b,draw,scene}=stars(t),mesh=b.repeatMesh;
  assert.ok(a.root.isEnabled()&&!b.root.isEnabled());
  for(let tick=0;tick<16;tick++){
    scene.incrementRenderId();
    b.root.position.set(tick*.3721,23.412,-32.1);
    b.root.scaling.set(tick*.002,-Math.sin(tick*.2),.0032);
    Quaternion.RotationYawPitchRollToRef(tick*.13,tick*.2,tick*.3,b.root.rotationQuaternion);
    const rootId=b.root._childUpdateId,meshId=mesh._childUpdateId;
    draw();
    assert.equal(b.root._childUpdateId,rootId);
    assert.equal(mesh._childUpdateId,meshId);
    assert.deepEqual(a.layers.worlds.slice(16,32),mesh.computeWorldMatrix(true).m);
  }
  b.root.position.x=182.14;
  draw();
  const stored=a.layers.worlds.slice(16,32),prior=mesh._childUpdateId;
  draw([b]);
  assert.ok(b.root.isEnabled()&&mesh._childUpdateId>prior);
  assert.deepEqual(b.layers.worlds.slice(0,16),stored);
  assert.deepEqual(mesh.getWorldMatrix().m,stored);
});

test('star followers refresh changed or observed hierarchies through Babylon',t=>{
  const {a,b,draw,scene}=stars(t),mesh=b.repeatMesh;
  function check(){
    b.root.position.x+=1;
    const before=mesh._childUpdateId;
    draw();
    assert.ok(mesh._childUpdateId>before);
    assert.deepEqual(a.layers.worlds.slice(16,32),mesh.computeWorldMatrix(true).m);
  }
  mesh.position.z+=.003;
  check();
  b.groups.push({});
  check();
  b.groups.length=0;
  let observed=0;
  const observer=b.root.onAfterWorldMatrixUpdateObservable.add(()=>observed++);
  check();
  assert.ok(observed>=2);
  b.root.onAfterWorldMatrixUpdateObservable.remove(observer);
  b.root.freezeWorldMatrix(Matrix.Translation(15,20,30));
  check();
  b.root.unfreezeWorldMatrix();
  mesh.setPivotPoint(new Vector3(1,2,3));
  check();
  mesh.setPivotMatrix(Matrix.Identity());
  const middle=new TransformNode('middle',scene);
  middle.parent=b.root;mesh.parent=middle;
  middle.position.z=12;
  check();
});
