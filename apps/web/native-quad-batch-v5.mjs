import {Engine,Mesh,SubMesh,Vector3} from '@babylonjs/core';
import {RenderingGroup} from '@babylonjs/core/Rendering/renderingGroup.js';
import {compareNativeTransparentSubMeshes,nativeSequenceRenderOrder} from './native-sequence-render-order.mjs';
import {drawFormationLines} from './formation-line-queue.mjs';
import {copyQuadPrefix} from './native-quad-copy-v93.mjs';

const positions=[-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0];
const uvs=[0,1,1,1,1,0,0,0],indices=[0,1,2,0,2,3];
function same(actual,expected){
  if(actual?.length!==expected.length)return false;
  for(let i=0;i<expected.length;i++)if(actual[i]!==expected[i])return false;
  return true;
}

/** Only the renderer's immutable, single-face source quad is eligible. Ordinary
 * world meshes and PT_MESH/PT_SKINMESH never enter this registry. */
function canonicalQuad(mesh,parts=1){
  return mesh?.subMeshes?.length===parts&&mesh.getTotalVertices()===4&&
    same(mesh.getVerticesData('position'),positions)&&same(mesh.getVerticesData('uv'),uvs)&&
    same(mesh.getIndices(),indices);
}

// The first rows of every merged run are the lead's own rows, in order.
// Check the uploaded snapshot, current CPU source and private GPU mirror.
// Signed zero matters. Leave non-finite values to the bit-preserving uploader.
function samePrefix(source,snapshot,mirror,length){
  if(!(mirror instanceof Float32Array)||source.length<length||mirror.length<length||
    mirror.buffer===snapshot.buffer||mirror.buffer===source.buffer)return false;
  for(let i=0;i<length;i++){
    const value=snapshot[i];
    if(!Number.isFinite(value)||!Object.is(value,source[i])||!Object.is(value,mirror[i]))return false;
  }
  return true;
}

function restorePrefix(run,batch){
  const {mesh,count}=batch,matrices=mesh._thinInstanceDataStorage,attributes=mesh._userThinInstanceBuffersStorage;
  if(count!==run.prefixCount||mesh.thinInstanceCount!==run.data.count||
    !run.matrixBuffer||matrices?.matrixBuffer!==run.matrixBuffer||matrices.matrixData!==batch.gpuMatrices||
    !run.colorBuffer||attributes?.vertexBuffers?.fxColor!==run.colorBuffer||attributes.data.fxColor!==batch.gpuColors||
    !samePrefix(batch.matrices,run.data.matrices,batch.gpuMatrices,count*16)||
    !samePrefix(batch.colors,run.data.colors,batch.gpuColors,count*4))return false;
  mesh.thinInstanceCount=count;
  return mesh.thinInstanceCount===count;
}

/** Babylon 9.29's transparent hook runs before sorting. Reproduce its sort
 * preprocessing and merge only consecutive compatible draws. The remaining
 * first submesh retains the first native sequence identity and every barrier.
 * A successful merge can use that already sorted queue with the same material
 * and draw operations, avoiding a second distance/copy/sort pass.
 *
 * upload(batch,{matrices,colors,count}) must synchronously upload the supplied
 * active prefix, set thinInstanceCount and refresh its bounds. It must preserve
 * batch's original CPU buffers/count. Scratch buffers belong to this adapter;
 * callers should reuse GPU buffer capacity instead of reallocating per upload.
 * Original GPU contents and the exact queue are restored in render's finally,
 * including for multiple cameras, maintained queues and draw exceptions.
 *
 * An owned renderer may additionally provide uploadTransient(batch,data): it
 * changes the same GPU rows/count but MUST leave the source CPU bounds intact,
 * including during capacity growth. Opt in only when its material/bind hooks
 * consume matrices/colours, not a synthetic merged bounding volume. Unknown
 * uploaders retain the ordinary bounds-refreshing path. Source visibility and
 * sort keys have already been evaluated before this temporary GPU operation;
 * occlusion-query meshes never use it because Mesh.render can read their box.
 * reuseTransientPrefix additionally requires private gpuMatrices/gpuColors
 * mirrors and exclusive GPU writes through the uploader. A successful merged
 * upload then restores its unchanged lead by shrinking the active count.
 */
const sceneBatchers=new WeakMap();
const stockRenderSorted=RenderingGroup._RenderSorted,stockMeshRender=Mesh.prototype.render,stockSubMeshRender=SubMesh.prototype.render;

// RF and LK preload into one scene. Installing a wrapper per profession made
// both wrappers fail their layout guard, silently disabling all merging. Own
// the render hook once and route each registered batch to its original uploader.
export function createNativeQuadBatcher({scene,upload,uploadTransient=null,reuseTransientPrefix=false}){
  if(typeof upload!=='function')throw new TypeError('Native quad batch upload callback required');
  if(uploadTransient!==null&&typeof uploadTransient!=='function')throw new TypeError('Invalid native quad transient uploader');
  let shared=sceneBatchers.get(scene);
  if(!shared){
    const owners=new Set(),registrations=new WeakMap();
    const batcher=createSceneQuadBatcher({scene,
      hasTransientUploader:batch=>typeof registrations.get(batch.mesh)?.uploadTransient==='function',
      upload:(batch,data,transient)=>{const owner=registrations.get(batch.mesh);
        if(transient){owner.uploadTransient(batch,data);return owner.reuseTransientPrefix;}
        owner.upload(batch,data);return false;}});
    shared={owners,registrations,batcher};sceneBatchers.set(scene,shared);
  }
  const owner={upload,uploadTransient,reuseTransientPrefix:reuseTransientPrefix===true,meshes:new Set()};shared.owners.add(owner);let disposed=false;
  return {
    register(batch){
      if(disposed||!shared.batcher.register(batch))return false;
      shared.registrations.get(batch.mesh)?.meshes.delete(batch.mesh);
      shared.registrations.set(batch.mesh,owner);owner.meshes.add(batch.mesh);return true;
    },
    beginFrame(){if(!disposed)shared.batcher.beginFrame();},
    // Queue statistics are scene totals. Report them once so the profession
    // aggregator does not count the same draws and merge time twice.
    performance(){return !disposed&&shared.owners.values().next().value===owner?shared.batcher.performance():
      {inputDraws:0,outputDraws:0,mergedDraws:0,sortPassesSaved:0,mergeMs:0,fallbacks:0,fallbackReason:null};},
    dispose(){
      if(disposed)return;disposed=true;
      shared.batcher.beginFrame();
      for(const mesh of owner.meshes){shared.batcher.unregister(mesh);shared.registrations.delete(mesh);}
      owner.meshes.clear();shared.owners.delete(owner);
      if(!shared.owners.size){shared.batcher.dispose();sceneBatchers.delete(scene);}
    },
  };
}

function createSceneQuadBatcher({scene,upload,hasTransientUploader}){
  if(typeof upload!=='function')throw new TypeError('Native quad batch upload callback required');
  const registered=new WeakMap(),scratch=new WeakMap(),installed=new Map();
  let disposed=false;
  const stats={inputDraws:0,outputDraws:0,mergedDraws:0,sortPassesSaved:0,mergeMs:0,fallbacks:0,fallbackReason:null};
  const reject=reason=>{stats.fallbacks++;stats.fallbackReason=reason;};

  function candidate(subMesh){
    const mesh=subMesh.getMesh(),batch=registered.get(mesh);
    if(!batch||mesh.material!==batch.material||subMesh.getMaterial()!==batch.material)return null;
    const split=batch.split&&mesh.subMeshes===batch.split;
    if(split){
      if(batch.single?.[0]!==batch.split[0]||batch.split.length!==batch.passCount||
        !batch.split.includes(subMesh)||!subMesh.IsGlobal||subMesh.render!==stockSubMeshRender)return null;
    }else if(subMesh!==mesh.subMeshes?.[0])return null;
    if(!nativeSequenceRenderOrder(mesh)||!canonicalQuad(mesh,split?batch.passCount:1)||
      !mesh.getWorldMatrix().isIdentity()||mesh.skeleton||mesh.morphTargetManager||
      mesh.visibility!==1||mesh.renderOutline||mesh.renderOverlay||mesh._edgesRenderer?.isEnabled||
      batch.material.needDepthPrePass||!Number.isInteger(batch.count)||batch.count<=0||
      !(batch.matrices instanceof Float32Array)||!(batch.colors instanceof Float32Array)||
      batch.matrices.length<batch.count*16||batch.colors.length<batch.count*4)return null;
    return batch;
  }

  function releaseWorkspace(workspace){
    for(const array of [workspace.original,workspace.sorted,workspace.compact]){
      if(array.length>8192)array.length=0;
      else for(let i=0;i<array.length;i++)array[i]=undefined;
    }
    // Clear every batch reference without throwing away ordinary-size backing
    // storage. Keep no active-work cap: unusually large idle arenas are dropped.
    let retained=0;
    for(const run of workspace.runs){
      retained+=run.batches.length;
      for(let i=0;i<run.batches.length;i++)run.batches[i]=undefined;
      run.count=0;run.data=null;run.prefixCount=0;run.matrixBuffer=null;run.colorBuffer=null;
    }
    if(retained>8192)workspace.runs.length=0;
    workspace.runCount=0;
    for(let i=0;i<workspace.changed.length;i++){workspace.changed[i]=undefined;workspace.transient[i]=false;}
    if(workspace.changed.length>8192){workspace.changed.length=0;workspace.transient.length=0;}
    workspace.changedCount=0;workspace.inUse=false;
  }
  const newWorkspace=()=>({original:[],sorted:[],compact:[],runs:[],runCount:0,changed:[],transient:[],changedCount:0,inUse:false});
  function preserveSourceBounds(batch){
    const mesh=batch.mesh;
    return hasTransientUploader(batch)&&mesh.alwaysSelectAsActiveMesh&&mesh.render===stockMeshRender&&
      mesh.subMeshes[0].render===stockSubMeshRender&&
      (!mesh._occlusionDataStorage||mesh._occlusionDataStorage.occlusionType===0);
  }
  function restore(state){
    const transaction=state.transaction;if(!transaction)return;
    state.transaction=null;
    const {queue,original,workspace}=transaction;
    for(let i=0;i<original.length;i++)queue.data[i]=original[i];
    queue.length=original.length;
    // Restore all leads even if one upload fails; leave a real GPU upload
    // failure visible to the caller after restoring the queue and other leads.
    let failure;
    for(let i=0;i<workspace.changedCount;i++)try{
      const run=workspace.changed[i],batch=run.batches[0];
      if(!run.prefixCount||!restorePrefix(run,batch))upload(batch,batch,workspace.transient[i]);
    }catch(error){failure??=error;}
    releaseWorkspace(workspace);if(failure)throw failure;
  }

  function prepare(state){
    const group=state.group,queue=group._transparentSubMeshes;
    if(disposed||!queue?.length||state.renderDepth>1||state.customTransparent||!state.renderTransparent)return;
    const started=performance.now(),input=queue.length;
    stats.inputDraws+=input;stats.outputDraws+=input;
    // This adapter deliberately fails open on an unverified Babylon layout or
    // a render path with per-submesh clipping/order-independent transparency.
    if(Engine.Version!=='9.29.0'||group.render!==state.wrapper||
      state.render!==RenderingGroup.prototype.render||
      state.transparent!==RenderingGroup.prototype._renderTransparentSorted||
      group._renderTransparent!==state.transparentWrapper||RenderingGroup._RenderSorted!==stockRenderSorted||
      group._transparentSortCompareFn!==compareNativeTransparentSubMeshes||
      !Array.isArray(queue.data)||!Number.isInteger(queue.length)||queue.length>queue.data.length||
      scene.useOrderIndependentTransparency||scene._activeMeshesFrozenButKeepClipping||
      scene.getEngine().snapshotRendering){reject('unsupported-render-layout');return;}
    // Sharing a registered material is necessary, but not sufficient, for a
    // merge. Check that cheap condition while validating the queue, before
    // copying it or duplicating Babylon's distance preprocessing and sort.
    // Other meshes remain barriers in the full planner below. Invalid or
    // incompatible registered quads may produce a false positive here; they
    // must still pass candidate() and the consecutive-draw checks.
    let firstBatch=null,materials=null,possiblePair=false;
    for(let i=0;i<input;i++){
      const subMesh=queue.data[i];
      if(!subMesh||typeof subMesh.getMesh!=='function'||typeof subMesh.getBoundingInfo!=='function'||typeof subMesh.getMaterial!=='function'){
        reject('unsupported-submesh-layout');return;
      }
      if(possiblePair)continue;
      const batch=registered.get(subMesh.getMesh());
      if(!batch)continue;
      if(!firstBatch)firstBatch=batch;
      else if(batch.material===firstBatch.material||materials?.has(batch.material))possiblePair=true;
      else (materials??=new Set()).add(batch.material);
    }
    if(!possiblePair){stats.mergeMs+=performance.now()-started;return;}
    // Keep the queue backup private until finally restores it. Nested work
    // borrows fresh storage rather than overwriting the outer render's backup.
    const workspace=state.workspace.inUse?newWorkspace():state.workspace;
    workspace.inUse=true;
    try{
    const {original,sorted,compact}=workspace;
    original.length=input;sorted.length=input;let compactCount=0;
    for(let i=0;i<input;i++)original[i]=sorted[i]=queue.data[i];
    const camera=scene.activeCamera?.globalPosition??Vector3.Zero();
    for(const subMesh of sorted){
      subMesh._alphaIndex=subMesh.getMesh().alphaIndex;
      subMesh._distanceToCamera=Vector3.Distance(subMesh.getBoundingInfo().boundingSphere.centerWorld,camera);
    }
    sorted.sort(compareNativeTransparentSubMeshes);
    let leadBatch=null,leadSubMesh=null,run=null,leadPasses=0,runStart=0;
    for(let i=0;i<=input;i++){
      const subMesh=sorted[i],batch=i<input?candidate(subMesh):null;
      if(batch&&leadBatch&&batch.material===leadBatch.material&&subMesh._alphaIndex===leadSubMesh._alphaIndex&&
        batch.mesh.sideOrientation===leadBatch.mesh.sideOrientation&&
        batch.mesh.overrideMaterialSideOrientation===leadBatch.mesh.overrideMaterialSideOrientation){
        run.batches[run.count++]=batch;
        if(batch===leadBatch)leadPasses++;
      }else{
        // Each run overwrites its lead's GPU rows until the camera finishes.
        // A split plane can lead only when *all* its passes land in that run.
        // Otherwise replay the original submeshes, including the intervening
        // followers. A split follower never lends its buffer to this run.
        if(run&&run.count>1&&leadPasses!==leadBatch.mesh.subMeshes.length){
          for(let j=runStart+1;j<i;j++)compact[compactCount++]=sorted[j];
          run.count=1;
        }
        if(i===input)break;
        runStart=i;leadPasses=1;
        compact[compactCount++]=subMesh;leadBatch=batch;leadSubMesh=batch?subMesh:null;run=null;
        if(batch){
          const slot=workspace.runCount++;
          run=workspace.runs[slot]??(workspace.runs[slot]={batches:[],count:0,data:null,prefixCount:0,matrixBuffer:null,colorBuffer:null});
          run.count=1;run.batches[0]=batch;
        }
      }
    }
    compact.length=compactCount;
    let mergeCount=0;
    // Build all merged buffers before changing any queue/GPU buffer. Reuse
    // run records and active-prefix copies; TypedArray.subarray would allocate
    // two new view objects for every source draw on every render/camera.
    for(let i=0;i<workspace.runCount;i++){
      const run=workspace.runs[i];if(run.count<2)continue;mergeCount++;
      const batch=run.batches[0];let count=0;
      for(let j=0;j<run.count;j++)count+=run.batches[j].count;
      let data=scratch.get(batch);
      if(!data||data.capacity<count){
        const capacity=2**Math.ceil(Math.log2(count));
        data={capacity,matrices:new Float32Array(capacity*16),colors:new Float32Array(capacity*4),count};
        scratch.set(batch,data);
      }
      let offset=0;
      for(let j=0;j<run.count;j++){
        const source=run.batches[j],matrixCount=source.count*16,colorCount=source.count*4;
        copyQuadPrefix(source.matrices,data.matrices,offset*16,matrixCount);
        copyQuadPrefix(source.colors,data.colors,offset*4,colorCount);
        offset+=source.count;
      }
      data.count=count;run.data=data;
    }
    if(!mergeCount){stats.mergeMs+=performance.now()-started;return;}
    state.transaction={queue,original,workspace};
    try{
      for(let i=0;i<workspace.runCount;i++){
        const run=workspace.runs[i];if(run.count<2)continue;
        const batch=run.batches[0],iChanged=workspace.changedCount++,transient=preserveSourceBounds(batch);
        workspace.changed[iChanged]=run;workspace.transient[iChanged]=transient;
        const count=batch.count;
        // Arm this only after both GPU uploads succeed. A partially updated
        // lead must always take the full restore path in the catch block.
        if(upload(batch,run.data,transient)){
          run.prefixCount=count;
          run.matrixBuffer=batch.mesh._thinInstanceDataStorage?.matrixBuffer;
          run.colorBuffer=batch.mesh._userThinInstanceBuffersStorage?.vertexBuffers?.fxColor;
        }
      }
      for(let i=0;i<compact.length;i++)queue.data[i]=compact[i];queue.length=compact.length;
      stats.outputDraws-=input-compact.length;stats.mergedDraws+=input-compact.length;
    }catch(error){
      restore(state);reject('merge-upload-failed');
    }finally{stats.mergeMs+=performance.now()-started;}
    }finally{if(state.transaction?.workspace!==workspace)releaseWorkspace(workspace);}
  }

  function install(group){
    if(disposed||installed.has(group))return;
    const state={group,render:group.render,transparent:group._renderTransparent,before:group.onBeforeTransparentRendering,transaction:null,workspace:newWorkspace(),renderDepth:0};
    state.wrapper=function(...args){
      const nested=state.renderDepth++>0,custom=state.customTransparent,transparent=state.renderTransparent;
      state.customTransparent=Boolean(args[8]);state.renderTransparent=args[7]!==false;
      try{return state.render.apply(this,args);}
      finally{
        state.renderDepth--;
        try{if(!nested)restore(state);}
        finally{state.customTransparent=custom;state.renderTransparent=transparent;}
      }
    };
    // prepare already computed the same camera distances and sorted the full
    // queue before compacting consecutive compatible native quads. Their lead
    // retains the first sequence's order; uploads cannot change any ordinary
    // mesh's sort key. Avoid Babylon 9.29's second copy/distance pass/sort only
    // for that successful transaction. Keep its original material/draw loop,
    // including ordinary transparent depth prepasses. Unknown paths fall back.
    state.transparentWrapper=function(queue){
      if(state.renderDepth>1||!state.transaction||queue!==state.transaction.queue||
        RenderingGroup._RenderSorted!==stockRenderSorted||
        this._transparentSortCompareFn!==compareNativeTransparentSubMeshes)
        return state.transparent.call(this,queue);
      stats.sortPassesSaved++;
      // Stock uses a private sorted slice after a merge (queue has spare
      // capacity). A draw observer can alter the public queue; it must not
      // alter the remaining draws in this already prepared snapshot.
      const sortedArray=state.transaction.workspace.compact;
      const drawScene=sortedArray[0].getMesh().getScene(),disableDepthPrePass=this.disableDepthPrePass;
      for(let i=0;i<sortedArray.length;i++){
        const subMesh=sortedArray[i];
        if(drawScene._activeMeshesFrozenButKeepClipping&&!subMesh.isInFrustum(drawScene._frustumPlanes))continue;
        const material=subMesh.getMaterial();
        if(material&&material.needDepthPrePass&&!disableDepthPrePass){
          const engine=material.getScene().getEngine();
          engine.setColorWrite(false);engine.setAlphaMode(0);subMesh.render(false);engine.setColorWrite(true);
        }
        const lines=drawFormationLines(sortedArray,i);
        if(lines){i+=lines-1;stats.outputDraws-=lines-1;}
        else subMesh.render(true);
      }
    };
    state.beforeWrapper=function(){state.before?.call(this);prepare(state);};
    group.render=state.wrapper;group._renderTransparent=state.transparentWrapper;group.onBeforeTransparentRendering=state.beforeWrapper;installed.set(group,state);
  }
  const observer=scene.onBeforeRenderingGroupObservable.add(info=>{
    if(info.renderingGroupId===0&&info.renderingManager===scene.renderingManager)
      install(info.renderingManager.getRenderingGroup(0));
  });
  return {
    register(batch){
      if(!canonicalQuad(batch?.mesh)||batch.mesh.material!==batch.material)return false;
      registered.set(batch.mesh,batch);return true;
    },
    unregister(mesh){registered.delete(mesh);},
    beginFrame(){
      for(const state of installed.values())restore(state);
      Object.assign(stats,{inputDraws:0,outputDraws:0,mergedDraws:0,sortPassesSaved:0,mergeMs:0,fallbacks:0,fallbackReason:null});
    },
    performance(){return {...stats};},
    dispose(){
      if(disposed)return;disposed=true;scene.onBeforeRenderingGroupObservable.remove(observer);
      for(const state of installed.values()){
        restore(state);
        if(state.group.render===state.wrapper)state.group.render=state.render;
        if(state.group._renderTransparent===state.transparentWrapper)state.group._renderTransparent=state.transparent;
        if(state.group.onBeforeTransparentRendering===state.beforeWrapper)state.group.onBeforeTransparentRendering=state.before;
      }
      installed.clear();
    },
  };
}
