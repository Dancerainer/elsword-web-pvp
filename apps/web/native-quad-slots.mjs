import {Engine} from '@babylonjs/core';
import {orderNativeQuadPass} from './native-sequence-render-order.mjs';

// A source plane can draw the same texture group several times. Reserve the
// original pass count and every instance row, but store one plane per emitter.
// Separate texture groups, variable declarations and other profiles keep the
// ordinary per-pass layout. All physical planes own independent GPU buffers.
function repeatCapacity(t){
  const count=t.fields.DrawCount;
  // Short independent hit packets (including ADD_DamageImpact02_Ring)
  // can outnumber the prewarm emitter budget. Keep their full original
  // plane capacity so packed repeats can absorb overlapping emitters.
  if(!Number.isSafeInteger(t.fields.NumParticles)||t.fields.NumParticles<=1||
    !Number.isSafeInteger(count)||count<2||count>8||t.untexturedPlane||
    Object.keys(t.textures??{}).length!==1||!Array.isArray(t.events)||t.events.filter(e=>e.property==='Texture').length!==1)return 1;
  return count;
}

// Preserve the original order of reservation across concurrently prepared
// professions, including interleaved calls to scheduleRenderPreparation.
let ordinal=0;
export function createQuadSlots({scene,share,create}){
  const pools=new Map(),shared=[];
  let capacity=0,frame=0;
  function poolFor(template,path){
    const key=template.name+'|'+path;
    let pool=pools.get(key);
    if(!pool){
      const width=share&&Engine.Version==='9.29.0'&&!scene.useOrderIndependentTransparency&&
        !scene._activeMeshesFrozen&&!scene.getEngine().snapshotRendering&&!scene._renderingManager?.maintainStateBetweenFrames?
          repeatCapacity(template):1;
      pool={template,path,width,orders:[],planes:[],frame:-1,used:0,logical:0};
      pools.set(key,pool);
    }
    return pool;
  }
  function reserve(pool,logical){
    while(pool.orders.length<=logical)pool.orders.push(++ordinal);
  }
  function plane(pool,index,preparing){
    if(pool.planes[index])return pool.planes[index];
    const b=create(pool.template,pool.path,index,preparing,pool.width);
    pool.planes.push(b);
    capacity+=pool.width;
    b.passCount=1;
    const mesh=b.mesh;
    if(pool.width===1){
      orderNativeQuadPass(mesh.subMeshes[0],0,pool.orders[index]);
    }else{
      // Global submeshes share the physical bounds, geometry and instance
      // rows. Keep separate draw wrappers, including for context recovery.
      const source=mesh.subMeshes[0];
      if(mesh.subMeshes.length!==1||!source.IsGlobal)throw Error('Expected a private single-face quad');
      b.single=mesh.subMeshes;
      mesh.subMeshes=[source];
      for(let i=1;i<pool.width;i++)source.clone(mesh);
      b.split=mesh.subMeshes;
      mesh.subMeshes=b.single;
      shared.push(b);
    }
    return b;
  }
  // Babylon releases only submeshes attached at disposal. Its scene disposal
  // notification precedes the mesh pass, so reattach all the owned wrappers.
  if(share)scene.onDisposeObservable.addOnce(()=>{
    for(const b of shared)if(!b.mesh.isDisposed())b.mesh.subMeshes=b.split;
    shared.length=0;
  });
  return {
    get capacity(){return capacity;},
    beginFrame(){frame++;},
    prepare(template,path,slot){
      const pool=poolFor(template,path);
      reserve(pool,slot);
      return plane(pool,Math.floor(slot/pool.width),true);
    },
    splitCount(sequence,group){
      const first=group.rows[0];
      if(!share||sequence.groups.length!==1||group.drawCount<=1)return 1;
      const pool=poolFor(first.p.template,first.path);
      if(pool.width!==group.drawCount)return 1;
      for(const row of group.rows)if(row.drawCount!==pool.width||row.path!==first.path||row.p.template!==pool.template)return 1;
      return pool.width;
    },
    acquire(template,path,passes){
      const pool=poolFor(template,path);
      if(pool.frame!==frame){pool.frame=frame;pool.used=pool.logical=0;}
      reserve(pool,pool.logical+passes-1);
      const b=plane(pool,pool.used++,false);
      if(b.split){
        b.passCount=passes;
        b.mesh.subMeshes=b.single;
        for(let i=0;i<passes;i++)orderNativeQuadPass(b.split[i],i,pool.orders[pool.logical+i],true);
      }
      pool.logical+=passes;
      return b;
    },
  };
}
