import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFormationLayers,commitFormationWorld,stageFormationLayer} from '../../apps/web/formation-layer-draws.mjs';
import {Matrix,NullEngine,Scene,TransformNode} from '@babylonjs/core';
import {setNativeSequenceMeshOrder} from '../../apps/web/native-sequence-render-order.mjs';
import {ADD_FORMATION_EFFECT_SET,createFormationPoseCache,formationBone,formationGlowBone} from '../../apps/web/add-formation-effects.mjs';

test('formation anchors are local to a bone, actor and single simulation or presentation pose',()=>{
  let calls=0;
  const cache=createFormationPoseCache({effectAnchorSampler(parent,actor){
    calls++;return {position:[actor.x,0,0]};
  }});
  function parent(name,fields={}){
    const p={setName:ADD_FORMATION_EFFECT_SET,definition:{BONE_NAME:'Hand',NAME:name,EFFECT_TYPE:8,TRACE_MATRIX:1,...fields}};
    p.formationBone=formationBone(p);return p;
  }
  const a=parent('ADD_NAJANG_02'),b=parent('ADD_NAJANG_03'),actor={x:1},state={};
  cache.begin(state);
  const result=cache.sample(a,actor,state);
  assert.equal(cache.sample(b,actor,state),result);
  assert.equal(calls,1);
  assert.notEqual(cache.sample(b,{x:1},state),result);
  assert.notEqual(cache.sample(parent('ring',{BONE_NAME:'Arm'}),actor,state),result);
  assert.notEqual(cache.sample(parent('ring',{POSITION_OFFSET_Y:2}),actor,state),result);
  assert.notEqual(cache.sample(b,actor,{}),result);
  actor.x=2;cache.end();cache.begin(state);
  assert.deepEqual(cache.sample(b,actor,state).position,[2,0,0]);
  cache.end();
  actor.x=3;assert.deepEqual(cache.sample(a,actor,state).position,[3,0,0]);
});

test('only a matching weapon glow borrows an already sampled position for this pose',()=>{
  const anchors=[],cache=createFormationPoseCache({effectAnchorSampler(parent,actor){
    const value={position:[actor.x,20,30]};
    if(parent.definition.TRACE_MATRIX===1)value.matrix=Matrix.Identity().m;
    anchors.push(value);return value;
  }});
  const state={},actor={x:2};
  const line={setName:ADD_FORMATION_EFFECT_SET,definition:{NAME:'ADD_Effect_Line05_2',BONE_NAME:'Weapon03',EFFECT_TYPE:8,TRACE_MATRIX:1}};
  line.formationBone=formationBone(line);
  const glow={setName:ADD_FORMATION_EFFECT_SET,definition:{NAME:'ADD_Effect_Explosion_29_1',BONE_NAME:'Weapon03',EFFECT_TYPE:8,TRACE:1}};
  glow.formationGlowBone=formationGlowBone(glow);
  assert.equal(glow.formationGlowBone,'Weapon03');
  assert.equal(formationBone(glow),null);
  cache.begin(state);
  assert.deepEqual(cache.position(glow,actor,state),[2,20,30]);
  const full=cache.sample(line,actor,state);
  assert.equal(anchors.length,2,'a position cannot supply a matrix');
  assert.ok(full.matrix);
  assert.equal(cache.position(glow,actor,state),full.position);
  assert.equal(anchors.length,2);
  assert.notEqual(cache.position(glow,{x:2},state),full.position);
  assert.notEqual(cache.position(glow,actor,{}),full.position);
  cache.end();actor.x=-8;cache.begin(state);
  assert.deepEqual(cache.position(glow,actor,state),[-8,20,30]);
  for(const fields of [{POSITION_OFFSET_X:1},{NAME:'other'},{BONE_NAME:'Weapon07'},{TRACE_MATRIX:1},{TRACE:0}]){
    assert.equal(formationGlowBone({...glow,definition:{...glow.definition,...fields}}),null);
  }
  assert.equal(formationGlowBone({...glow,sourceTargetMeshId:17}),null);
  assert.equal(formationGlowBone({...glow,birthAnchor:{customPosition:true}}),null);
  cache.end();
});

const material={};
function ring(id,distance=0){
  const repeatMesh={material,visibility:1};
  setNativeSequenceMeshOrder(repeatMesh,5,[distance,0,0],[0,0,0],id);
  let enabled=true;
  const colors=new Float32Array(32),offsets=new Float32Array(16);
  colors.set([id,0,1,.5]);offsets.set([0,id]);
  return {root:{isWorldMatrixFrozen:true,isEnabled:()=>enabled,setEnabled:v=>{enabled=v;}},
    sourceBoneValues:new Float32Array(16),repeatCount:2,repeatMesh,
    layers:{colors,offsets,color:colors.subarray(0,4),uv:offsets.subarray(0,2)}};
}
function draw(views,other=null){
  const own={rings:new Map([[5,views]])},plans=[own];
  if(other)plans.push({emitters:new Map([[5,{particles:[2]}]]),liveMeshes:new Map([[2,[other]]])});
  drawFormationLayers(own,plans);
  assert.equal(own.rings.size,0);
  return views.filter(v=>v.root.isEnabled()).map(v=>v.repeatMesh.overridenInstanceCount);
}

test('a follower copies only exact layer transforms and retains a private sampled array',()=>{
  const [lead,follower]=[ring(1),ring(2)];
  const bone=Matrix.Translation(150,200,30).m,size=[1.1,2,3],scale=[2,3,4],units=.01;
  const values={Color:[1,.5,.25,.75]};
  for(const v of [lead,follower])v.sourceMaterials=[{nativeColor:{setColor:c=>v.layers.colors.set(c)}}];
  stageFormationLayer(lead,bone,size,scale,units,values);
  const group=Object.assign([lead,follower],{bone,size,scale,units});
  stageFormationLayer(follower,bone,[...size],scale,units,values,group);
  assert.notEqual(follower.sourceBoneValues,lead.sourceBoneValues);
  assert.deepEqual(follower.sourceBoneValues,lead.sourceBoneValues);
  lead.sourceBoneValues[12]=-100;
  assert.equal(follower.sourceBoneValues[12],1.5);
  for(const args of [[bone,[.2,2,3],scale,units],[bone,size,[1,2,3],units],
      [Matrix.Translation(140,200,30).m,size,scale,units],[bone,size,scale,.02]]){
    stageFormationLayer(follower,...args,values,group);
    const copied=Float32Array.from(follower.sourceBoneValues);
    stageFormationLayer(follower,...args,values);
    assert.deepEqual(copied,follower.sourceBoneValues);
  }
});

test('formation draws keep the UV, color and both passes of all four attached particles in order',()=>{
  const views=[1,2,3,4].map(id=>ring(id));
  assert.deepEqual(draw(views),[8]);
  assert.deepEqual([...views[0].layers.colors].filter((_,i)=>i%4===0),[1,1,2,2,3,3,4,4]);
  assert.deepEqual([...views[0].layers.offsets].filter((_,i)=>i%2===1),[1,1,2,2,3,3,4,4]);
  views[2].sourceBoneValues[4]=.125;
  assert.deepEqual(draw(views),[4,2,2]);
  assert.deepEqual(draw(views.slice(1)),[2,2,2]);
  views[2].sourceBoneValues[4]=0;
  assert.deepEqual(draw(views.slice(1)),[6]);
});

test('a packed follower can become the lead or be inspected after its source pose buffer changes',t=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  t.after(()=>{scene.dispose();engine.dispose();});
  const views=[ring(1),ring(2)],world=Matrix.Identity().m,unit=[1,1,1];
  for(const v of views){
    v.root=new TransformNode('bone',scene);
    v.sourceMaterials=[{nativeColor:{setColor:c=>v.layers.colors.set(c)},rigidUV:{setUV:uv=>v.layers.offsets.set(uv)}}];
  }
  const stage=(v,x)=>{
    world[12]=x;
    stageFormationLayer(v,world,unit,unit,.01,{Color:[.5,.75,.25,1],Tex0UV:[.25,0]});
  };
  for(const v of views)stage(v,200);
  world[12]=-1;
  assert.deepEqual(draw(views),[4]);
  const [a,b]=views;
  assert.equal(a.root.getWorldMatrix().m[12],2);
  assert.equal(b.sourceBoneWorld,undefined);
  assert.deepEqual([...a.layers.colors.slice(12,16)],[.5,.75,.25,1]);
  assert.deepEqual([...a.layers.offsets.slice(6,8)],[.25,0]);
  commitFormationWorld(b);
  assert.equal(b.root.getWorldMatrix().m[12],2);
  stage(a,300);stage(b,300);
  assert.deepEqual(draw(views),[4]);
  assert.equal(b.root.getWorldMatrix().m[12],2);
  stage(b,400);
  assert.deepEqual(draw([b]),[2]);
  assert.equal(b.root.getWorldMatrix().m[12],4);
  stage(a,500);stage(b,600);
  assert.deepEqual(draw(views),[2,2]);
  assert.deepEqual(views.map(v=>v.root.getWorldMatrix().m[12]),[5,6]);
});

test('other clocks at the same distance, visibility, size and material changes prevent unsafe packing',()=>{
  const views=[ring(1),ring(2)];
  assert.deepEqual(draw([ring(1),ring(2,200)]),[2,2]);
  for(const key of ['alphaIndex','isVisible']){
    views[1].repeatMesh[key]=key==='alphaIndex'?20:false;
    assert.deepEqual(draw(views),[2,2]);
    delete views[1].repeatMesh[key];
  }
  assert.deepEqual(draw(views,ring(2,200)),[4]);
  assert.deepEqual(draw(views,ring(2)),[2,2]);
  views[1].repeatMesh.visibility=.9;
  assert.deepEqual(draw(views),[2,2]);
  views[1].repeatMesh.visibility=1;
  views[1].repeatMesh.material={};
  assert.deepEqual(draw(views),[2,2]);
  views[1].repeatMesh.material=material;
  views[1].root.isWorldMatrixFrozen=false;
  assert.deepEqual(draw(views),[2,2]);
  assert.deepEqual(draw([1,2,3,4,5].map(id=>ring(id))),[8,2]);
});

function stars(n,passes=3){
  const geometry={};
  return Array.from({length:n},(_,index)=>{
    const v=ring(index+1);
    v.repeatCount=passes;
    v.layers.worlds=new Float32Array(128);
    v.repeatMesh.geometry=geometry;
    v.repeatMesh.computeWorldMatrix=()=>Matrix.Translation(index+1,0,0);
    return v;
  });
}

test('stardust batches retain each world, colour and consecutive pass in birth order',()=>{
  for(const passes of [1,3]){
    const views=stars(10,passes);
    assert.deepEqual(draw(views),[8*passes,2*passes]);
    assert.equal(views[0].repeatMesh.alwaysSelectAsActiveMesh,true);
    for(let i=0;i<views.length;i++){
      const batch=views[i<8?0:8].layers;
      assert.equal(batch.passes,passes);
      assert.equal(batch.colors[(i%8)*4],i+1);
      assert.equal(batch.worlds[(i%8)*16+12],i+1);
    }
    assert.deepEqual(draw(views.slice(1,4)),[3*passes]);
    assert.equal(views[1].layers.worlds[12],2);
    assert.deepEqual(draw([views[1]]),[passes===1?0:passes]);
    assert.equal(views[1].repeatMesh.alwaysSelectAsActiveMesh,false);
  }
});

test('stardust does not group different meshes, masks, pass counts or interleaved clocks',()=>{
  const pair=stars(2);
  assert.deepEqual(draw(pair,ring(2)),[3,3]);
  assert.deepEqual(draw(pair,ring(2,200)),[6]);
  pair[1].repeatCount=1;
  assert.deepEqual(draw(pair),[3,0]);
  for(const property of ['layerMask','visibility','geometry','material','alphaIndex']){
    const views=stars(2);
    views[1].repeatMesh[property]=12;
    assert.deepEqual(draw(views),[3,3]);
  }
  const split=stars(3);
  split[1].splitDraws=[{}];
  split[1].repeatMesh.overridenInstanceCount=0;
  assert.deepEqual(draw(split),[3,0,3]);
});
