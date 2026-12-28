import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix,Mesh,NullEngine,Scene,TransformNode} from '@babylonjs/core';
import {createRigidNativeEffectMaterialPool} from '../../apps/web/rigid-native-effect-material-v78.mjs';
import {commitFormationWorld,drawFormationLayers,stageFormationLayer} from '../../apps/web/formation-layer-draws.mjs';
import {setNativeSequenceMeshOrder} from '../../apps/web/native-sequence-render-order.mjs';

function fixture(t,{uv=true,passes=2}={}){
  const engine=new NullEngine(),scene=new Scene(engine);
  const pool=createRigidNativeEffectMaterialPool({scene,formationLayers:true}),source={},unit=[1,1,1];
  const bone=Matrix.Translation(150,20,4).m;
  t.after(()=>{scene.dispose();engine.dispose();});
  function layer(id,optimized){
    const root=new TransformNode('root',scene),mesh=new Mesh('ring',scene);
    mesh.parent=root;root.setEnabled(false);
    setNativeSequenceMeshOrder(mesh,5,[10,0,0],[0,0,0],id);
    const adapter=pool.acquire(source,[mesh]),layers=adapter.layers;
    mesh.material=adapter.material;
    if(optimized)layers.staticAttachment=true;
    return {root,repeatMesh:mesh,repeatCount:passes,layers,
      sourceMaterials:[{nativeColor:adapter.color,rigidUV:uv?adapter.uv:null}]};
  }
  const fast=[],ordinary=[];
  for(let i=1;i<=4;i++){fast.push(layer(i,true));ordinary.push(layer(i,false));}
  const stage=(views,sizes,colors,optimized)=>{
    const ring=[];
    for(const [i,view]of views.entries()){
      ring.push(view);
      const size=[sizes[i],1,1];
      stageFormationLayer(view,bone,size,unit,.01,colors[i],i?ring:null);
      if(!i){
        Object.assign(ring,{bone,size,scale:unit,units:.01});
        if(optimized)ring.copiedLayers=0;
      }
    }
    return ring;
  };
  function draw(views,tie){
    const owner={rings:new Map([[5,views]])},plans=[owner];
    if(tie)plans.push({emitters:new Map([[5,{particles:[2]}]]),liveMeshes:new Map([[2,[tie]]])});
    drawFormationLayers(owner,plans);
    return views.filter(v=>v.root.isEnabled(false)).map(v=>v.repeatMesh._instanceDataStorage.overridenInstanceCount);
  }
  function compare(sizes,expected,{tie=false,begin=0}={}){
    const colors=sizes.map((_,i)=>({Color:[-.3,i+.15,1.7,1/(i+2)],Tex0UV:[-0,(i+.1)/7]}));
    const end=begin+sizes.length;
    const a=stage(fast.slice(begin,end),sizes,colors,true),b=stage(ordinary.slice(begin,end),sizes,colors,false);
    // Snapshot ownership is important if the next actor overwrites its
    // sampler scratch before the profession queues are flushed.
    bone[12]+=20;
    for(const row of colors){row.Color.fill(0);row.Tex0UV.fill(0);}
    assert.deepEqual(draw(a,tie&&ordinary[1]),expected);
    assert.deepEqual(draw(b,tie&&fast[1]),expected);
    for(let i=0;i<a.length;i++){
      assert.equal(a[i].root.isEnabled(false),b[i].root.isEnabled(false));
      assert.deepEqual(a[i].layers.colors,b[i].layers.colors);
      assert.deepEqual(a[i].layers.offsets,b[i].layers.offsets);
      assert.deepEqual(a[i].sourceBoneValues,b[i].sourceBoneValues);
      if(i)assert.notEqual(a[i].sourceBoneValues,a[0].sourceBoneValues);
      if(a[i].root.isEnabled(false))assert.deepEqual(a[i].root.getWorldMatrix().m,b[i].root.getWorldMatrix().m);
    }
    return a;
  }
  return {fast,ordinary,compare,bone,unit};
}

test('formation followers retain private rows through ties, changing leads and partial fades',t=>{
  const {compare,fast,ordinary}=fixture(t);
  const first=compare([1,1,1,1],[8]);
  assert.equal(first.copiedLayers,0b1110);
  assert.ok(Object.is(first[0].layers.offsets[2],-0));
  compare([1,1,1,1],[8]);
  commitFormationWorld(fast[1]);
  assert.equal(fast[1].root.getWorldMatrix().m[12],Math.fround(1.7));
  compare([1,1,1,1],[2,2,2,2],{tie:true});
  // Layer 3 copied layer 1. It cannot borrow that proof to join layer 2.
  assert.equal(compare([1,.8,1,1],[2,2,4]).copiedLayers,0b1100);
  for(const group of [fast,ordinary])group[1].repeatMesh.visibility=.5;
  compare([1,1,1,1],[2,2,4]);
  for(const group of [fast,ordinary])group[1].repeatMesh.visibility=1;
  compare([1,1,1,1],[8]);
  compare([1,1,1],[6],{begin:1});
});

test('static weapon lines retain zero UV despite sampled offsets, including after a split',t=>{
  const {compare}=fixture(t,{uv:false});
  const views=compare([1,1,1],[6]);
  assert.deepEqual(views[0].layers.offsets,new Float32Array(16));
  compare([1,1,1],[2,2,2],{tie:true});
  compare([1,1],[4],{begin:1});
});

test('single-pass layers keep the adapter validation for malformed colour or UV',t=>{
  const {compare,fast,bone,unit}=fixture(t,{passes:1});
  compare([1,1,1,1],[4]);
  const stage=(Color,Tex0UV)=>stageFormationLayer(fast[2],bone,unit,unit,.01,{Color,Tex0UV});
  assert.throws(()=>stage([1,2,NaN,4],[0,1]),/Invalid shared rigid native colour/);
  assert.throws(()=>stage([1,2,3,4],[Infinity,0]),/Invalid shared rigid native UV/);
  compare([1,1,1,1],[0,0,0,0],{tie:true});
});
