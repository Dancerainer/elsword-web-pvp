import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import {resolve} from 'node:path';
import {NullEngine,Scene,FreeCamera,Vector3,RawTexture} from '@babylonjs/core';
import {loadPoseContainer,readGlb} from '../helpers/babylon-assets.mjs';
import {createEffectsView} from '../helpers/effects-view-ready.mjs';
import {nativeSequenceRenderOrder} from '../../apps/web/native-sequence-render-order.mjs';

const root=characterAssets;
async function sample(id,name,instanced){
  const read=file=>JSON.parse(readFileSync(resolve(root,id,file),'utf8'));
  const template=read('fx/index.json').templates[name];
  assert.equal(template.fields.particleType,'PT_SKINMESH');
  assert.equal(template.fields.DrawCount,3);
  const engine=new NullEngine(),scene=new Scene(engine);
  try{
    new FreeCamera('camera',new Vector3(0,0,10),scene);
    engine._webGLVersion=2;engine.getCaps().instancedArrays=instanced;
    const container=await loadPoseContainer(scene,resolve(root,id,template.glb),{materials:true});
    assert.equal(container.skeletons.length,0);
    assert.ok(container.animationGroups.length>0);
    const profile={states:{base:{raw:name}},skillCatalog:[],effectSets:{},damageEffects:{},components:{}};
    const fx=await createEffectsView({scene,engine,index:{templates:{[name]:template}},profile,
      effectPoses:{[template.poseData]:read(template.poseData)},samplers:{},loadContainer:async()=>container});
    const state={actors:[{id:'a',hp:1,facing:1,awakening:{remaining:0}}],effects:[]};
    fx.event({type:'effectStarted',actorId:'a',effectId:1,name,definition:{NAME:name,EFFECT_TYPE:8},
      birthAnchor:{position:[15,100,22],facing:1}},state);
    const frames=[];
    // The public Babylon instance count is setter-only. Record the actual
    // draw request, including the old one-draw-per-view fallback.
    let count=0;
    engine.drawElementsType=engine.drawArraysType=(_mode,_start,_length,n)=>{count+=n||1;};
    let peak=0;
    for(let tick=0;tick<38;tick++){
      fx.step(1/60,state);fx.render();
      const live=scene.meshes.filter(m=>m.getTotalVertices()>0&&m.isEnabled()&&nativeSequenceRenderOrder(m));
      peak=Math.max(peak,live.length);
      live.sort((a,b)=>{
        const x=nativeSequenceRenderOrder(a),y=nativeSequenceRenderOrder(b);
        return x.particleOrder-y.particleOrder||x.drawOrder-y.drawOrder;
      });
      const draws=[];
      for(const mesh of live){
        const pose=[...mesh.computeWorldMatrix(true).m];
        count=0;
        mesh._processRendering(mesh,mesh.subMeshes[0],null,0,{renderSelf:[true],visibleInstances:[]},false);
        assert.equal(count,instanced?3:1);
        for(let i=0;i<count;i++)draws.push([nativeSequenceRenderOrder(mesh).particleOrder,...pose]);
      }
      frames.push(draws);
    }
    fx.clear();
    return {frames,peak};
  }finally{scene.dispose();engine.dispose();}
}

for(const [id,name] of [['mm','ADD_Star_Fall_Attack_01'],['de','ATT_Stardust_Shower_Ball_P07'],['lp','ADD_PSYCHIC_STORM_06']]){
  test(name+' keeps the animated source world for all three passes',{
    skip:skipModelTest(id),
  },async()=>{
    const a=await sample(id,name,false),b=await sample(id,name,true);
    assert.ok(a.peak>0);
    assert.equal(b.peak*3,a.peak);
    for(let tick=0;tick<a.frames.length;tick++){
      const before=a.frames[tick],after=b.frames[tick];
      assert.equal(after.length,before.length,'draws at tick '+tick);
      for(let i=0;i<before.length;i++)assert.deepEqual(after[i],before[i],'draw '+i+' at tick '+tick);
    }
  });
}

for(const [id,name,passes] of [
  ['de','ATT_Stardust_Shower_Ball_P04',1],['de','ATT_Stardust_Shower_Ball_P05',1],
  ['de','ATT_Stardust_Shower_Ball_P06',3],['de','ATT_Stardust_Shower_Ball_P07',3],
  ['mm','ADD_Star_Fall_Attack_01',3],['lp','ADD_PSYCHIC_STORM_06',3],
]){
  test(name+' batches visible worlds and clears a pending draw on retirement',{
    skip:skipModelTest(id),
  },async t=>{
    const read=file=>JSON.parse(readFileSync(resolve(root,id,file),'utf8'));
    const template=read('fx/index.json').templates[name];
    const engine=new NullEngine(),scene=new Scene(engine);
    t.after(()=>{scene.dispose();engine.dispose();});
    new FreeCamera('camera',new Vector3(0,0,10),scene);
    engine._webGLVersion=2;engine.getCaps().instancedArrays=true;
    const file=resolve(root,id,template.glb);
    const container=await loadPoseContainer(scene,file,{materials:true});
    // The headless loader strips all image references. Only restore a stub
    // for a verified texture slot. V95 covers the real texture and shader.
    assert.ok(readGlb(file).json.materials[0].pbrMetallicRoughness.baseColorTexture);
    container.materials[0].albedoTexture=RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene);
    const profile={states:{base:{raw:name}},skillCatalog:[],effectSets:{},damageEffects:{},components:{}};
    const fx=await createEffectsView({scene,engine,index:{templates:{[name]:template}},profile,
      effectPoses:{[template.poseData]:read(template.poseData)},samplers:{},loadContainer:async()=>container});
    const state={actors:[{id:'a',hp:1,facing:1,awakening:{remaining:0}}],effects:[]};
    fx.event({type:'effectStarted',actorId:'a',effectId:1,name,definition:{NAME:name,EFFECT_TYPE:8},
      birthAnchor:{position:[15,100,22],facing:1}},state);
    let views=[];
    for(let tick=0;tick<60;tick++){
      fx.step(1/60,state);
      const plans=[];fx.render({},plans);
      views=[...plans[0].rings.values()].flat();
      const poses=views.map(v=>[...v.repeatMesh.computeWorldMatrix(true).m]);
      plans[0].flush(plans);
      if(views.length<2)continue;
      assert.equal(views.filter(v=>v.root.isEnabled()).length,Math.ceil(views.length/8));
      for(const [i,v] of views.entries()){
        const batch=views[i-i%8].layers,offset=16*(i%8);
        assert.equal(batch.passes,passes);
        assert.deepEqual([...batch.worlds.slice(offset,offset+16)],poses[i]);
        assert.deepEqual([...batch.colors.slice(offset/4,offset/4+4)],[...v.layers.color]);
      }
      break;
    }
    assert.ok(views.length>=2);
    const next=[];fx.render({},next);
    assert.ok(views.every(v=>v.pendingRing));
    fx.clear();
    assert.ok(views.every(v=>!v.pendingRing&&!v.root.isEnabled()));
  });
}
