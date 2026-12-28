import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine,Engine,Scene,FreeCamera,Vector3,MeshBuilder,Matrix,ShaderMaterial,VertexBuffer} from '@babylonjs/core';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
import {RenderingGroup} from '@babylonjs/core/Rendering/renderingGroup.js';
import {submitQuadBuffers} from '../../apps/web/native-quad-submit.mjs';
import {createNativeQuadBatcher} from '../../apps/web/native-quad-batch-v5.mjs';
import {createQuadSlots} from '../../apps/web/native-quad-slots.mjs';
import {setNativeSequenceRenderOrder,compareNativeTransparentSubMeshes} from '../../apps/web/native-sequence-render-order.mjs';
import {installNativeParticleMatrixBuffer,uploadNativeParticleMatrices} from '../../apps/web/native-effect-draw-order-v3.mjs';
import {installNativeEffectRenderState} from '../../apps/web/effect-render-state.mjs';
import {sharedNativeQuadMaterial} from '../../apps/web/native-quad-materials.mjs';

const vertex=`precision highp float;attribute vec3 position;attribute vec2 uv;
attribute vec4 world0;attribute vec4 world1;attribute vec4 world2;attribute vec4 world3;attribute vec4 fxColor;
uniform mat4 viewProjection;void main(){gl_Position=viewProjection*mat4(world0,world1,world2,world3)*vec4(position,1.);}`;
const fragment='precision highp float;void main(){gl_FragColor=vec4(1.,1.,1.,.5);}';

function setup(enabled=true,{preserveTransientBounds=false,reuseTransientPrefix=false,defer=false}={}){
  const engine=new NullEngine();engine.getCaps().instancedArrays=true;engine.setAlphaMode=Engine.prototype.setAlphaMode;
  const scene=new Scene(engine);scene.skipFrustumClipping=true;
  const camera=new FreeCamera('camera',new Vector3(0,0,10),scene);camera.setTarget(Vector3.Zero());
  scene.setRenderingOrder(0,null,null,compareNativeTransparentSubMeshes);
  const batches=[],draws=[],uploads=[];let active=null,throwOnDraw=false,throwAfterMergedUpload=false;
  function upload(batch,data,preserveSourceBounds=false){
    uploads.push({batch,data,count:data.count,preserveSourceBounds});
    if(reuseTransientPrefix){
      // Match the private renderer's independent mirrors, including growth
      // when several separate emitters share the lead's first draw.
      if(!batch.gpuMatrices||batch.gpuMatrices.length<data.count*16){
        batch.gpuMatrices=new Float32Array(data.count*16);
        batch.gpuColors=new Float32Array(data.count*4);
      }
      if(batch.mesh._thinInstanceDataStorage.matrixData!==batch.gpuMatrices||
         batch.mesh._userThinInstanceBuffersStorage?.data.fxColor!==batch.gpuColors){
        installNativeParticleMatrixBuffer(batch.mesh,batch.gpuMatrices);
        batch.mesh.thinInstanceSetBuffer('fxColor',batch.gpuColors,4,false);
      }
      batch.gpuMatrices.set(data.matrices.subarray(0,data.count*16));
      batch.gpuColors.set(data.colors.subarray(0,data.count*4));
      if(!defer)batch.mesh.thinInstancePartialBufferUpdate('fxColor',data.count,0);
    }else{
      installNativeParticleMatrixBuffer(batch.mesh,data.matrices);
      batch.mesh.thinInstanceSetBuffer('fxColor',data.colors,4,false);
    }
    if(defer){
      batch.mesh.thinInstanceCount=data.count;
      submitQuadBuffers(batch,data===batch&&!preserveSourceBounds);
      if(!preserveSourceBounds)batch.mesh.thinInstanceRefreshBoundingInfo(false);
    }else if(preserveSourceBounds){batch.mesh.thinInstanceCount=data.count;if(data.count)batch.mesh.thinInstanceBufferUpdated('matrix');}
    else uploadNativeParticleMatrices(batch.mesh,data.count);
    if(throwAfterMergedUpload&&data.count>batch.count)throw Error('merged upload failure');
  }
  const batcher=enabled?createNativeQuadBatcher({scene,upload,reuseTransientPrefix,
    uploadTransient:preserveTransientBounds?(batch,data)=>upload(batch,data,true):null}):null;
  function material(name='native',src=770,dst=772){
    const m=new ShaderMaterial(name,scene,{vertexSource:vertex,fragmentSource:fragment},
      {attributes:['position','uv','world0','world1','world2','world3','fxColor'],uniforms:['viewProjection'],needAlphaBlending:true});
    m.alphaMode=Engine.ALPHA_COMBINE;m.backFaceCulling=false;m.disableDepthWrite=true;m.forceDepthWrite=false;
    installNativeEffectRenderState(m,engine,{sourceBlend:src,destBlend:dst,depthTest:false});
    // A nested draw can run after onBeforeRender. The actual material bind
    // identifies the mesh whose following draw is being recorded.
    m.onBindObservable.add(mesh=>{active=mesh;});return m;
  }
  function plane(name,m,layer=13){
    const mesh=MeshBuilder.CreatePlane(name,{size:1},scene);mesh.material=m;mesh.alphaIndex=layer;
    mesh.setVerticesData(VertexBuffer.UVKind,[0,1,1,1,1,0,0,0]);mesh.alwaysSelectAsActiveMesh=true;
    mesh.onBeforeRenderObservable.add(()=>{active=mesh;});return mesh;
  }
  function quad(name,m,{emitter=1,z=30,order=0,ids=[1],layer=13}={}){
    const mesh=plane(name,m,layer),matrices=new Float32Array(ids.length*16),colors=new Float32Array(ids.length*4);
    ids.forEach((id,i)=>{
      Matrix.Translation(id,0,z).copyToArray(matrices,i*16);colors.set([id/255,.25,.5,.75],i*4);
    });
    const batch={mesh,material:m,matrices,colors,count:ids.length,passCount:1};batches.push(batch);upload(batch,batch);
    setNativeSequenceRenderOrder([mesh],{emitterId:emitter,position:[0,0,-z*100],cameraPosition:[0,0,10],drawOrder:order});
    if(batcher)assert.equal(batcher.register(batch),true);return batch;
  }
  function ordinary(name,m,z=20,layer=13){const mesh=plane(name,m,layer);mesh.position.z=z;return mesh;}
  engine.drawElementsType=function(fill,indexStart,indexCount,instances){
    if(throwOnDraw)throw Error('draw failure');
    const instanced=active.hasThinInstances,count=instanced?instances:1;
    assert.ok(!instanced||count>0,'test executes the actual Babylon thin-instance draw path');
    const geometry={positions:Array.from(active.getVerticesData('position')),uv:Array.from(active.getVerticesData('uv')),
      indices:Array.from(active.getIndices()).slice(indexStart,indexStart+indexCount)};
    const primitives=[];
    for(let i=0;i<count;i++){
      const matrix=instanced?Array.from(active._thinInstanceDataStorage.matrixData.subarray(i*16,i*16+16)):Array.from(active.getWorldMatrix().m);
      const color=instanced?Array.from(active._userThinInstanceBuffersStorage.data.fxColor.subarray(i*4,i*4+4)):null;
      for(let triangle=0;triangle<geometry.indices.length;triangle+=3)primitives.push({
        object:instanced?'quad':active.name,material:active.material.name,layer:active.alphaIndex,matrix,color,
        triangle:geometry.indices.slice(triangle,triangle+3),positions:geometry.positions,uv:geometry.uv,
        blend:this.alphaState._blendFunctionParameters.slice(0,4),depthTest:this.getDepthBuffer(),depthWrite:this.getDepthWrite(),
      });
    }
    draws.push({name:active.name,count,primitives});
  };
  return {engine,scene,camera,batcher,batches,draws,uploads,upload,material,quad,ordinary,
    failDraw(value){throwOnDraw=value;},
    failMergedUpload(value){throwAfterMergedUpload=value;},
    async compile(){for(const mesh of scene.meshes)await mesh.material.forceCompilationAsync(mesh,{useInstances:mesh.hasThinInstances});},
    render(){draws.length=0;batcher?.beginFrame();scene.render();return draws.flatMap(d=>d.primitives);},
    dispose(){batcher?.dispose();scene.dispose();engine.dispose();},
  };
}

function fixture(s){
  const m=s.material(),add=s.material('add',1,1);
  // Whole texture-group repeats carry identical geometry/color, in group order.
  s.quad('far-group-pass0',m,{emitter:1,z:30,order:0,ids:[11,12]});
  s.quad('far-group-pass1',m,{emitter:1,z:30,order:1,ids:[11,12]});
  s.ordinary('map',s.material('map'),22);
  s.quad('middle0',m,{emitter:2,z:18,ids:[21]});s.quad('middle1',m,{emitter:3,z:17,ids:[22]});
  s.ordinary('actor',s.material('actor'),16);
  s.quad('near0',m,{emitter:4,z:15,ids:[31]});s.quad('near1',m,{emitter:5,z:14,ids:[32]});
  s.quad('different-blend',add,{emitter:6,z:13,ids:[41]});
  s.quad('other-layer',m,{emitter:7,z:40,ids:[51],layer:14});
}

function renderCountingQueueCopies(s){
  // Warm the actual rendering group first; only instrument its queue, never
  // Array.prototype or Babylon's sort/comparator used as the draw-order oracle.
  s.render();
  const queue=s.scene.renderingManager.getRenderingGroup(0)._transparentSubMeshes,data=queue.data;
  let copies=0;
  data.slice=function(...args){copies++;return Array.prototype.slice.apply(this,args);};
  try{
    const primitives=s.render();
    assert.strictEqual(queue.data,data);
    return {copies,primitives};
  }finally{delete data.slice;}
}

for(const count of [0,1,3])test(`a mixed transparent queue with ${count} distinct-material quads skips the redundant queue copy and preserves actual draws`,async()=>{
  const original=setup(false),merged=setup();try{
    for(const s of [original,merged]){
      s.ordinary('far-actor',s.material('actor'),40);
      for(let i=0;i<count;i++)s.quad('unique-'+i,s.material('material-'+i),{emitter:i+1,z:30-i,ids:[i+1]});
      s.ordinary('near-map',s.material('map'),20);
      await s.compile();
    }
    const expected=renderCountingQueueCopies(original),actual=renderCountingQueueCopies(merged);
    assert.deepEqual(actual.primitives,expected.primitives);
    assert.equal(actual.copies,expected.copies,'the adapter adds no copy or pre-sort when a merge is impossible');
    assert.equal(merged.batcher.performance().inputDraws,count+2);
    assert.equal(merged.batcher.performance().outputDraws,count+2);
    assert.equal(merged.batcher.performance().mergedDraws,0);
    assert.equal(merged.batcher.performance().fallbacks,0);
  }finally{original.dispose();merged.dispose();}
});

test('a shared material pair after a different first quad still merges without crossing an ordinary-mesh barrier',async()=>{
  const original=setup(false),merged=setup();try{
    for(const s of [original,merged]){
      s.quad('first-other-material',s.material('first'),{emitter:1,z:40,ids:[1]});
      s.ordinary('map-barrier',s.material('map'),35);
      const material=s.material('shared');
      s.quad('shared-first',material,{emitter:2,z:30,ids:[2]});
      s.quad('shared-second',material,{emitter:3,z:29,ids:[3]});
      await s.compile();
    }
    assert.deepEqual(merged.render(),original.render());
    assert.deepEqual(merged.draws.map(draw=>draw.name),['first-other-material','map-barrier','shared-first']);
    assert.equal(merged.batcher.performance().mergedDraws,1);
  }finally{original.dispose();merged.dispose();}
});

test('a possible shared-material pair separated by a transparent mesh remains two draws',async()=>{
  const original=setup(false),merged=setup();try{
    for(const s of [original,merged]){
      const material=s.material('shared');
      s.quad('far',material,{emitter:1,z:40,ids:[1]});
      s.ordinary('actor-barrier',s.material('actor'),35);
      s.quad('near',material,{emitter:2,z:30,ids:[2]});
      await s.compile();
    }
    assert.deepEqual(merged.render(),original.render());
    assert.deepEqual(merged.draws.map(draw=>draw.name),['far','actor-barrier','near']);
    assert.equal(merged.batcher.performance().mergedDraws,0);
  }finally{original.dispose();merged.dispose();}
});

test('different source templates with identical draw state merge without changing actual primitive order or blend',async()=>{
  const original=setup(false),shared=setup();try{
    for(const s of [original,shared])for(let i=0;i<3;i++){
      const template={name:'cue-'+i,kind:'particle',fields:{particleType:'PT_3D_PLANE',DestBlendMode:'D3DBLEND_INVSRCALPHA'}};
      const create=()=>s.material('same-source-shader');
      const material=s===original?create():sharedNativeQuadMaterial({scene:s.scene,template,assetBase:i===1?'/assets/rs/':'/assets/lk/',path:i===1?'../lk/fx/white.png':'fx/white.png',create});
      s.quad('cue-'+i,material,{emitter:i+1,z:30-i,ids:[i+1]});
    }
    await original.compile();await shared.compile();assert.deepEqual(shared.render(),original.render());
    assert.equal(original.draws.length,3);assert.equal(shared.draws.length,1);
    assert.equal(shared.batcher.performance().mergedDraws,2);
  }finally{original.dispose();shared.dispose();}
});

test('actual Babylon scene draws preserve every triangle, matrix, color, DrawCount repeat and map/actor barrier',async()=>{
  const original=setup(false),merged=setup();try{
    fixture(original);fixture(merged);await original.compile();await merged.compile();
    const expected=original.render(),actual=merged.render();assert.deepEqual(actual,expected);
    assert.deepEqual(merged.draws.map(d=>d.name),['far-group-pass0','map','middle0','actor','near0','different-blend','other-layer']);
    assert.equal(original.draws.length,10);assert.equal(merged.draws.length,7);
    assert.equal(merged.batcher.performance().mergedDraws,3);
    for(const b of merged.batches){
      assert.equal(b.mesh.thinInstanceCount,b.count);
      assert.strictEqual(b.mesh._thinInstanceDataStorage.matrixData,b.matrices);
      assert.strictEqual(b.mesh._userThinInstanceBuffersStorage.data.fxColor,b.colors);
    }
  }finally{original.dispose();merged.dispose();}
});

test('a prepared merged queue avoids the second Babylon copy and preserves every primitive',async()=>{
  const original=setup(false),merged=setup();try{
    fixture(original);fixture(merged);await original.compile();await merged.compile();
    const expected=renderCountingQueueCopies(original),actual=renderCountingQueueCopies(merged);
    assert.deepEqual(actual.primitives,expected.primitives);
    assert.equal(expected.copies,1);assert.equal(actual.copies,0);
    assert.equal(merged.batcher.performance().sortPassesSaved,1);
  }finally{original.dispose();merged.dispose();}
});

test('ordinary transparent depth prepasses retain both draws and the disableDepthPrePass switch after merging',async()=>{
  const original=setup(false),merged=setup();try{
    for(const s of [original,merged]){
      const m=s.material();s.quad('far0',m,{z:40,ids:[1]});s.quad('far1',m,{emitter:2,z:39,ids:[2]});
      const depth=s.material('depth');depth.needDepthPrePass=true;s.ordinary('depth-prepass',depth,20);
      await s.compile();
    }
    assert.deepEqual(merged.render(),original.render());
    assert.equal(merged.draws.filter(d=>d.name==='depth-prepass').length,2);
    for(const s of [original,merged])s.scene.renderingManager.getRenderingGroup(0).disableDepthPrePass=true;
    assert.deepEqual(merged.render(),original.render());
    assert.equal(merged.draws.filter(d=>d.name==='depth-prepass').length,1);
    assert.equal(merged.batcher.performance().sortPassesSaved,1);
  }finally{original.dispose();merged.dispose();}
});

test('a draw observer changing the public queue cannot truncate the prepared transparent snapshot',async()=>{
  const original=setup(false),merged=setup();try{
    for(const s of [original,merged]){
      const m=s.material(),first=s.quad('far0',m,{z:40,ids:[1]});s.quad('far1',m,{emitter:2,z:39,ids:[2]});
      s.ordinary('near-actor',s.material('actor'),20);
      first.mesh.onBeforeRenderObservable.add(()=>{s.scene.renderingManager.getRenderingGroup(0)._transparentSubMeshes.length=0;});
      await s.compile();
    }
    assert.deepEqual(merged.render(),original.render());
    assert.deepEqual(merged.draws.map(d=>d.name),['far0','near-actor']);
  }finally{original.dispose();merged.dispose();}
});

test('a nested custom render query cannot restore the outer merged GPU buffers prematurely',async()=>{
  const original=setup(false),merged=setup();try{
    for(const s of [original,merged]){
      const m=s.material(),first=s.quad('a',m,{ids:[1]});s.quad('b',m,{emitter:2,ids:[2]});
      first.mesh.onBeforeRenderObservable.add(()=>{
        const group=s.scene.renderingManager.getRenderingGroup(0);
        group.render(()=>{},false,false,null);
      });
      await s.compile();
    }
    assert.deepEqual(merged.render(),original.render());assert.equal(merged.draws.length,1);
    for(const b of merged.batches)assert.equal(b.mesh.thinInstanceCount,b.count);
  }finally{original.dispose();merged.dispose();}
});

test('mid-draw depth-prepass flag changes keep Babylon\'s per-call snapshot',async()=>{
  const original=setup(false),merged=setup();try{
    for(const s of [original,merged]){
      const m=s.material(),first=s.quad('far0',m,{z:40,ids:[1]});s.quad('far1',m,{emitter:2,z:39,ids:[2]});
      const depth=s.material('depth');depth.needDepthPrePass=true;s.ordinary('depth',depth,20);
      first.mesh.onBeforeRenderObservable.add(()=>{s.scene.renderingManager.getRenderingGroup(0).disableDepthPrePass=true;});
      await s.compile();
    }
    assert.deepEqual(merged.render(),original.render());
    assert.equal(merged.draws.filter(d=>d.name==='depth').length,2);
  }finally{original.dispose();merged.dispose();}
});

test('custom transparent callbacks receive the full unmerged queue, and an altered Babylon draw implementation falls back',async()=>{
  const s=setup();try{
    const m=s.material();s.quad('a',m,{ids:[1]});s.quad('b',m,{emitter:2,ids:[2]});await s.compile();s.render();
    const group=s.scene.renderingManager.getRenderingGroup(0),queue=group._transparentSubMeshes;
    s.batcher.beginFrame();let seen;
    group.render(null,false,false,null,true,true,true,true,q=>{seen=q.data.slice(0,q.length).map(x=>x.getMesh().name);});
    assert.deepEqual(seen,['a','b']);assert.equal(s.batcher.performance().mergedDraws,0);
    assert.equal(s.batcher.performance().sortPassesSaved,0);
    const original=RenderingGroup._RenderSorted;
    try{
      RenderingGroup._RenderSorted=function(...args){return original.apply(this,args);};
      s.render();assert.equal(s.draws.length,2);assert.equal(s.batcher.performance().mergedDraws,0);
      assert.equal(s.batcher.performance().fallbackReason,'unsupported-render-layout');
    }finally{RenderingGroup._RenderSorted=original;}
    s.render();assert.equal(s.draws.length,1);assert.equal(queue.length,2);
    s.batcher.dispose();assert.strictEqual(group._renderTransparent,RenderingGroup.prototype._renderTransparentSorted);
  }finally{s.dispose();}
});

test('RF and LK renderers share one scene hook and still merge their own materials',async()=>{
  const s=setup(),second=createNativeQuadBatcher({scene:s.scene,upload:s.upload});
  try{
    const rf=s.material('rf'),lk=s.material('lk');
    s.quad('rf0',rf,{emitter:1,z:30});s.quad('rf1',rf,{emitter:2,z:29});
    for(let i=0;i<2;i++)second.register(s.quad('lk'+i,lk,{emitter:3+i,z:20-i}));
    await s.compile();second.beginFrame();s.render();
    assert.equal(s.draws.length,2,'both professions retain batching in the shared scene');
    assert.equal(s.batcher.performance().fallbacks,0);assert.equal(second.performance().fallbacks,0);
    second.dispose();s.render();
    assert.equal(s.draws.length,3,'disposing one owner does not remove the other owner hook');
    assert.notEqual(s.scene.renderingManager.getRenderingGroup(0).render,RenderingGroup.prototype.render);
  }finally{second.dispose();s.dispose();}
});

test('multiple cameras and maintained queues redraw original CPU data in each camera order and restore exact queues',async()=>{
  const original=setup(false),merged=setup();try{
    fixture(original);fixture(merged);await original.compile();await merged.compile();
    for(const s of [original,merged]){
      s.render();
      const second=new FreeCamera('second',new Vector3(0,0,50),s.scene);second.setTarget(Vector3.Zero());
      s.scene.activeCameras=[s.camera,second];s.scene.renderingManager.maintainStateBetweenFrames=true;
    }
    const queue=merged.scene.renderingManager.getRenderingGroup(0)._transparentSubMeshes;
    const snapshot=queue.data.slice(),length=queue.length;
    for(let frame=0;frame<3;frame++){
      // Native sequence metadata follows each active camera exactly as the
      // current comparator consumes it; original and merged share that input.
      assert.deepEqual(merged.render(),original.render());
      assert.equal(queue.length,length);assert.deepEqual(queue.data,snapshot);
      for(const b of merged.batches)assert.equal(b.mesh.thinInstanceCount,b.count);
    }
  }finally{original.dispose();merged.dispose();}
});

test('per-submesh clipping and changed Babylon sorting layouts fall back to all original draws',async()=>{
  const s=setup();try{
    const m=s.material();s.quad('a',m,{ids:[1]});s.quad('b',m,{emitter:2,ids:[2]});await s.compile();
    s.render();const group=s.scene.renderingManager.getRenderingGroup(0);
    group._transparentSortCompareFn=RenderingGroup.defaultTransparentSortCompare;
    s.render();assert.equal(s.draws.length,2);assert.equal(s.batcher.performance().mergedDraws,0);
    assert.equal(s.batcher.performance().fallbackReason,'unsupported-render-layout');
    group._transparentSortCompareFn=compareNativeTransparentSubMeshes;
    for(const b of s.batches)b.mesh.subMeshes[0].isInFrustum=()=>true;
    s.scene._activeMeshesFrozenButKeepClipping=true;
    s.render();assert.equal(s.draws.length,2);assert.equal(s.batcher.performance().mergedDraws,0);
    s.scene._activeMeshesFrozenButKeepClipping=false;
  }finally{s.dispose();}
});

test('canonical geometry, base transforms, source meshes and render-state boundaries cannot be merged',async()=>{
  const s=setup();try{
    const m=s.material();
    const a=s.quad('a',m,{ids:[1]}),b=s.quad('b',m,{emitter:2,ids:[2]});
    b.mesh.position.x=1;
    const c=s.quad('changed-source-uv',m,{emitter:3,ids:[3]});c.mesh.setVerticesData('uv',[0,0,1,0,1,1,0,1]);
    const d=s.quad('outline',m,{emitter:4,ids:[4]});d.mesh.renderOverlay=true;
    s.ordinary('unregistered-source-mesh',m,30);
    await s.compile();s.render();assert.equal(s.batcher.performance().mergedDraws,0);
    assert.equal(a.count,1);assert.equal(b.count,1);assert.equal(c.count,1);assert.equal(d.count,1);
    const invalid={...a,mesh:s.ordinary('invalid-register',m,30)};invalid.mesh.setVerticesData('uv',[0,0,1,0,1,1,0,1]);
    assert.equal(s.batcher.register(invalid),false);
  }finally{s.dispose();}
});

test('draw exceptions restore original queue/buffers and dispose reinstates Babylon methods',async()=>{
  const s=setup();try{
    const m=s.material();s.quad('a',m,{ids:[1]});s.quad('b',m,{emitter:2,ids:[2]});await s.compile();s.render();
    const group=s.scene.renderingManager.getRenderingGroup(0),queue=group._transparentSubMeshes;
    s.scene.renderingManager.maintainStateBetweenFrames=true;
    const snapshot=queue.data.slice(),length=queue.length;
    s.failDraw(true);assert.throws(()=>s.render(),/draw failure/);
    assert.equal(queue.length,length);assert.deepEqual(queue.data,snapshot);
    for(const b of s.batches){assert.equal(b.mesh.thinInstanceCount,b.count);assert.strictEqual(b.mesh._thinInstanceDataStorage.matrixData,b.matrices);}
    s.failDraw(false);s.batcher.dispose();assert.strictEqual(group.render,RenderingGroup.prototype.render);
    s.render();assert.equal(s.draws.length,2);
    // Clearing and refilling a frame does not retain a previously merged count.
    for(const b of s.batches){b.count=0;b.mesh.setEnabled(false);}s.scene.renderingManager.maintainStateBetweenFrames=false;
    s.render();assert.equal(s.draws.length,0);
  }finally{s.dispose();}
});

test('a failed merged upload restores partially changed GPU buffers and falls back to the original draw order',async()=>{
  const original=setup(false),s=setup();try{
    for(const view of [original,s]){const m=view.material();view.quad('a',m,{ids:[1]});view.quad('b',m,{emitter:2,ids:[2]});await view.compile();}
    s.failMergedUpload(true);assert.deepEqual(s.render(),original.render());
    assert.equal(s.draws.length,2);assert.equal(s.batcher.performance().fallbackReason,'merge-upload-failed');
    for(const b of s.batches)assert.equal(b.mesh.thinInstanceCount,b.count);
    s.failMergedUpload(false);assert.deepEqual(s.render(),original.render());assert.equal(s.draws.length,1);
  }finally{original.dispose();s.dispose();}
});

test('cleared and refilled frames use current active counts and replaced CPU buffers without stale merged instances',async()=>{
  const s=setup();try{
    const m=s.material(),a=s.quad('a',m,{ids:[1]}),b=s.quad('b',m,{emitter:2,ids:[2]});
    await s.compile();s.render();assert.equal(s.draws[0].count,2);
    for(const batch of s.batches){batch.count=0;batch.mesh.setEnabled(false);s.upload(batch,batch);}
    s.render();assert.equal(s.draws.length,0);assert.equal(s.batcher.performance().mergedDraws,0);
    for(const [batch,ids] of [[a,[8,9]],[b,[10]]]){
      batch.count=ids.length;batch.matrices=new Float32Array(ids.length*16);batch.colors=new Float32Array(ids.length*4);
      ids.forEach((id,i)=>{Matrix.Translation(id,0,30).copyToArray(batch.matrices,i*16);batch.colors.set([id/255,.25,.5,.75],i*4);});
      batch.mesh.setEnabled(true);s.upload(batch,batch);
    }
    const primitives=s.render();assert.equal(s.draws.length,1);assert.equal(s.draws[0].count,3);
    assert.deepEqual(primitives.map(row=>row.matrix[12]),[8,8,9,9,10,10]);
    assert.equal(a.count,2);assert.equal(b.count,1);assert.equal(a.mesh.thinInstanceCount,2);assert.equal(b.mesh.thinInstanceCount,1);
  }finally{s.dispose();}
});

function boundsSnapshot(batch){
  const info=batch.mesh.getBoundingInfo(),box=info.boundingBox,sphere=info.boundingSphere;
  return {box:Object.fromEntries(['minimum','maximum','minimumWorld','maximumWorld','centerWorld','extendSizeWorld'].map(key=>[key,box[key].asArray()])),
    corners:box.vectorsWorld.map(v=>v.asArray()),sphere:{center:sphere.center.asArray(),centerWorld:sphere.centerWorld.asArray(),radius:sphere.radius,radiusWorld:sphere.radiusWorld}};
}

test('owned transient uploads preserve formal source bounds and every actual primitive across merge and restore',async()=>{
  const original=setup(false),s=setup(true,{preserveTransientBounds:true});try{
    fixture(original);fixture(s);await original.compile();await s.compile();
    const objects=s.batches.map(b=>b.mesh.getBoundingInfo()),expectedBounds=s.batches.map(boundsSnapshot);
    let refreshes=0;for(const batch of s.batches){const refresh=batch.mesh.thinInstanceRefreshBoundingInfo;
      batch.mesh.thinInstanceRefreshBoundingInfo=function(...args){refreshes++;return refresh.apply(this,args);};}
    const before=s.uploads.length;assert.deepEqual(s.render(),original.render());
    assert.equal(s.draws.length,7);assert.equal(refreshes,0,'temporary GPU rows do not recompute source CPU volumes');
    assert.deepEqual(s.batches.map(boundsSnapshot),expectedBounds);
    assert.ok(s.batches.every((b,i)=>b.mesh.getBoundingInfo()===objects[i]));
    assert.equal(s.uploads.length-before,6);assert.ok(s.uploads.slice(before).every(row=>row.preserveSourceBounds));
    // The formal uploader still follows changed source rows each frame.
    for(const view of [original,s]){const batch=view.batches[0];batch.matrices[12]+=7;view.upload(batch,batch);}
    assert.equal(refreshes,1);const moved=s.batches.map(boundsSnapshot);
    assert.notDeepEqual(moved[0],expectedBounds[0]);assert.deepEqual(s.render(),original.render());
    assert.deepEqual(s.batches.map(boundsSnapshot),moved);assert.equal(refreshes,1);
    assert.ok(s.batches.every(b=>b.mesh.doNotSyncBoundingInfo===false));
  }finally{original.dispose();s.dispose();}
});

function assertPrivateRows(batch){
  const {mesh,count,matrices,colors}=batch;
  assert.equal(mesh.thinInstanceCount,count);
  assert.strictEqual(mesh._thinInstanceDataStorage.matrixData,batch.gpuMatrices);
  assert.strictEqual(mesh._userThinInstanceBuffersStorage.data.fxColor,batch.gpuColors);
  assert.deepEqual(batch.gpuMatrices.subarray(0,count*16),matrices.subarray(0,count*16));
  assert.deepEqual(batch.gpuColors.subarray(0,count*4),colors.subarray(0,count*4));
}

// Independent planes on the reference side keep one drawOrder per source pass.
// The production side shares those same rows across a plane's global submeshes.
function splitPassFixture(s,{compatible,neighbor}){
  const first=s.material('first'),second=compatible?first:s.material('second',1,1);
  function add(name,material,ids,passes){
    const quad=order=>s.quad(name+(s.batcher?'':order),material,{ids,order,emitter:7,z:30,layer:14});
    if(!s.batcher){
      for(let pass=0;pass<passes;pass++)quad(pass);
      return;
    }
    const path=material.name+'.png',template={name,kind:'particle',
      fields:{particleType:'PT_3D_PLANE',DrawCount:passes,NumParticles:4},
      textures:{sample:{file:path}},events:[{property:'Texture',start:0,value:'sample'}]};
    const slots=createQuadSlots({scene:s.scene,share:true,create:()=>quad(0)});
    for(let pass=0;pass<passes;pass++)slots.prepare(template,path,pass);
    slots.beginFrame();
    const batch=slots.acquire(template,path,passes);
    if(passes>1){
      assert.equal(batch.split.length,passes);
      batch.mesh.subMeshes=batch.split;
    }
  }
  add('A',first,[11,12],2);
  if(neighbor)add('C',first,[31],1);
  add('B',second,[21,22,23],compatible?3:2);
}

for(const scenario of [
  {title:'merge all compatible split passes in sorted order',compatible:true,
    order:['A0','B0','A1','B1','B2'],draws:[13]},
  {title:'keep interleaved split passes of different materials independent',
    order:['A0','B0','A1','B1'],draws:[2,3,2,3]},
  // A0 and C0 are compatible, but their transient rows must never reach A1.
  {title:'protect a later split pass when only its first pass has a compatible neighbor',neighbor:true,
    order:['A0','C0','B0','A1','B1']},
])test(scenario.title,async()=>{
  const original=setup(false),merged=setup(true,{preserveTransientBounds:true,reuseTransientPrefix:true});
  try{
    for(const s of [original,merged]){splitPassFixture(s,scenario);await s.compile();}
    const expected=original.render(),bounds=merged.batches.map(boundsSnapshot);
    assert.deepEqual(original.draws.map(d=>d.name),scenario.order);
    for(let frame=0;frame<2;frame++){
      assert.deepEqual(merged.render(),expected);
      if(scenario.draws){
        assert.deepEqual(merged.draws.map(d=>d.count),scenario.draws);
        assert.equal(merged.batcher.performance().mergedDraws,scenario.order.length-scenario.draws.length);
      }
      assert.deepEqual(merged.batches.map(boundsSnapshot),bounds);
      for(const batch of merged.batches)assertPrivateRows(batch);
    }
  }finally{original.dispose();merged.dispose();}
});

test('owned transient prefixes restore by count after growth, repeat passes and a second camera',async()=>{
  const original=setup(false),s=setup(true,{preserveTransientBounds:true,reuseTransientPrefix:true});
  try{
    for(const view of [original,s]){
      fixture(view);await view.compile();
      const second=new FreeCamera('other',new Vector3(0,0,50),view.scene);second.setTarget(Vector3.Zero());
      view.scene.activeCameras=[view.camera,second];
    }
    const bounds=s.batches.map(boundsSnapshot);
    for(let frame=0;frame<3;frame++){
      const start=s.uploads.length;
      assert.deepEqual(s.render(),original.render());
      // The first camera has two ordinary mesh barriers. The second puts
      // both barriers ahead of all six native sequences (eight instances).
      assert.equal(s.batcher.performance().mergedDraws,8);
      assert.deepEqual(s.uploads.slice(start).map(row=>row.count),[4,2,2,8]);
      assert.ok(s.uploads.slice(start).every(row=>row.preserveSourceBounds&&row.count>row.batch.count));
      assert.deepEqual(s.batches.map(boundsSnapshot),bounds);
      for(const batch of s.batches)assertPrivateRows(batch);
    }
  }finally{original.dispose();s.dispose();}
});

test('changed source, mirror, binding or active count forces a full transient restore',async()=>{
  const s=setup(true,{preserveTransientBounds:true,reuseTransientPrefix:true});
  try{
    const m=s.material(),first=s.quad('a',m,{ids:[1,2]});
    s.quad('b',m,{emitter:2,ids:[3]});await s.compile();
    for(const change of [
      b=>{b.matrices[1]=-0;},
      b=>{b.colors[1]=.75;},
      b=>{b.gpuMatrices[12]=99;},
      b=>{b.gpuColors[1]=0;},
      b=>{b.mesh.thinInstanceSetBuffer('fxColor',b.gpuColors.slice(),4,false);},
      b=>{b.mesh.thinInstanceCount=1;},
      b=>{b.count=1;},
    ]){
      first.mesh.onAfterRenderObservable.addOnce(()=>change(first));
      const start=s.uploads.length;s.render();
      assert.equal(s.uploads.length-start,2,String(change));
      assert.strictEqual(s.uploads.at(-1).data,first);assertPrivateRows(first);
    }
    const start=s.uploads.length;s.render();assert.equal(s.uploads.length-start,1);
    first.mesh.occlusionType=1;
    s.render();assert.ok(s.uploads.slice(-2).every(row=>!row.preserveSourceBounds));
    assertPrivateRows(first);
  }finally{s.dispose();}
});

test('an unsuccessful transient upload cannot reuse a previous frame’s prefix',async()=>{
  const original=setup(false),s=setup(true,{preserveTransientBounds:true,reuseTransientPrefix:true});
  try{
    for(const view of [original,s]){
      const m=view.material();view.quad('a',m,{ids:[1]});view.quad('b',m,{emitter:2,ids:[2]});await view.compile();
    }
    assert.deepEqual(s.render(),original.render());
    const start=s.uploads.length;s.failMergedUpload(true);
    assert.deepEqual(s.render(),original.render());
    assert.equal(s.batcher.performance().fallbackReason,'merge-upload-failed');
    assert.equal(s.uploads.length-start,2,'the matching prefix alone cannot prove the upload completed');
    for(const batch of s.batches)assertPrivateRows(batch);
    s.failMergedUpload(false);s.failDraw(true);assert.throws(()=>s.render(),/draw failure/);
    for(const batch of s.batches)assertPrivateRows(batch);
    s.failDraw(false);assert.deepEqual(s.render(),original.render());
  }finally{original.dispose();s.dispose();}
});

test('transient source bounds survive real nested transparent draws, multiple cameras and maintained queues',async()=>{
  const original=setup(false),s=setup(true,{preserveTransientBounds:true});try{
    for(const view of [original,s]){
      const material=view.material(),first=view.quad('first',material,{emitter:1,z:30,ids:[1]});
      view.quad('second',material,{emitter:2,z:25,ids:[2]});
      let nested=false;
      first.mesh.onBeforeRenderObservable.add(()=>{
        if(nested)return;nested=true;
        try{view.scene.renderingManager.getRenderingGroup(0).render(null,false,false,null,false,false,false,true);}
        finally{nested=false;}
      });
      await view.compile();view.render();
      const secondCamera=new FreeCamera('second-camera',new Vector3(0,0,50),view.scene);secondCamera.setTarget(Vector3.Zero());
      view.scene.activeCameras=[view.camera,secondCamera];view.scene.renderingManager.maintainStateBetweenFrames=true;
    }
    const queue=s.scene.renderingManager.getRenderingGroup(0)._transparentSubMeshes,originalQueue=queue.data.slice(),length=queue.length;
    const bounds=s.batches.map(boundsSnapshot);
    for(let frame=0;frame<3;frame++){
      assert.deepEqual(s.render(),original.render());assert.equal(queue.length,length);assert.deepEqual(queue.data,originalQueue);
      assert.deepEqual(s.batches.map(boundsSnapshot),bounds);
      for(const batch of s.batches){assert.equal(batch.mesh.thinInstanceCount,batch.count);assert.equal(batch.mesh.doNotSyncBoundingInfo,false);}
    }
  }finally{original.dispose();s.dispose();}
});

test('transient upload and draw failures preserve source bounds and restore the original GPU rows and queue',async()=>{
  const original=setup(false),s=setup(true,{preserveTransientBounds:true});try{
    for(const view of [original,s]){const material=view.material();view.quad('a',material,{ids:[1]});view.quad('b',material,{emitter:2,ids:[2]});await view.compile();}
    const bounds=s.batches.map(boundsSnapshot);
    s.failMergedUpload(true);assert.deepEqual(s.render(),original.render());
    assert.equal(s.batcher.performance().fallbackReason,'merge-upload-failed');assert.deepEqual(s.batches.map(boundsSnapshot),bounds);
    s.failMergedUpload(false);s.render();const queue=s.scene.renderingManager.getRenderingGroup(0)._transparentSubMeshes;
    const saved=queue.data.slice(),length=queue.length;s.scene.renderingManager.maintainStateBetweenFrames=true;
    s.failDraw(true);assert.throws(()=>s.render(),/draw failure/);
    assert.equal(queue.length,length);assert.deepEqual(queue.data,saved);assert.deepEqual(s.batches.map(boundsSnapshot),bounds);
    for(const batch of s.batches){assert.equal(batch.mesh.thinInstanceCount,batch.count);assert.strictEqual(batch.mesh._thinInstanceDataStorage.matrixData,batch.matrices);}
    s.failDraw(false);assert.deepEqual(s.render(),original.render());
  }finally{original.dispose();s.dispose();}
});

test('occlusion consumers keep refreshed merged bounds and restore with the originally selected upload mode',async()=>{
  const original=setup(false),s=setup(true,{preserveTransientBounds:true});try{
    for(const view of [original,s]){const material=view.material();view.quad('a',material,{ids:[1]});view.quad('b',material,{emitter:2,ids:[8]});await view.compile();}
    const bounds=s.batches.map(boundsSnapshot),first=s.batches[0];first.mesh.occlusionType=1;
    let seenMerged=false;
    first.mesh.onBeforeRenderObservable.add(()=>{
      seenMerged=first.mesh.getBoundingInfo().maximum.x>bounds[0].box.maximum[0];
      first.mesh.occlusionType=0; // Restore must still undo the earlier full refresh.
    });
    const before=s.uploads.length;assert.deepEqual(s.render(),original.render());assert.equal(seenMerged,true);
    assert.equal(s.uploads.length-before,2);assert.ok(s.uploads.slice(before).every(row=>!row.preserveSourceBounds));
    assert.deepEqual(s.batches.map(boundsSnapshot),bounds);
  }finally{original.dispose();s.dispose();}
});


// Track the hardware submission calls, independently from NullEngine's CPU
// matrix mirror. All quads have real Babylon meshes and normal draw hooks.
function watchSubmissions(batches){
  const submitted=[];
  for(const {mesh} of batches){
    for(const key of ['thinInstanceBufferUpdated','thinInstancePartialBufferUpdate']){
      const write=mesh[key];
      mesh[key]=function(...args){
        submitted.push([mesh.name,args[0],mesh.thinInstanceCount]);
        return write.apply(this,args);
      };
    }
  }
  return submitted;
}
test('deferred emitter writes happen once per merged draw, then once if an isolated follower is needed',async()=>{
  const s=setup(true,{preserveTransientBounds:true,reuseTransientPrefix:true,defer:true});
  try{
    const material=s.material();
    const lead=s.quad('lead',material,{ids:[1]}),follower=s.quad('follower',material,{ids:[2,3],emitter:2});
    await s.compile();
    const writes=watchSubmissions(s.batches);
    for(const b of s.batches)s.upload(b,b);
    const bounds=s.batches.map(boundsSnapshot);
    assert.deepEqual(writes,[]);
    s.render();
    assert.deepEqual(s.draws.map(d=>d.count),[3]);
    assert.deepEqual(writes,[['lead','matrix',3],['lead','fxColor',3]]);
    assert.deepEqual(s.batches.map(boundsSnapshot),bounds);
    assert.equal(lead.pendingRows,false);
    assert.equal(follower.pendingRows,true);
    lead.mesh.setEnabled(false);
    s.render();s.render();
    assert.deepEqual(writes.slice(2),[['follower','matrix',2],['follower','fxColor',2]]);
    assert.equal(follower.pendingRows,false);
    for(const b of s.batches)assertPrivateRows(b);
    follower.passCount=2;
    s.upload(follower,follower);
    assert.equal(follower.pendingRows,false);
    assert.equal(writes.length,6,'split passes retain eager writes');
  }finally{s.dispose();}
});

test('deferred planes preserve the full primitive stream through a change in camera barriers',async()=>{
  const original=setup(false),s=setup(true,{preserveTransientBounds:true,reuseTransientPrefix:true,defer:true});
  try{
    for(const view of [original,s]){
      fixture(view);await view.compile();
      const far=new FreeCamera('far',new Vector3(0,0,50),view.scene);far.setTarget(Vector3.Zero());
      view.scene.activeCameras=[far,view.camera];
    }
    for(let i=0;i<3;i++){
      for(const view of [original,s])for(const b of view.batches){
        b.matrices[12]+=17;b.colors[3]=.5+i*.1;
        view.upload(b,b);
      }
      const expected=original.render(),bounds=s.batches.map(boundsSnapshot);
      assert.deepEqual(s.render(),expected);
      assert.deepEqual(s.batches.map(boundsSnapshot),bounds);
    }
  }finally{original.dispose();s.dispose();}
});

test('a failed merge restores the lead before drawing the complete source queue',async()=>{
  const s=setup(true,{preserveTransientBounds:true,reuseTransientPrefix:true,defer:true});
  try{
    const material=s.material();
    const a=s.quad('a',material,{ids:[1]}),b=s.quad('b',material,{ids:[2],emitter:2});
    await s.compile();
    const writes=watchSubmissions(s.batches);
    s.upload(a,a);s.upload(b,b);s.failMergedUpload(true);
    s.render();
    assert.deepEqual(writes,[['a','matrix',2],['a','fxColor',2],['a','matrix',1],['a','fxColor',1],
      ['b','matrix',1],['b','fxColor',1]]);
    assert.deepEqual(s.draws.map(d=>d.count),[1,1]);
    for(const row of s.batches){assertPrivateRows(row);assert.equal(row.pendingRows,false);}
  }finally{s.dispose();}
});
