import {Engine,Mesh} from '@babylonjs/core';

const stockRender=Mesh.prototype.render;

// The CPU mirrors, instance count and source bounds are always current. Delay
// only the two GPU writes. If the transparent queue packs this plane, the
// merged upload supersedes the lead and no follower is drawn. A later camera,
// a skipped merge or an ordinary direct draw can still need the source rows.
function writeQuadBuffers(batch){
  const mesh=batch.mesh;
  mesh.thinInstanceBufferUpdated('matrix');
  mesh.thinInstancePartialBufferUpdate('fxColor',mesh.thinInstanceCount,0);
  batch.pendingRows=false;
}

export function submitQuadBuffers(batch,defer){
  const mesh=batch.mesh;
  if(defer&&Engine.Version==='9.29.0'&&mesh.render===stockRender&&batch.passCount===1&&
     mesh.material===batch.material&&mesh.alwaysSelectAsActiveMesh&&!mesh.getScene().getEngine().snapshotRendering){
    if(!batch.uploadObserver){
      // Allocate on first use only. Mesh disposal clears the observable.
      batch.uploadObserver=mesh.onBeforeRenderObservable.add(()=>{
        if(batch.pendingRows)writeQuadBuffers(batch);
      },-1,true);
    }
    batch.pendingRows=true;
    return;
  }
  // Transient merges and restores use this path. Clear the pending marker
  // only after both buffers are committed so a failed write cannot hide work.
  writeQuadBuffers(batch);
}
