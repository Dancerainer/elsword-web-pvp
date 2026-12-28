import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import {resolve} from 'node:path';
import {NullEngine,Scene} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {createActorView} from '../../apps/web/actor-presentation.mjs';
import {groupRigidSources} from '../../apps/web/rigid-material-groups.mjs';
import {canUseRigidNativeEffectMaterial,createRigidNativeEffectMaterialPool} from '../../apps/web/rigid-native-effect-material-v78.mjs';

const root=characterAssets;
const file=path=>resolve(root,'lk',path);
const skip=skipModelTest('lk');
const read=path=>JSON.parse(readFileSync(file(path),'utf8'));

// Drive ShaderMaterial.bind, including its cache and onBind observers. Only
// the final effect upload is recorded. A cached sampler can persist between
// calls, whereas view and mesh uniforms must be supplied for every draw.
function bindingCheck(){
  let sampler;
  const writes=new Map();
  const effect={
    setTexture(key,value){if(key==='nativeTexture')sampler=value;},
    setFloat(key,value){writes.set(key,value);},
    setFloat2(key,...value){writes.set(key,value);},
    setFloat4(key,...value){writes.set(key,value);},
    setMatrix(key,value){writes.set(key,value);},
  };
  return (mesh,texture,color,uv)=>{
    writes.clear();
    mesh.material.bind(mesh.computeWorldMatrix(true),mesh,effect,mesh.subMeshes[0]);
    try{
      assert.ok(sampler===texture);
      assert.equal(writes.get('nativeVisibility'),mesh.visibility);
      assert.deepEqual(writes.get('nativeEffectColor'),color);
      assert.deepEqual(writes.get('nativeUVOffset'),uv);
      assert.ok(writes.get('nativeTextureMatrix').equals(texture.getTextureMatrix()));
      assert.equal(writes.get('nativeHardwareSRGB'),texture.getInternalTexture()._useSRGBBuffer===true?1:0);
    }finally{mesh.material.unbind();}
  };
}

test('LK UnlimitedBlade shares one static image while each view binds its colour and each child binds visibility',{skip},async t=>{
  const template=read('fx/index.json').templates.UnlimitedBlade_HyperP01,pose=read(template.poseData);
  const engine=new NullEngine(),scene=new Scene(engine);
  scene.useRightHandedSystem=true;
  let container;
  t.after(()=>{container?.dispose();scene.dispose();engine.dispose();});
  container=await loadPoseContainer(scene,file(template.glb),{embeddedTextures:true});
  assert.ok(canUseRigidNativeEffectMaterial(template,container));
  assert.ok(!template.events.some(e=>e.property.toUpperCase()==='TEX0UV'));
  const pool=createRigidNativeEffectMaterialPool({scene});
  const make=id=>{
    const view=createActorView(container,scene,id,.01,pose,
      {cloneMaterials:false,reuseSample:true,omitRigidPickingCache:true});
    const meshes=view.meshes.filter(m=>m.getTotalVertices()>0);
    assert.equal(meshes.length,6);
    return {view,meshes};
  };
  const a=make('first'),b=make('second');
  const originals=a.meshes.map(m=>m.material),textures=originals.map(m=>m.albedoTexture);
  assert.equal(new Set(originals).size,6);
  assert.equal(new Set(textures).size,6);
  const image=textures[0].getInternalTexture();
  assert.ok(image&&textures.every(texture=>texture.getInternalTexture()===image));
  const bind=bindingCheck();
  function acquire(row,color,uv,offset){
    const {sources,members}=groupRigidSources(row.meshes);
    assert.equal(members.size,1);
    const source=originals[0],group=members.get(source);
    assert.ok(group.length===6&&group.every((mesh,i)=>mesh===row.meshes[i]));
    const owner=pool.acquire(source,group);
    for(const [i,mesh] of row.meshes.entries()){
      assert.ok(mesh.material===originals[i]&&sources.get(mesh)===source);
      mesh.material=owner.material;
      mesh.visibility=(offset+i+1)/16;
    }
    owner.color.setColor(color);owner.uv.setUV(uv);
    return {owner,check:i=>bind(row.meshes[i],textures[0],color,uv)};
  }
  const first=acquire(a,[1,.25,.5,.75],[.125,0],0);
  const second=acquire(b,[.25,.5,1,.375],[0,-.25],6);
  assert.ok(first.owner.material===second.owner.material);
  assert.deepEqual(pool.proof(),{programs:1,owners:2,disposed:false});
  let disposals=0;
  first.owner.material.onDisposeObservable.add(()=>disposals++);
  for(let i=0;i<6;i++){first.check(i);second.check(i);}
  // An equal visibility and cached material must still switch the colour.
  a.meshes[0].visibility=b.meshes[5].visibility;
  first.check(0);second.check(5);
  a.view.dispose();first.owner.release();first.owner.release();
  assert.deepEqual(pool.proof(),{programs:1,owners:1,disposed:false});
  assert.equal(disposals,0);
  for(let i=0;i<6;i++)second.check(i);
  b.view.dispose();second.owner.release();
  assert.equal(disposals,1);
  assert.deepEqual(pool.proof(),{programs:0,owners:0,disposed:false});
  assert.ok(textures.every(texture=>texture.getInternalTexture()===image));

  // Reuse the same source after retirement. A changed UV wrapper needs its
  // own material even when its underlying image is still shared.
  const retry=make('shifted'),last=textures.at(-1),saved=last.uOffset;
  last.uOffset+=.25;
  try{
    const {members}=groupRigidSources(retry.meshes);
    assert.equal(members.size,2);
    assert.equal(members.get(originals[0]).length,5);
    assert.ok(members.get(originals.at(-1))[0]===retry.meshes.at(-1));
    const owners=[];
    for(const [source,group] of members){
      const owner=pool.acquire(source,group);owners.push(owner);
      for(const mesh of group){
        mesh.material=owner.material;
        bind(mesh,source.albedoTexture,[1,1,1,1],[0,0]);
      }
    }
    assert.deepEqual(pool.proof(),{programs:2,owners:2,disposed:false});
    retry.view.dispose();for(const owner of owners)owner.release();
    assert.deepEqual(pool.proof(),{programs:0,owners:0,disposed:false});
  }finally{last.uOffset=saved;}
});
