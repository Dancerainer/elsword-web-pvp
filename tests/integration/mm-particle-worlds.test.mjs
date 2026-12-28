import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {NullEngine,Scene,FreeCamera,Vector3,RawTexture} from '@babylonjs/core';
import {loadPoseContainer,readGlb} from '../helpers/babylon-assets.mjs';
import {createEffectsView} from '../helpers/effects-view-ready.mjs';
import {supportsParticleWorlds} from '../../apps/web/formation-layer-draws.mjs';
import {nativeSequenceRenderOrder} from '../../apps/web/native-sequence-render-order.mjs';

const root=resolve(characterAssets,'mm');
const read=file=>JSON.parse(readFileSync(resolve(root,file),'utf8'));
const optional=skipModelTest('mm');

async function openBurst(t,name,textured=true){
  if(optional&&!existsSync(resolve(root,'fx/index.json')))return t.skip('MM assets unavailable');
  const template=read('fx/index.json').templates[name];
  if(optional&&(!template?.glb||!template.poseData||
      !existsSync(resolve(root,template.glb))||!existsSync(resolve(root,template.poseData))))
    return t.skip('MM particle assets unavailable');
  const engine=new NullEngine(),scene=new Scene(engine);
  t.after(()=>{scene.dispose();engine.dispose();});
  engine._webGLVersion=2;engine.getCaps().instancedArrays=true;
  const camera=new FreeCamera('camera',new Vector3(0,0,10),scene);
  const file=resolve(root,template.glb);
  const container=await loadPoseContainer(scene,file,{materials:true});
  assert.equal(container.skeletons.length,0);
  assert.equal(container.animationGroups.length,name==='ADD_Shooting_Chaser_03'?0:1);
  assert.ok(readGlb(file).json.materials[0].pbrMetallicRoughness.baseColorTexture);
  // The headless loader keeps the original GLB hierarchy and SRT keys.
  // Restore a texture handle solely to exercise the private material gate.
  if(textured)container.materials[0].albedoTexture=RawTexture.CreateRGBATexture(
    new Uint8Array([255,255,255,255]),1,1,scene);
  const profile={states:{base:{raw:name}},skillCatalog:[],effectSets:{},damageEffects:{},components:{}};
  const fx=await createEffectsView({scene,engine,index:{templates:{[name]:template}},profile,
    effectPoses:{[template.poseData]:read(template.poseData)},samplers:{},loadContainer:async()=>container});
  const state={actors:[{id:'a',hp:1,facing:-1,awakening:{remaining:0}}],effects:[]};
  fx.event({type:'effectStarted',actorId:'a',effectId:1,name,definition:{NAME:name,EFFECT_TYPE:8},
    birthAnchor:{position:[15,100,22],rotation:[13,-37,28],facing:-1}},state);
  function stage(){
    scene.incrementRenderId();
    const plans=[];
    fx.render({},plans);
    return plans[0];
  }
  return {template,container,camera,fx,stage,step:()=>fx.step(1/60,state)};
}

for(const name of ['ADD_Shooting_Chaser_03','ADD_MM_Drone_Activator_04','ADD_MM_Drone_Activator_02']){
  test(name+' keeps BT_NONE worlds, colour and two ordered passes across an emitter split',async t=>{
    const burst=await openBurst(t,name);
    if(!burst)return;
    const {template,container,camera,fx,stage,step}=burst;
    assert.equal(supportsParticleWorlds(template,container),true);
    for(const fields of [{BillBoardType:'BT_ALL'},{Mesh:'other.X'},{DrawCount:3},{ZWriteEnable:true}])
      assert.equal(supportsParticleWorlds({...template,fields:{...template.fields,...fields}},container),false);
    for(const property of ['Tex0UV','Crash','ResetCrash','EventTimer'])
      assert.equal(supportsParticleWorlds({...template,events:[...template.events,{property}]},container),false);

    let packedFrames=0,splitChecked=false;
    for(let tick=0;tick<24;tick++){
      step();
      const own=stage(),views=[...own.rings.values()].flat();
      own.flush([own]);
      if(views.length<2)continue;
      packedFrames++;
      const worlds=[];
      for(const [i,view] of views.entries()){
        const slot=i%8,lead=views[i-slot],count=Math.min(8,views.length-i+slot);
        const order=nativeSequenceRenderOrder(view.repeatMesh);
        if(i)assert.ok(order.particleOrder>nativeSequenceRenderOrder(views[i-1].repeatMesh).particleOrder);
        assert.equal(view.root.isEnabled(),slot===0);
        // A lead's box cannot cull another particle. A lone draw returns to normal culling.
        assert.equal(lead.repeatMesh.alwaysSelectAsActiveMesh,count>1);
        assert.equal(lead.repeatMesh._instanceDataStorage.overridenInstanceCount,2*count);
        assert.equal(lead.layers.passes,2);
        // Force the original hierarchy only AFTER packing, including disabled followers.
        const world=view.repeatMesh.computeWorldMatrix(true).m.slice();
        worlds.push(world);
        assert.deepEqual(lead.layers.worlds.slice(slot*16,slot*16+16),world);
        assert.deepEqual(lead.layers.colors.slice(slot*4,slot*4+4),view.layers.color);
      }
      if(!splitChecked){
        // A different renderer sharing emitter ID and distance can interleave.
        // Reuse the same keys as a collision fixture, without advancing particle time.
        camera.rotation.set(.38,-.7,.15);
        const plan=stage(),peer={emitters:plan.emitters,liveMeshes:plan.liveMeshes};
        plan.flush([plan,peer]);
        for(const [i,view] of views.entries()){
          assert.ok(view.root.isEnabled());
          assert.equal(view.repeatMesh.alwaysSelectAsActiveMesh,false);
          assert.equal(view.repeatMesh._instanceDataStorage.overridenInstanceCount,2);
          assert.deepEqual(view.layers.worlds.slice(0,16),worlds[i]);
        }
        splitChecked=true;
      }
    }
    assert.ok(packedFrames>1&&splitChecked);
    const pending=[...stage().rings.values()].flat();
    assert.ok(pending.length>0&&pending.every(v=>v.pendingRing));
    fx.clear();
    assert.ok(pending.every(v=>!v.pendingRing&&!v.root.isEnabled()));
  });
}

test('MM Chaser without a mesh texture keeps ordinary rigid draws',async t=>{
  const burst=await openBurst(t,'ADD_Shooting_Chaser_03',false);
  if(!burst)return;
  const {fx,stage,step}=burst;
  let peak=0;
  for(let tick=0;tick<16;tick++){
    step();
    const plan=stage();
    assert.equal(plan.rings.size,0);
    plan.flush([plan]);
    const views=[...plan.liveMeshes.values()].flat();
    peak=Math.max(peak,views.length);
    for(const view of views)assert.ok(!view.layers);
  }
  assert.ok(peak>1);
  fx.clear();
});
