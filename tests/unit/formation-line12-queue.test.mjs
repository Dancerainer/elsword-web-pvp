import test from 'node:test';
import assert from 'node:assert/strict';
import {Engine,FreeCamera,Mesh,NullEngine,PBRMaterial,Scene,Texture,Vector3} from '@babylonjs/core';
import {createRigidNativeEffectMaterialPool} from '../../apps/web/rigid-native-effect-material-v78.mjs';
import {drawFormationLines} from '../../apps/web/formation-line-queue.mjs';

function fixture(t){
 const engine=new NullEngine(),scene=new Scene(engine);
 t.after(()=>{scene.dispose();engine.dispose();});
 engine._webGLVersion=2;
 engine.getCaps().instancedArrays=true;engine.getCaps().maxVertexUniformVectors=256;
 engine.setAlphaMode=Engine.prototype.setAlphaMode;
 const camera=new FreeCamera('camera',new Vector3(0,0,10),scene);
 camera.setTarget(Vector3.Zero());scene.updateTransformMatrix(true);
 const source=new PBRMaterial('original',scene);
 source.albedoTexture=new Texture('data:line',scene,{buffer:new Uint8Array([255,255,255,255])});
 const pools=[0,1].map(()=>createRigidNativeEffectMaterialPool({scene,pairedLines:true,onMaterial(m){
   m.backFaceCulling=false;m.disableDepthWrite=true;m.alphaMode=Engine.ALPHA_COMBINE;
 }}));
 const values={},draws=[],samples=[];
 let geometry,id=0,fail;
 engine.drawArraysType=(_mode,start,count,instances)=>{
  draws.push({...values,start,count,instances});
  if(fail)throw fail;
 };
 const effects=new Set();
 function line(pool=0,parts=true){
  const i=++id,mesh=new Mesh('fx-ADD_Effect_Line12_5-'+i+'-parts',scene);
  mesh.isUnIndexed=true;mesh.alphaIndex=15;
  if(geometry)geometry.applyToMesh(mesh);
  else{
   mesh.setVerticesData('position',new Float32Array(558*3));
   mesh.setVerticesData('uv',new Float32Array(558*2));
   const index=new Float32Array(558);index.fill(1,294);
   mesh.setVerticesData('nativePart',index,false,1);
   geometry=mesh.geometry;
  }
  mesh.computeWorldMatrix(true);
  const worlds=Float32Array.from({length:32},(_,k)=>i*100+k);
  const color=[i/16,.75,.5,1-i/16];
  const adapter=pools[pool].acquire(source,[mesh],parts?{mesh,sampleWorlds(){samples.push(i);return worlds;}}:null);
  mesh.material=adapter.material;adapter.color.setColor(color);
  const sub=mesh.subMeshes[0];sub._alphaIndex=15;
  assert.ok(mesh.material.isReady(mesh,false,sub));
  const effect=sub.effect;
  if(!effects.has(effect)){
   effects.add(effect);
   for(const method of ['setInt','setMatrices','setFloat4','setFloatArray4']){
    const old=effect[method];
    effect[method]=function(k,...args){
     values[k]=method==='setInt'?args[0]:method==='setFloat4'?args:[...args[0]];
     return old.call(this,k,...args);
    };
   }
  }
  return {i,mesh,sub,worlds,color,uv:adapter.uv,release:adapter.release};
 }
 return {line,samples,draws,fail(error){fail=error;}};
}
test('sorted paired billboards retain both independent worlds and owner colour, then return to a single ordinary draw',t=>{
 const f=fixture(t),a=f.line(),b=f.line(),c=f.line();
 const original=c.mesh._instanceDataStorage.overridenInstanceCount;
 assert.equal(drawFormationLines([c.sub,a.sub,b.sub],0),3);
 assert.deepEqual(f.samples,[3,1,2]);
 assert.equal(f.draws.length,1);
 const first=f.draws[0];
 assert.equal(first.instances,3);
 assert.equal(first.count,558);
 assert.equal(first.pairedBatch,1);
 assert.deepEqual(first.nativePartWorlds,[...c.worlds,...a.worlds,...b.worlds]);
 assert.deepEqual(first.pairedColors,[...c.color,...a.color,...b.color]);
 assert.equal(c.mesh._instanceDataStorage.overridenInstanceCount,original);
 c.worlds[22]=847;
 c.sub.render(true);
 const single=f.draws[1];
 assert.equal(single.pairedBatch,0);
 assert.deepEqual(single.nativePartWorlds,[...c.worlds]);
 assert.deepEqual(single.pairedColors,c.color);
 assert.deepEqual(f.samples,[3,1,2,3]);
});
test('unpacked children, disabled parts, split submeshes and different materials block the palette before sampling',t=>{
 const f=fixture(t),a=f.line(),b=f.line(),disabled=f.line(),different=f.line(1),child=f.line(0,false),split=f.line();
 disabled.mesh.setEnabled(false);split.sub.clone(split.mesh);
 for(const other of [disabled,different,child,split]){
  assert.equal(drawFormationLines([a.sub,other.sub,b.sub],0),0);
  assert.equal(drawFormationLines([other.sub,a.sub],0),0);
 }
 b.mesh.visibility=.5;
 assert.equal(drawFormationLines([a.sub,b.sub],0),0);
 b.mesh.visibility=1;b.uv.setUV([.5,0]);
 assert.equal(drawFormationLines([a.sub,b.sub],0),0);
 b.uv.setUV([0,0]);b.release();
 assert.equal(drawFormationLines([a.sub,b.sub],0),0);
 assert.equal(f.samples.length,0);assert.equal(f.draws.length,0);
});
test('a full run is bounded to eight and failed draws restore the original instance count and colour',t=>{
 const f=fixture(t),rows=Array.from({length:10},()=>f.line());
 const sorted=rows.map(r=>r.sub);
 assert.equal(drawFormationLines(sorted,0),8);
 assert.equal(f.draws[0].nativePartWorlds.length,256);
 assert.equal(f.draws[0].pairedColors.length,32);
 const error=Error('failed device draw');
 const lead=rows[8],prior=lead.mesh._instanceDataStorage.overridenInstanceCount;
 f.fail(error);assert.throws(()=>drawFormationLines(sorted,8),e=>e===error);
 assert.equal(lead.mesh._instanceDataStorage.overridenInstanceCount,prior);
 f.fail(null);lead.sub.render(true);
 assert.equal(f.draws[2].pairedBatch,0);
 assert.deepEqual(f.draws[2].pairedColors,lead.color);
});
