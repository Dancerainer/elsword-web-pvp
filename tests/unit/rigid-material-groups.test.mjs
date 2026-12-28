import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine,Scene,Texture} from '@babylonjs/core';
import {groupRigidSources,sameTexture} from '../../apps/web/rigid-material-groups.mjs';

function fixture(t){
 const engine=new NullEngine(),scene=new Scene(engine);
 t.after(()=>{scene.dispose();engine.dispose();});
 return (name='image')=>new Texture('data:'+name,scene,{buffer:new Uint8Array([255,255,255,255])});
}
const mesh=material=>({material});

test('interleaved source groups retain original mesh order and independent fallback owners',t=>{
 const texture=fixture(t),a={albedoTexture:texture()},b={albedoTexture:texture('other')};
 const copy={albedoTexture:texture()},other={albedoTexture:texture('other')};
 const blank={},animated={...copy,animations:[{}]},shifted={albedoTexture:texture()};
 shifted.albedoTexture.uOffset=.25;
 assert.notEqual(a.albedoTexture,copy.albedoTexture);
 assert.equal(a.albedoTexture.getInternalTexture(),copy.albedoTexture.getInternalTexture());
 const materials=[a,b,blank,copy,animated,a,shifted,other,copy],draws=materials.map(mesh);
 const {sources,members}=groupRigidSources(draws);
 assert.deepEqual([...members.keys()],[a,b,blank,animated,shifted]);
 assert.deepEqual([...sources.keys()],draws);
 for(const [i,key] of [a,b,blank,a,animated,a,shifted,b,a].entries()){
  assert.equal(sources.get(draws[i]),key);
  assert.equal(draws[i].material,materials[i]);
 }
 assert.deepEqual(members.get(a),[draws[0],draws[3],draws[5],draws[8]]);
 assert.deepEqual(members.get(b),[draws[1],draws[7]]);
 for(const i of [2,4,6])assert.deepEqual(members.get(materials[i]),[draws[i]]);
 assert.equal(groupRigidSources([mesh(a),mesh(a),mesh(b),mesh(shifted)]),null);
 assert.equal(groupRigidSources([draws[0],draws[3],draws[0]]),null);
});

test('texture equality requires a static ready image with identical sampler and UV state',t=>{
 const texture=fixture(t),a=texture();
 assert.equal(sameTexture(a,texture()),true);
 assert.equal(sameTexture(a,texture('other')),false);
 assert.equal(sameTexture(null,null),false);
 for(const [key,value] of Object.entries({
  isRenderTarget:true,animations:[{}],loadingError:true,coordinatesIndex:1,coordinatesMode:Texture.CUBIC_MODE,
  wrapU:Texture.CLAMP_ADDRESSMODE,wrapV:Texture.CLAMP_ADDRESSMODE,wrapR:Texture.CLAMP_ADDRESSMODE,
  anisotropicFilteringLevel:a.anisotropicFilteringLevel+1,gammaSpace:!a.gammaSpace,invertY:!a.invertY,
  samplingMode:Texture.NEAREST_SAMPLINGMODE,uOffset:.125,vScale:.5,wAng:.2,
 })){
  const b=texture();
  // Override one wrapper only. Some Babylon setters otherwise mutate the shared image.
  Object.defineProperty(b,key,{value,configurable:true});
  assert.equal(sameTexture(a,b),false,key);
  assert.equal(sameTexture(b,a),false,key);
 }
 const image=a.getInternalTexture(),b=texture();
 image.isReady=false;
 try{assert.equal(sameTexture(a,b),false);}finally{image.isReady=true;}
});
