import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {characterAssets} from '../helpers/character-assets.mjs';
import {Engine,FreeCamera,NullEngine,Scene,Vector3} from '@babylonjs/core';
import {createEffectsView} from '../helpers/effects-view-ready.mjs';
import {createProfessionEffects} from '../../apps/web/profession-effects.mjs';
import {nativeSequenceRenderOrder} from '../../apps/web/native-sequence-render-order.mjs';
import {isAddProfile} from '../../packages/professions/identity.mjs';

const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url)));
const owners=[
  {id:'LP',name:'ADD_DamageImpact01',passes:2,x:-100},
  {id:'MM',name:'ADD_Effect_Explosion_29_1',passes:5,x:100},
];

function instanceRows(mesh,count){
  const matrices=mesh._thinInstanceDataStorage.matrixData,colors=mesh._userThinInstanceBuffersStorage.data.fxColor;
  return Array.from({length:count},(_,i)=>({
    matrix:Array.from(matrices.subarray(16*i,16*i+16)),color:Array.from(colors.subarray(4*i,4*i+4)),
  }));
}

// Keep both original plane declarations, including their different samplers,
// particle clocks and DrawCounts. The fixture completes texture I/O in memory.
test('ADD plane storage reuses each emitter across sorted split passes, packed uploads and clear',async t=>{
  const engine=new NullEngine();engine.getCaps().instancedArrays=true;engine.setAlphaMode=Engine.prototype.setAlphaMode;
  const scene=new Scene(engine),camera=new FreeCamera('pass-order',new Vector3(0,0,10),scene);
  camera.setTarget(Vector3.Zero());
  const views={},meshes={},buffers={},draws=[];
  let fx,active;
  t.after(()=>{fx?.clear();scene.dispose();engine.dispose();});
  for(const {id,name,passes} of owners){
    const dir=id.toLowerCase(),profile=read('packages/combat-core/'+dir+'-profile.json');
    const template=JSON.parse(readFileSync(resolve(characterAssets,dir,'fx/index.json'),'utf8')).templates[name];
    assert.ok(isAddProfile(profile));assert.equal(profile.professionId,dir);
    assert.equal(template.fields.DrawCount,passes);assert.equal(template.fields.Layer,14);
    assert.equal(Object.keys(template.textures).length,1);
    const view=views[id]=await createEffectsView({engine,scene,samplers:{},assetBase:'/assets/'+dir+'/',
      profile:{...profile,resourceOnlyTemplates:[name]},index:{templates:{[name]:template}},
      prepareResourcesOnly:true,effectQuality:{level:'high',particleDivisor:1}});
    const proof=view.proof();
    assert.equal(proof.quadDrawSlots,passes);assert.equal(proof.quadMeshes,1);
    const planes=scene.meshes.filter(m=>m.name.startsWith('native-particle:'+name+'|'));
    assert.equal(planes.length,1);
    const mesh=meshes[id]=planes[0],draw=mesh._draw;
    buffers[id]={matrices:mesh._thinInstanceDataStorage.matrixData,colors:mesh._userThinInstanceBuffersStorage.data.fxColor};
    // Record the actual submesh reaching the indexed draw. Leave Babylon's
    // transparent queue, comparator, submesh render and material bind intact.
    t.mock.method(mesh,'_draw',function(subMesh,...args){
      active={id,subMesh};
      try{return draw.call(this,subMesh,...args);}finally{active=null;}
    });
  }
  assert.notEqual(meshes.LP.material,meshes.MM.material);
  assert.notEqual(meshes.LP.geometry,meshes.MM.geometry);
  t.mock.method(engine,'drawElementsType',(_fill,start,length,count)=>{
    const {id,subMesh}=active,mesh=meshes[id];
    assert.equal(start,0);assert.equal(length,6);assert.equal(count,mesh.thinInstanceCount);
    assert.equal(subMesh.getMaterial(),mesh.material);assert.ok(subMesh.IsGlobal);
    draws.push({id,pass:mesh.subMeshes.indexOf(subMesh),rows:instanceRows(mesh,count)});
  });
  fx=createProfessionEffects(views,'LP');
  const state={actors:owners.map(({id})=>({id,professionId:id,facing:1,awakening:{remaining:0,orbs:0}})),effects:[]};
  const split={},source={};
  function checkDraws(order,packed){
    draws.length=0;scene.render();
    assert.deepEqual(draws.map(d=>d.id+d.pass),order);
    for(const {id,passes} of owners){
      const mesh=meshes[id],stats=views[id].performance();
      assert.equal(mesh._thinInstanceDataStorage.matrixData,buffers[id].matrices);
      assert.equal(mesh._userThinInstanceBuffersStorage.data.fxColor,buffers[id].colors);
      assert.equal(mesh.subMeshes.length,packed?1:passes);
      assert.equal(stats.fxQuadBatches,mesh.subMeshes.length);
      assert.equal(stats.fxQuadInstances,passes*source[id].length);
      for(const [i,part] of mesh.subMeshes.entries())assert.equal(part,split[id][i],'retain prebuilt submeshes');
      const expected=packed?Array(passes).fill(source[id]).flat():source[id];
      for(const d of draws)if(d.id===id)assert.deepEqual(d.rows,expected);
    }
  }
  const interleaved=['LP0','MM0','LP1','MM1','MM2','MM3','MM4'];
  for(let round=0;round<2;round++){
    camera.position.x=0;
    for(const {id,name,x} of owners)fx.event({type:'effectStarted',effectId:id,actorId:id,name,definition:{},
      birthAnchor:{position:[x,0,0],facing:1}},state);
    for(let i=0;i<11;i++)fx.step(1/60,state);
    for(const {id} of owners){
      const view=views[id],mesh=meshes[id];
      view.render();
      split[id]??=mesh.subMeshes.slice();
      const anchors=view.proof({includeDraws:true}).nativeParticleDraws.particleAnchors;
      assert.ok(anchors.length>=3);assert.equal(mesh.thinInstanceCount,anchors.length);
      const rows=source[id]=instanceRows(mesh,anchors.length);
      for(const [i,{position:[x,y,z]}] of anchors.entries()){
        assert.deepEqual(rows[i].matrix.slice(12),[x*.01,y*.01,-z*.01,1].map(Math.fround));
      }
      assert.deepEqual(rows.at(-1).color,[128/255,77/255,1,1].map(Math.fround));
      if(!round)await mesh.material.forceCompilationAsync(mesh,{useInstances:true});
    }
    assert.ok(new Set(source.MM.map(row=>row.color[3])).size>1,'fading rows distinguish ABCABC from AABBCC');
    assert.equal(nativeSequenceRenderOrder(meshes.LP).emitterId,nativeSequenceRenderOrder(meshes.MM).emitterId);
    checkDraws(interleaved,false);
    // Move only the camera. The particles, their colors and billboard rotation
    // stay fixed while distances tie, diverge in both directions and tie again.
    for(const x of [1,0,-1,0]){
      camera.position.x=x;fx.render();
      checkDraws(x===0?interleaved:x>0?['LP0','MM0']:['MM0','LP0'],x!==0);
    }
    for(const {id} of owners)assert.equal(views[id].performance().fxRuntimeQuadCreates,0);
    fx.clear();draws.length=0;scene.render();assert.deepEqual(draws,[]);
    for(const {id} of owners){
      assert.equal(meshes[id].isEnabled(),false);assert.equal(meshes[id].thinInstanceCount,0);
      assert.equal(views[id].proof().quadMeshes,1);
    }
  }
});
