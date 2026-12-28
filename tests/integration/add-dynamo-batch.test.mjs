import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {NullEngine,Scene,FreeCamera,Vector3} from '@babylonjs/core';
import {RenderingGroup} from '@babylonjs/core/Rendering/renderingGroup.js';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {createActorView} from '../../apps/web/actor-presentation.mjs';
import {styleCharacter} from '../../apps/web/lighting.mjs';
import {updateWeaponPresentation} from '../../apps/web/weapon-presentation.mjs';
import {nativeCharacterEdge,updateNativeCharacterEdge as updateEdge} from '../../apps/web/native-character-edge.mjs';
import {characterToonMaterial} from '../../apps/web/character-toon-material.mjs';

const root=characterAssets;
for(const key of ['lp','mm','de']){
  const file=resolve(root,key,key+'-runtime.glb'),skip=skipModelTest(key);
  test(key+' Dynamo retains both painter orders, original world transforms and independent fallbacks',{skip},async t=>{
    const engine=new NullEngine();
    // Exercise Babylon's actual instance submission on CPU. No GPU pixel or
    // shader compilation claims are made by this test.
    engine._caps.instancedArrays=true;engine._caps.maxVertexUniformVectors=1024;engine._webGLVersion=2;
    const scene=new Scene(engine);
    scene.useRightHandedSystem=true;scene.skipFrustumClipping=true;
    scene.activeCamera=new FreeCamera('cam',new Vector3(0,0,20),scene);scene.activeCamera.setTarget(Vector3.Zero());
    let container;
    t.after(()=>{container?.dispose();scene.dispose();engine.dispose();});
    container=await loadPoseContainer(scene,file,{embeddedTextures:true});
    const view=createActorView(container,scene,'body-p0');styleCharacter(view);
    const update=(awake=true)=>updateWeaponPresentation(view,{sourceAdd:{formation:awake}},key.toUpperCase(),{cameraDistance:850});
    assert.equal(update().selected,6);
    const sources=[...view.weaponPresentation.weapons],edges=sources.map(m=>nativeCharacterEdge(m).edge);
    const proxies=scene.meshes.filter(m=>m.name.endsWith(':dynamo-batch'));
    assert.equal(proxies.length,2);
    const sorted=meshes=>meshes.slice().sort((a,b)=>a.material.uniqueId-b.material.uniqueId);
    const draws=[];
    for(const mesh of [...sources,...edges,...proxies]){
      const original=mesh._draw;
      mesh._draw=function(sub,mode,count){
        draws.push([this,count??1]);
        return original.call(this,sub,mode,count);
      };
    }
    function render(){
      draws.length=0;scene.render();
      return draws.map(([mesh,count])=>[mesh.name,count]);
    }
    const byCount=()=>draws.map(([,count])=>count);
    render();await scene.whenReadyAsync();
    render();
    assert.deepEqual(byCount(),[6,6]);
    function verify(run){
      const original=sorted(run),proxy=proxies.find(p=>p.material===original[0].material);
      assert.ok(proxy&&!proxy.isEnabled());
      const data=proxy._getInstanceDataStorage().instancesData;
      for(let i=0;i<6;i++)assert.deepEqual(data.slice(i*16,i*16+16),original[i].getWorldMatrix().m);
      assert.equal(proxy._getWorldMatrixDeterminant(),original[0]._getWorldMatrixDeterminant());
    }
    verify(sources);verify(edges);
    view.root.scaling.x*=-1;
    for(const [i,mesh]of sources.entries())mesh.position.x+=i*3;
    assert.equal(update(false).selected,0);
    render();assert.deepEqual(byCount(),[6,6]);verify(sources);verify(edges);
    // Moving one mount off-camera must not reintroduce it via a parent bound.
    sources[1].isVisible=false;update();render();assert.deepEqual(byCount(),Array(10).fill(1));
    sources[1].isVisible=true;update();render();assert.deepEqual(byCount(),[6,6]);
    sources[2].visibility=.5;update();render();assert.ok(!byCount().includes(6));
    sources[2].visibility=1;update();
    characterToonMaterial(sources[4].material).invincible=true;render();
    assert.deepEqual(byCount(),[1,1,1,1,1,1,6]);
    characterToonMaterial(sources[4].material).invincible=false;
    sources[1].outlineColor.r=.15;updateEdge(sources[1]);render();
    assert.deepEqual(byCount(),[6,1,1,1,1,1,1]);update();
    const outsider=view.meshes.find(m=>m.getTotalVertices()&&!sources.includes(m)),id=outsider.material.uniqueId;
    outsider.material.uniqueId=sorted(sources)[0].material.uniqueId+.5;
    try{render();assert.deepEqual(byCount(),[1,1,1,1,1,1,6]);}finally{outsider.material.uniqueId=id;}
    render();assert.deepEqual(byCount(),[6,6]);
    view.dispose();
    assert.ok(proxies.every(m=>m.isDisposed()));
    assert.equal(scene.renderingManager.getRenderingGroup(0)._renderOpaque,RenderingGroup.prototype._renderOpaqueSorted);
  });
}
