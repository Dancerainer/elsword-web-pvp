import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import {resolve} from 'node:path';
import {NullEngine,Scene,FreeCamera,Vector3,Quaternion} from '@babylonjs/core';
import {loadPoseContainer} from '../helpers/babylon-assets.mjs';
import {createActorView,sampleAnimation} from '../../apps/web/actor-presentation.mjs';
import {canUseRigidNativeEffectMaterial} from '../../apps/web/rigid-native-effect-material-v78.mjs';
import {createRigidPartPalette} from '../../apps/web/rigid-part-palette.mjs';

const root=characterAssets;
for(const [id,name,count,triangles] of [
  ['de','ATT_Stardust_Shower_P05',22,2948],
  ['mm','ADD_Star_Fall_Attack_Mesh_Attack',10,456],
  ['mm','ADD_Star_Fall_Attack_Mesh_Start',10,456],
  ['mm','ADD_Star_Fall_FollowDrone_Mesh_Stat',11,456],
  ['mm','ADD_Shooting_Chaser_AttackM',4,296],
  ['mm','ADD_Star_Fall_Explode_002',3,144],
  ['lp','ADD_Effect_Line12_5',2,186],
]){
  const skip=skipModelTest(id);
  test(name+' preserves rigid part order, animated worlds and independent view lifetimes',{skip},async t=>{
    const read=file=>JSON.parse(readFileSync(resolve(root,id,file),'utf8'));
    const template=read('fx/index.json').templates[name],pose=read(template.poseData);
    const engine=new NullEngine(),scene=new Scene(engine);
    t.after(()=>{scene.dispose();engine.dispose();});
    scene.useRightHandedSystem=true;
    engine._webGLVersion=2;
    engine.getCaps().instancedArrays=true;
    engine.getCaps().maxVertexUniformVectors=256;
    new FreeCamera('camera',new Vector3(0,0,10),scene);
    const container=await loadPoseContainer(scene,resolve(root,id,template.glb),{embeddedTextures:true});
    assert.ok(canUseRigidNativeEffectMaterial(template,container));
    const create=key=>createActorView(container,scene,key,.01,pose,
      {cloneMaterials:false,reuseSample:true,omitRigidPickingCache:true});
    const view=create('packed'),reference=create('original'),other=create('other');
    const draws=view.meshes.filter(m=>m.getTotalVertices()>0);
    const originals=reference.meshes.filter(m=>m.getTotalVertices()>0);
    assert.equal(draws.length,count);
    assert.ok(draws.every(m=>m.isEnabled()&&m.isVisible&&m.visibility===1));
    const cache=new Map();
    const billboard=template.fields.BillBoardType==='BT_ALL';
    assert.equal(createRigidPartPalette(view,{...template,fields:{...template.fields,BillBoardType:billboard?'BT_NONE':'BT_ALL'}},cache),null);
    const batch=createRigidPartPalette(view,template,cache);
    const second=createRigidPartPalette(other,template,cache);
    assert.ok(batch&&second);
    const {mesh,meshes,source}=batch,geometry=mesh.geometry;
    assert.ok(mesh!==second.mesh&&geometry===second.mesh.geometry);
    assert.ok(source===draws[0].material);
    assert.equal(mesh.isEnabled(),false);
    assert.equal(mesh.isUnIndexed,true);
    assert.equal(mesh.getTotalIndices(),0);
    assert.equal(mesh.getTotalVertices(),triangles*3);
    assert.equal(mesh.subMeshes.length,1);
    assert.equal(meshes.length,count);
    const parts=mesh.getVerticesData('nativePart'),pos=mesh.getVerticesData('position'),uv=mesh.getVerticesData('uv');
    assert.equal(parts.length,triangles*3);
    let offset=0;
    for(const [i,m] of draws.entries()){
      assert.ok(meshes[i]===m);
      const end=offset+m.getTotalVertices();
      assert.ok(parts.slice(offset,end).every(value=>value===i));
      assert.deepEqual([...pos.slice(offset*3,end*3)],[...m.getVerticesData('position')]);
      assert.deepEqual([...uv.slice(offset*2,end*2)],[...m.getVerticesData('uv')]);
      offset=end;
    }
    assert.equal(offset,triangles*3);
    batch.setPacked(true);
    assert.ok(mesh.isEnabled()&&draws.every(m=>!m.isEnabled()));
    assert.ok(!second.mesh.isEnabled()&&second.meshes.every(m=>m.isEnabled()));
    for(const v of [view,reference]){
      v.root.position.set(1.2,2.3,-2);
      v.root.rotationQuaternion=Quaternion.RotationYawPitchRoll(.2,.1,.3);
    }
    let baseline,changed=false;
    for(const clip of pose.clips){
      for(const time of [0,.25*clip.durationSeconds,.8*clip.durationSeconds,clip.durationSeconds]){
        assert.ok(sampleAnimation(view,clip.name,time,false));
        assert.ok(sampleAnimation(reference,clip.name,time,false));
        // The material binds after Babylon has advanced the render ID.
        scene.incrementRenderId();
        const worlds=batch.sampleWorlds();
        assert.ok(worlds instanceof Float32Array);
        baseline??=worlds.slice();
        if(!worlds.every((v,i)=>v===baseline[i]))changed=true;
        for(const [i,m] of originals.entries()){
          assert.deepEqual(worlds.slice(i*16,i*16+16),m.computeWorldMatrix(true).m,
            clip.name+' at '+time+'s part '+i);
        }
      }
    }
    if(billboard){
      assert.equal(pose.clips.length,0);
      for(const angle of [0,.7,Math.PI,-.2]){
        for(const v of [view,reference]){
          v.root.rotationQuaternion=Quaternion.RotationYawPitchRoll(angle,.1,.3);
          v.root.scaling.set(.5,1.7,1);
        }
        scene.incrementRenderId();
        const worlds=batch.sampleWorlds();
        baseline??=worlds.slice();
        if(!worlds.every((v,i)=>v===baseline[i]))changed=true;
        assert.notDeepEqual(worlds.slice(0,16),worlds.slice(16,32));
        for(const [i,m] of originals.entries())assert.deepEqual(worlds.slice(i*16,i*16+16),m.computeWorldMatrix(true).m);
      }
    }
    assert.ok(changed);
    view.root.setEnabled(false);
    assert.ok(!mesh.isEnabled());
    batch.setPacked(false);
    view.root.setEnabled(true);
    assert.ok(!mesh.isEnabled()&&draws.every(m=>m.isEnabled()));
    view.dispose();
    assert.ok(mesh.isDisposed()&&!geometry.isDisposed());
    second.setPacked(true);
    assert.ok(second.mesh.isEnabled()&&second.mesh.geometry===geometry);
    // Geometry already exists in the cache. A new view still needs its
    // own uniform budget and identical sampling state on every part.
    const before=scene.meshes.length;
    engine.getCaps().maxVertexUniformVectors=32;
    assert.ok(createRigidPartPalette(reference,template,cache)===null);
    engine.getCaps().maxVertexUniformVectors=256;
    const texture=originals.at(-1).material.albedoTexture,originalOffset=texture.uOffset;
    if(!billboard||texture!==originals[0].material.albedoTexture){
      texture.uOffset+=.25;
      assert.ok(createRigidPartPalette(reference,template,cache)===null);
      texture.uOffset=originalOffset;
    }else{
      originals.at(-1).visibility=.5;
      assert.equal(createRigidPartPalette(reference,template,cache),null);
      originals.at(-1).visibility=1;
    }
    assert.equal(scene.meshes.length,before);
    assert.ok(originals.every(m=>m.isEnabled()));
    other.dispose();
    assert.ok(second.mesh.isDisposed()&&geometry.isDisposed());
    const replacement=createRigidPartPalette(reference,template,cache);
    assert.ok(replacement&&replacement.mesh.geometry!==geometry);
    reference.dispose();
    container.dispose();
  });
}
