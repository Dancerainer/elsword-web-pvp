import test from 'node:test';
import assert from 'node:assert/strict';
import {Engine,FreeCamera,Mesh,NullEngine,PBRMaterial,Quaternion,Scene,Texture,Vector3} from '@babylonjs/core';
import {createRigidNativeEffectMaterialPool} from '../../apps/web/rigid-native-effect-material-v78.mjs';
import {drawFormationLines} from '../../apps/web/formation-line-queue.mjs';
import {setNativeSequenceMeshOrder} from '../../apps/web/native-sequence-render-order.mjs';

// The queue has already been sorted and clipped. Exercise real Babylon Mesh
// and SubMesh rendering, observing only the final unindexed engine draw.
function fixture(t){
 const engine=new NullEngine(),scene=new Scene(engine);
 t.after(()=>{scene.dispose();engine.dispose();});
 engine._webGLVersion=2;
 engine.getCaps().instancedArrays=true;engine.getCaps().maxVertexUniformVectors=256;
 engine.setAlphaMode=Engine.prototype.setAlphaMode;
 scene.useRightHandedSystem=true;
 const camera=new FreeCamera('camera',new Vector3(0,0,10),scene);
 camera.setTarget(Vector3.Zero());scene.updateTransformMatrix(true);
 const source=new PBRMaterial('original',scene);
 source.albedoTexture=new Texture('data:line',scene,{buffer:new Uint8Array([255,255,255,255])});
 const pools=['lp','mm','de'].map(name=>createRigidNativeEffectMaterialPool({
  scene,name,formationLayers:'lines',onMaterial(material){
   material.backFaceCulling=false;material.disableDepthWrite=true;
   material.forceDepthWrite=false;material.alphaMode=Engine.ALPHA_COMBINE;
  },
 }));
 const rows=[],draws=[];
 let failure;
 engine.drawArraysType=(_mode,start,count,instances)=>{
  const pending=rows.filter(row=>row.layers.lineBatch);
  assert.ok(pending.length<=1);
  const lead=pending[0],batch=lead?.layers.lineBatch;
  draws.push({start,count,instances,lead:lead?.id,passes:batch?.passes,
   worlds:batch?.worlds.slice(),colors:batch?.colors.slice()});
  if(failure)throw failure;
 };
 function line(passes=6,{original=source,compile=true,vertices=828,separate=false}={}){
  const id=rows.length,mesh=new Mesh('fx-ADD_Effect_Line05_2-'+id,scene);
  mesh.isUnIndexed=true;mesh.isPickable=false;mesh.alphaIndex=15;
  if(!separate&&rows.length)rows[0].mesh.geometry.applyToMesh(mesh);
  else{
   const positions=new Float32Array(vertices*3);
   for(let i=0;i<vertices;i++){positions[3*i]=i%3===1?1:0;positions[3*i+1]=i%3===2?1:0;}
   mesh.setVerticesData('position',positions);mesh.setVerticesData('uv',new Float32Array(vertices*2));
  }
  mesh.material=original;
  mesh.position.set(.3*id,.17*id,-.2*id);mesh.scaling.set(.04,.06,.08);
  mesh.rotationQuaternion=Quaternion.RotationYawPitchRoll(.1*id,-.17,.23);
  mesh.computeWorldMatrix(true);
  const {layers,material,release}=pools[id%pools.length].acquire(original,[mesh]);
  mesh.material=material;mesh.overridenInstanceCount=passes;
  // Every channel differs, including duplicates that happen to be identical
  // for ordinary weapon traces. No blend, clamp or pass coalescing is legal.
  for(let i=0;i<layers.colors.length;i++)layers.colors[i]=id+(i-3)/37;
  setNativeSequenceMeshOrder(mesh,id+1,[id,0,0],camera.position.asArray(),id,0);
  const sub=mesh.subMeshes[0];sub._alphaIndex=mesh.alphaIndex;
  if(compile)assert.ok(material.isReady(mesh,false,sub),'NullEngine shader readiness');
  const row={id,mesh,sub,material,layers,passes,colors:layers.colors.slice(),initial:layers.lineBatch,release};
  rows.push(row);return row;
 }
 function restored(){
  for(const r of rows){
   assert.equal(r.mesh._instanceDataStorage.overridenInstanceCount,r.passes);
   assert.equal(r.layers.lineBatch,r.initial);
   assert.deepEqual(r.layers.colors,r.colors);
  }
 }
 return {scene,source,line,draws,restored,fail(error){failure=error;}};
}

function checkDraw(draw,ordered){
 const passes=ordered[0].passes;
 assert.equal(draw.lead,ordered[0].id);
 assert.equal(draw.passes,passes);
 assert.equal(draw.start,0);assert.equal(draw.count,828);
 assert.equal(draw.instances,ordered.length*passes);
 assert.ok(draw.worlds instanceof Float32Array&&draw.worlds.length===128);
 assert.ok(draw.colors instanceof Float32Array&&draw.colors.length===192);
 for(const [i,r] of ordered.entries()){
  assert.deepEqual(draw.worlds.slice(i*16,i*16+16),r.mesh.getWorldMatrix().m);
  assert.deepEqual(draw.colors.slice(i*passes*4,(i+1)*passes*4),r.colors.slice(0,passes*4));
 }
}

for(const passes of [2,4,6]){
 test('weapon lines keep sorted emitter, matrix and colour order across private materials with '+passes+' passes',t=>{
  const f=fixture(t),a=f.line(passes),b=f.line(passes),c=f.line(passes);
  assert.ok(a.material!==b.material&&a.sub.effect===b.sub.effect&&a.sub.effect?.isReady());
  const order=[c,a,b],sorted=order.map(r=>r.sub);
  assert.equal(drawFormationLines(sorted,0),3);
  assert.equal(f.draws.length,1);checkDraw(f.draws[0],order);f.restored();
  assert.ok(sorted.every((s,i)=>s===order[i].sub));
  // A later ordinary draw uses the original instance count and no palette.
  c.sub.render(true);
  assert.equal(f.draws[1].instances,passes);assert.equal(f.draws[1].lead,undefined);
 });
}

test('a full eight-line palette leaves the next run intact and respects a transparent barrier',t=>{
 const f=fixture(t),rows=Array.from({length:10},()=>f.line());
 const barrier=new Mesh('ordinary',f.scene);
 barrier.isUnIndexed=true;rows[0].mesh.geometry.applyToMesh(barrier);
 barrier.material=rows[0].material;
 const sorted=[barrier.subMeshes[0],...rows.map(r=>r.sub)];
 assert.equal(drawFormationLines(sorted,0),0);
 assert.equal(drawFormationLines(sorted,1),8);
 assert.equal(drawFormationLines(sorted,9),2);
 assert.equal(drawFormationLines(sorted,10),0);
 checkDraw(f.draws[0],rows.slice(0,8));checkDraw(f.draws[1],rows.slice(8));
 const split=[rows[0].sub,rows[1].sub,sorted[0],rows[2].sub,rows[3].sub];
 assert.equal(drawFormationLines(split,0),2);assert.equal(drawFormationLines(split,3),2);
 assert.equal(f.draws.length,4);
 checkDraw(f.draws[2],rows.slice(0,2));checkDraw(f.draws[3],rows.slice(2,4));f.restored();
});

test('cold shaders, other source materials, geometry and mixed or unsupported pass counts stay independent',t=>{
 const f=fixture(t),a=f.line(),cold=f.line(6,{compile:false});
 const source=new PBRMaterial('different source',f.scene);source.albedoTexture=f.source.albedoTexture;
 for(const other of [cold,f.line(6,{original:source}),f.line(6,{separate:true}),f.line(4)]){
  assert.equal(drawFormationLines([a.sub,other.sub],0),0);
  assert.equal(drawFormationLines([other.sub,a.sub],0),0);
 }
 for(const n of [1,3,8])assert.equal(drawFormationLines([f.line(n).sub,f.line(n).sub],0),0);
 assert.equal(f.draws.length,0);f.restored();
});

test('a split pass or changed mesh and material state blocks the run before any draw',t=>{
 const f=fixture(t),a=f.line(),b=f.line();
 const sorted=[a.sub,b.sub];
 for(const [object,key,value] of [
  [b.mesh,'visibility',.25],[b.mesh,'isVisible',false],[b.material,'forceDepthWrite',true],
  [b.material,'disableDepthWrite',false],[b.material,'backFaceCulling',true],[b.material,'alphaMode',Engine.ALPHA_ADD],
 ]){
  const old=object[key];object[key]=value;
  assert.equal(drawFormationLines(sorted,0),0,key);object[key]=old;
 }
 b.mesh.setEnabled(false);assert.equal(drawFormationLines(sorted,0),0);b.mesh.setEnabled(true);
 b.sub.clone(b.mesh);
 assert.equal(drawFormationLines(sorted,0),0);
 assert.equal(drawFormationLines([b.sub,a.sub],0),0);
 assert.equal(f.draws.length,0);f.restored();
});

test('mesh and material observers installed after registration still receive ordinary draws',t=>{
 const f=fixture(t),a=f.line(),b=f.line(),c=f.line();
 const observed=[];
 b.mesh.onBeforeDrawObservable.add(()=>observed.push('mesh'));
 c.material.onBindObservable.add(()=>observed.push('material'));
 assert.equal(drawFormationLines([a.sub,b.sub],0),0);
 assert.equal(drawFormationLines([a.sub,c.sub],0),0);
 assert.equal(f.draws.length,0);
 b.sub.render(true);c.sub.render(true);
 assert.deepEqual(observed,['mesh','material']);f.restored();
});

test('a thrown device draw restores the lead and propagates the original error without retrying',t=>{
 const f=fixture(t),a=f.line(),b=f.line(),sorted=[a.sub,b.sub];
 const error=Error('synthetic device exception');f.fail(error);
 assert.throws(()=>drawFormationLines(sorted,0),e=>e===error);
 assert.equal(f.draws.length,1);checkDraw(f.draws[0],[a,b]);f.restored();
 f.fail(null);
 assert.equal(drawFormationLines(sorted,0),2);
 assert.equal(f.draws.length,2);checkDraw(f.draws[1],[a,b]);f.restored();
});

test('a released line stops joining runs even when another owner keeps its material live',t=>{
 const f=fixture(t),a=f.line(),b=f.line(),c=f.line(),d=f.line();
 assert.ok(a.material===d.material);
 a.release();
 assert.equal(drawFormationLines([a.sub,b.sub],0),0);
 assert.equal(drawFormationLines([b.sub,a.sub],0),0);
 assert.equal(drawFormationLines([b.sub,c.sub,d.sub],0),3);
 assert.equal(f.draws.length,1);checkDraw(f.draws[0],[b,c,d]);f.restored();
});
