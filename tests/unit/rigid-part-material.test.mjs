import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,MeshBuilder,NullEngine,PBRMaterial,RawTexture,Scene} from '@babylonjs/core';
import {createRigidNativeEffectMaterialPool} from '../../apps/web/rigid-native-effect-material-v78.mjs';

test('a shared part shader reads each owner on bind, including transparent depth writers',t=>{
 const engine=new NullEngine(),scene=new Scene(engine);
 t.after(()=>{scene.dispose();engine.dispose();});
 const source=new PBRMaterial('source',scene);
 source.albedoTexture=RawTexture.CreateRGBATexture(new Uint8Array([10,20,30,255]),1,1,scene);
 const pool=createRigidNativeEffectMaterialPool({scene,onMaterial:m=>{m.forceDepthWrite=true;}});
 const first=MeshBuilder.CreatePlane('first',{},scene),second=new Mesh('second',scene);
 first.geometry.applyToMesh(second);
 const original=pool.acquire(source,[new Mesh('fallback',scene)]);
 let tick=0;
 const add=(mesh,id)=>pool.acquire(source,[mesh],{mesh,sampleWorlds:()=>new Float32Array([id,tick])});
 const a=add(first,1),b=add(second,2);
 assert.equal(a.material,b.material);
 assert.notEqual(a.material,original.material);
 assert.equal(a.material.forceDepthWrite,true);
 assert.ok(a.material.options.attributes.includes('nativePart'));
 assert.ok(!original.material.options.attributes.includes('nativePart'));
 a.color.setColor([.5,.6,1,0]);b.color.setColor([1,.3,.2,1]);
 const calls=[];
 a.material.getEffect=()=>({setFloat(){},setFloat2(){},setMatrix(){},
  setFloat4:(key,...v)=>calls.push([key,...v]),setMatrices:(key,v)=>calls.push([key,...v])});
 for(const mesh of [first,second,first]){tick++;a.material.onBindObservable.notifyObservers(mesh);}
 assert.deepEqual(calls,[
  ['nativePartWorlds',1,1],['nativeEffectColor',.5,.6,1,0],
  ['nativePartWorlds',2,2],['nativeEffectColor',1,.3,.2,1],
  ['nativePartWorlds',1,3],['nativeEffectColor',.5,.6,1,0],
 ]);
 a.release();assert.equal(pool.proof().programs,2);
 b.release();assert.equal(pool.proof().programs,1);
 original.release();assert.equal(pool.proof().programs,0);
 assert.ok(source.albedoTexture.getInternalTexture());
});
