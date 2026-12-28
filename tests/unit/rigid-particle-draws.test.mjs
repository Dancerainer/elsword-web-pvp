import test from 'node:test';
import assert from 'node:assert/strict';
import {AssetContainer,FreeCamera,MeshBuilder,NullEngine,PBRMaterial,Scene,Vector3} from '@babylonjs/core';
import {canRepeatRigidParticleDraw} from '../../apps/web/rigid-native-effect-material-v78.mjs';
import {compareNativeTransparentSubMeshes} from '../../apps/web/native-sequence-render-order.mjs';
import {createEffectsView} from '../helpers/effects-view-ready.mjs';

function fixture(t,{instanced=true}={}){
  const engine=new NullEngine(),scene=new Scene(engine),container=new AssetContainer(scene);
  new FreeCamera('camera',new Vector3(0,0,-10),scene);
  engine._webGLVersion=2;
  engine.getCaps().instancedArrays=instanced;
  const mesh=MeshBuilder.CreatePlane('source',{},scene);
  mesh.material=new PBRMaterial('source',scene);
  container.meshes=[mesh];container.materials=[mesh.material];container.rootNodes=[mesh];
  container.removeAllFromScene();
  t.after(()=>{container.dispose();scene.dispose();engine.dispose();});
  return {engine,scene,mesh,container};
}

test('a repeat draw requires one rigid drawable with a single submesh on WebGL2',t=>{
  const {engine,mesh,container}=fixture(t);
  assert.equal(canRepeatRigidParticleDraw(engine,container),true);
  const srt={target:mesh,animation:{targetProperty:'scaling'}};
  const animated=group=>canRepeatRigidParticleDraw(engine,{...container,animationGroups:[group]});
  assert.equal(animated({targetedAnimations:[srt]}),true);
  assert.equal(animated({isStarted:true,targetedAnimations:[srt]}),false);
  assert.equal(animated({targetedAnimations:[{...srt,target:mesh.material}]}),false);
  assert.equal(animated({targetedAnimations:[{...srt,animation:{targetProperty:'visibility'}}]}),false);
  for(const [field,value] of [['meshes',[mesh,mesh]],['meshes',[]],['animationGroups',[{}]],['skeletons',[{}]]])
    assert.equal(canRepeatRigidParticleDraw(engine,{...container,[field]:value}),false);
  mesh.subMeshes.push(mesh.subMeshes[0]);
  assert.equal(canRepeatRigidParticleDraw(engine,container),false);
  mesh.subMeshes.pop();engine._webGLVersion=1;
  assert.equal(canRepeatRigidParticleDraw(engine,container),false);
});

async function burst(t,{instanced=true,depth=false,blend='D3DBLEND_INVSRCALPHA',shared,x=0,particleType='PT_MESH'}={}){
  const {engine,scene,container}=shared??fixture(t,{instanced});
  const name='test-spark',profile={states:{one:{raw:name}},skillCatalog:[],effectSets:{},damageEffects:{},components:{}};
  const template={name,kind:'particle',glb:'spark.glb',poseData:'pose',fields:{
    particleType,Mesh:'spark.Y',Emitrate:200,DrawCount:3,NumParticles:1,TriggerCount:1,Lifetime:.5,
    ZWriteEnable:depth,DestBlendMode:blend,
  },events:[[0,1],[.05,0],[.15,.5]].map(([time,alpha])=>({
    property:'Color',start:time,end:time,fade:false,value:[1,1,1,alpha],
  })),repeated:{},textures:{},unsupported:[]};
  const view=await createEffectsView({scene,engine,index:{templates:{[name]:template}},profile,
    effectPoses:{pose:{schemaVersion:1,frames:[],clips:[]}},samplers:{},loadContainer:async()=>container});
  const state={actors:[{id:1,hp:1,facing:1,awakening:{remaining:0}}],effects:[]};
  const start=()=>view.event({type:'effectStarted',actorId:1,effectId:1,name,definition:{NAME:name,EFFECT_TYPE:8},
    birthAnchor:{position:[x,0,0],facing:1}},state);
  const tick=frames=>{for(let i=0;i<frames;i++){view.step(1/60,state);view.render();}};
  const visible=()=>scene.meshes.filter(m=>m.name.startsWith('fx-test-spark-')&&m.isEnabled());
  return {engine,scene,view,start,tick,visible};
}

for(const particleType of ['PT_MESH','PT_SKINMESH'])test(particleType+' repeats all three passes and reappears after zero alpha',async t=>{
  const {engine,view,start,tick,visible}=await burst(t,{particleType});
  assert.equal(view.proof().meshInstances,1);
  await view.prewarmActors([{id:1,loadout:[]},{id:2,loadout:[]}]);
  assert.equal(view.proof().meshInstances,2);
  assert.equal(view.proof().meshPoolBudgets['test-spark'].drawCount,3);
  start();tick(2);
  assert.equal(visible().length,1);
  const [mesh]=visible(),sub=mesh.subMeshes[0],calls=[];
  assert.equal(mesh.hasThinInstances,false);
  engine.drawElementsType=(_mode,_start,_length,count)=>calls.push(count);
  mesh._processRendering(mesh,sub,null,0,{renderSelf:[true],visibleInstances:[]},false);
  assert.deepEqual(calls,[3]);
  assert.equal(view.proof({includeDraws:true}).nativeParticleDraws.samples[0].drawCount,3);
  tick(4);
  assert.equal(visible().length,0,'zero-alpha sample has no output');
  assert.equal(view.count,1,'emitter and particle are still alive');
  tick(6);
  assert.deepEqual(visible(),[mesh],'same view returns when alpha becomes positive again');
  tick(30);view.clear();
  assert.equal(view.releaseBurstPools(),1);
  assert.equal(view.performance().fxPoolResident,1);
  await view.prewarmActors([{id:1,loadout:[]},{id:2,loadout:[]}]);
  assert.equal(view.performance().fxPoolResident,2);
});

test('fallback retains private passes and zero alpha never suppresses depth or a destination-changing blend',async t=>{
  for(const [options,count] of [[{instanced:false,depth:true},3],[{blend:'D3DBLEND_ZERO'},1],[{blend:'D3DBLEND_DESTALPHA'},1]]){
    const {view,start,tick,visible}=await burst(t,options);
    start();tick(6);
    assert.equal(view.proof().meshInstances,count);
    assert.equal(visible().length,count);
    view.clear();
  }
});

test('two independent particle clocks only split their passes when their layer, distance and IDs tie',async t=>{
  for(const x of [0,1000]){
    const shared=fixture(t),a=await burst(t,{shared}),b=await burst(t,{shared,x});
    a.start();b.start();a.tick(2);b.tick(2);
    const [first,second]=a.visible(),plans=[];
    for(const fx of [a,b])fx.view.render({},plans);
    for(const plan of plans)plan.flush(plans);
    const queue=[...first.subMeshes,...second.subMeshes].sort(compareNativeTransparentSubMeshes);
    if(x===0){
      assert.equal(queue.length,6);
      assert.deepEqual(queue.map(pass=>pass.getMesh()===first?'a':'b'),['a','b','a','b','a','b']);
      for(const mesh of [first,second])assert.equal(mesh._instanceDataStorage.overridenInstanceCount,0);
    }else assert.equal(queue.length,2);
    a.view.clear();b.view.clear();
    for(const mesh of [first,second])assert.equal(mesh.subMeshes.length,1);
    a.start();a.tick(2);
    assert.equal(first._instanceDataStorage.overridenInstanceCount,3,'reused view restores the packed draw');
    a.view.clear();
  }
});
