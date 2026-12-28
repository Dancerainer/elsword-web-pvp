import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Effect,Engine,FreeCamera,NullEngine,Scene,Vector3} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {createEffectsView} from '../helpers/effects-view-ready.mjs';
import {nativeSequenceRenderOrder} from '../../apps/web/native-sequence-render-order.mjs';

const root=characterAssets;
const json=path=>JSON.parse(readFileSync(path,'utf8'));

async function sample(ownersOfFx,shared){
  const passes=ownersOfFx[0].template.fields.DrawCount;
  const engine=new NullEngine(),scene=new Scene(engine);
  engine._webGLVersion=2;engine.getCaps().instancedArrays=true;engine.setAlphaMode=Engine.prototype.setAlphaMode;
  scene.useRightHandedSystem=true;
  const camera=new FreeCamera('test',new Vector3(0,0,10),scene);
  camera.setTarget(Vector3.Zero());
  const frames=[],calls=[],originalSet=Effect.prototype.setFloat4;
  let color;
  try{
    const effects=[],owners=new Map(),meshes=[],sources=[];
    for(const [i,{id,template}]of ownersOfFx.entries()){
      const {name,fields,glb,poseData}=template;
      const container=await loadPoseContainer(scene,resolve(root,id,glb),{materials:true});
      const source=container.meshes.filter(m=>m.getTotalVertices());
      sources.push(source);
      assert.ok(source.length>1);assert.ok(source.every(m=>m.subMeshes.length===1));
      // A source with clone observers keeps the independent full-view path.
      if(!shared)container.meshes[0].onClonedObservable.add(()=>{});
      const profile=json(new URL('../../packages/combat-core/'+id+'-profile.json',import.meta.url));
      profile.resourceOnlyTemplates=[name];
      const fx=await createEffectsView({scene,engine,profile,index:{templates:{[name]:template}},
        prepareResourcesOnly:true,effectPoses:{[poseData]:json(resolve(root,id,poseData))},
        samplers:{},loadContainer:async()=>container});
      const budget=fx.proof().meshPoolBudgets[name];
      assert.equal(budget.drawCount,fields.DrawCount);
      assert.equal(budget.views,shared?1:fields.DrawCount);
      const batch=scene.meshes.filter(m=>!owners.has(m)&&m.name.startsWith('fx-'+name+'-')&&m.getTotalVertices());
      assert.equal(batch.length,budget.views*source.length);
      for(const mesh of batch)owners.set(mesh,i);
      meshes.push(...batch);
      effects.push(fx);
    }
    const source=sources[0],subMeshes=new Set(meshes.flatMap(m=>m.subMeshes));
    assert.equal(subMeshes.size,effects.length*passes*source.length);
    for(const m of meshes)assert.deepEqual(m.subMeshes.map(p=>p._id),shared?Array.from({length:passes},(_,i)=>i):[0]);
    Effect.prototype.setFloat4=function(key,...data){
      if(key==='nativeEffectColor')color=data;
      return originalSet.call(this,key,...data);
    };
    for(const m of meshes){
      const draw=m._draw;
      m._draw=function(pass,...args){
        assert.ok(subMeshes.has(pass));assert.equal(pass.getMaterial(),m.material);
        const order=nativeSequenceRenderOrder(m);
        calls.push({owner:owners.get(m),layer:m.alphaIndex,emitter:order.emitterId,particle:order.particleOrder,
          distance:order.distance,child:order.childOrder,pass:shared?pass._id:order.drawOrder,
          vertices:pass.verticesCount,world:Array.from(m.getWorldMatrix().m),color});
        color=null;
        return draw.call(this,pass,...args);
      };
    }
    for(const mesh of meshes)if(!mesh.material.isReady(mesh,false,mesh.subMeshes[0]))await mesh.material.forceCompilationAsync(mesh);
    const state={actors:[{id:1,facing:1,hp:1,awakening:{remaining:0}}],effects:[]};
    for(let j=0;j<2;j++){
      for(const [owner,fx]of effects.entries()){
        const name=ownersOfFx[owner].template.name;
        fx.event({type:'effectStarted',effectId:j+1,actorId:1,name,
          definition:{NAME:name,EFFECT_TYPE:8},birthAnchor:{position:[owner*j*100,0,0],facing:1}},state);
      }
      for(const x of [0,4,1000,0]){
        camera.position.x=x;
        const plans=[];
        for(const fx of effects){
          for(let i=0;i<2;i++)fx.step(1/60,state);
          fx.render({},plans);
          assert.equal(fx.performance().fxRuntimeMeshCreates,0);
          assert.equal(fx.proof({includeDraws:true}).nativeParticleDraws.samples[0].drawCount,passes);
        }
        for(const plan of plans)plan.flush(plans);
        calls.length=0;scene.render();
        frames.push(calls.slice());
        assert.ok(calls.every(r=>r.color?.length===4));
      }
      for(const fx of effects){fx.clear();assert.equal(fx.releaseBurstPools(),0);}
      assert.ok(meshes.every(m=>!m.isEnabled()));
    }
    assert.ok(frames.some(frame=>frame.length>0));
    assert.equal(frames[0].length,source.length*passes*effects.length);
    for(const key of ['layer','emitter','particle','distance'])assert.equal(new Set(frames[0].map(r=>r[key])).size,1);
    assert.equal(new Set(frames[4].map(r=>r.distance)).size,2);
    for(let i=0;i<frames[0].length;i++){
      const draw=frames[0][i];
      assert.equal(draw.pass,Math.floor(i/(source.length*effects.length)));
      assert.equal(draw.owner,i%2);
    }
    assert.equal(frames[2].length,0,'parent mesh still culled off camera');
    assert.ok(sources.flat().every(m=>m.subMeshes.length===1));
    scene.dispose();
    assert.ok(meshes.every(m=>m.isDisposed()&&!m.subMeshes?.length));
    return frames;
  }finally{
    Effect.prototype.setFloat4=originalSet;
    if(!scene.isDisposed)scene.dispose();
    engine.dispose();
  }
}

for(const pair of [[['de','ADE_RE_ST_PA01'],['lp','ADE_RE_ST_PA01_S']],[['mm','ATT_Cpace_Crack_P01A'],['lp','ATT_Cpace_Crack_P01A']]]){
  const paths=pair.map(([id])=>resolve(root,id,'fx/index.json'));
  test(pair[0][1]+' keeps compound draw order across profession ties and reuse',{skip:pair.some(([id])=>skipModelTest(id))},async()=>{
    const owners=pair.map(([id,name],i)=>({id,template:json(paths[i]).templates[name]}));
    const separate=await sample(owners,false),shared=await sample(owners,true);
    assert.deepEqual(shared,separate);
  });
}

// With different counts and concurrent reservations, the original pool's
// final draw slots are interleaved. The first owner on a tie changes upon
// reuse, even though the authored render orders and distances do not.
test('concurrent MM three-pass and DE two-pass reservations keep logical LIFO order on exact ties',
  {skip:['mm','de'].some(skipModelTest)},async()=>{
    const owners=[['mm','ADD_LINE_Skill_Effect_03_3_1'],['de','ADE_RE_ST_PA01']].map(([id,name])=>({
      id,name,profile:json(new URL('../../packages/combat-core/'+id+'-profile.json',import.meta.url)),
      template:json(resolve(root,id,'fx/index.json')).templates[name],
    }));
    async function run(shared){
      const engine=new NullEngine(),scene=new Scene(engine);
      engine._webGLVersion=2;scene.useRightHandedSystem=true;
      new FreeCamera('test',new Vector3(0,0,10),scene).setTarget(Vector3.Zero());
      try{
        for(const owner of owners){
          const {id,template,name,profile}=owner;
          owner.container=await loadPoseContainer(scene,resolve(root,id,template.glb),{materials:true});
          if(!shared)owner.container.meshes[0].onClonedObservable.add(()=>{});
          profile.resourceOnlyTemplates=[name];
        }
        const effects=await Promise.all(owners.map(({id,name,template,profile,container})=>createEffectsView({
          scene,engine,profile,index:{templates:{[name]:template}},prepareResourcesOnly:true,
          effectPoses:{[template.poseData]:json(resolve(root,id,template.poseData))},samplers:{},loadContainer:async()=>container,
        })));
        const state={actors:[{id:1,facing:1,hp:1,awakening:{remaining:0}}],effects:[]};
        const calls=[],frames=[];
        for(const m of scene.meshes){
          const owner=owners.find(o=>m.name.startsWith('fx-'+o.name+'-'));
          if(!owner||!m.getTotalVertices())continue;
          const draw=m._draw;
          m._draw=function(sub,...args){
            const order=nativeSequenceRenderOrder(this);
            calls.push([owner.id,shared?sub._id:order.drawOrder,order.childOrder,order.emitterId,order.particleOrder,order.distance,this.alphaIndex]);
            return draw.call(this,sub,...args);
          };
        }
        for(let j=0;j<2;j++){
          const plans=[];
          for(const [i,fx]of effects.entries()){
            const {name}=owners[i];
            fx.event({type:'effectStarted',effectId:j+1,actorId:1,name,definition:{NAME:name,EFFECT_TYPE:8},birthAnchor:{position:[0,0,0],facing:1}},state);
            for(let k=0;k<2;k++)fx.step(1/60,state);
            fx.render({},plans);assert.equal(fx.performance().fxRuntimeMeshCreates,0);
          }
          for(const plan of plans)plan.flush(plans);
          calls.length=0;scene.render();frames.push(calls.slice());
          for(const fx of effects)fx.clear();
        }
        return frames;
      }finally{scene.dispose();engine.dispose();}
    }
    const ordinary=await run(false);
    assert.deepEqual(ordinary.map(frame=>frame.filter(row=>row[2]===1).map(([id,p])=>id+p)),[
      ['de0','mm0','de1','mm1','mm2'],['mm0','de0','mm1','de1','mm2'],
    ]);
    assert.deepEqual(await run(true),ordinary);
  });

// Synthetic one-particle trigger fixture. Use the MM model, animation,
// events and original random DrawCount. The reflection trigger name lets
// the public event path supply its explicit one-pass override.
const path=resolve(root,'mm/fx/index.json');
for(const resolved of [2,3])test('compound random DrawCount '+resolved+' retains the prepared upper bound across one-pass overrides',
  {skip:skipModelTest('mm')},async()=>{
    const engine=new NullEngine(),scene=new Scene(engine);
    engine._webGLVersion=2;scene.useRightHandedSystem=true;
    const camera=new FreeCamera('test',new Vector3(0,0,10),scene);camera.setTarget(Vector3.Zero());
    try{
      const name='RevengeImpact',t=json(path).templates.ADD_Cycle_SPARK_Explode01;
      assert.deepEqual(t.fields.DrawCount,{random:[2,3]});
      t.name=name;t.fields.NumParticles=1;t.fields.TriggerCount=1;
      const profile=json(new URL('../../packages/combat-core/mm-profile.json',import.meta.url));
      profile.resourceOnlyTemplates=[name];
      const container=await loadPoseContainer(scene,resolve(root,'mm',t.glb),{materials:true});
      let rolls=0;
      const fx=await createEffectsView({scene,engine,profile,index:{templates:{[name]:t}},prepareResourcesOnly:true,
        effectPoses:{[t.poseData]:json(resolve(root,'mm',t.poseData))},samplers:{},loadContainer:async()=>container,
        nativeRandom:{randomFloat(min,max){if(min===2&&max===3){rolls++;return resolved;}return min;}}});
      const b=fx.proof().meshPoolBudgets[name];
      assert.equal(b.views,1);assert.equal(b.drawCount,3);assert.equal(b.sharedDraws,true);
      for(let i=0;i<2;i++){
        await fx.prewarmActors([{id:1,loadout:[]},{id:2,loadout:[]}]);
        assert.equal(fx.proof().meshPoolBudgets[name].views,Math.floor(6/resolved));
        assert.equal(fx.releaseBurstPools(),Math.floor(6/resolved)-1);
        assert.equal(fx.performance().fxPoolResident,1);
      }
      const meshes=scene.meshes.filter(m=>m.name.startsWith('fx-'+name+'-')&&m.getTotalVertices());
      assert.ok(meshes.length>1);
      const full=meshes.map(m=>m.subMeshes),calls=[];
      for(const m of meshes){
        const draw=m._draw;
        m._draw=function(pass,...args){
          calls.push([pass._id,meshes.indexOf(m)]);
          return draw.call(this,pass,...args);
        };
      }
      const state={actors:[{id:1,hp:1,facing:1,awakening:{remaining:0}}],effects:[]};
      for(const [i,count] of [resolved,1,resolved,1].entries()){
        fx.event(count===1?{type:'projectileReflectionFeedback',position:[0,0,0],landY:0}:
          {type:'effectStarted',effectId:i+1,actorId:1,name,definition:{NAME:name,EFFECT_TYPE:8},
            birthAnchor:{position:[0,0,0],facing:1}},state);
        for(let tick=0;tick<3;tick++)fx.step(1/60,state);
        fx.render();calls.length=0;scene.render();
        assert.equal(rolls,1);
        assert.equal(fx.performance().fxRuntimeMeshCreates,0);
        assert.equal(fx.proof({includeDraws:true}).nativeParticleDraws.samples[0].drawCount,count);
        for(const [j,m]of meshes.entries()){
          assert.equal(full[j].length,3);assert.equal(m.subMeshes.length,count);
          for(const pass of m.subMeshes)assert.equal(pass,full[j][pass._id]);
        }
        assert.deepEqual(calls,Array.from({length:count},(_,p)=>meshes.map((_,j)=>[p,j])).flat());
        if(i===3)break;
        fx.clear();
        for(const [j,m]of meshes.entries())assert.equal(m.subMeshes,full[j]);
      }
      scene.dispose();
      assert.ok(full.every(passes=>passes.length===0),'dispose with a live one-pass override releases all wrappers');
    }finally{
      if(!scene.isDisposed)scene.dispose();engine.dispose();
    }
  });
