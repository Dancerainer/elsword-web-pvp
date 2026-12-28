/** A native alpha object is a CParticleEventSequence, not an individual mesh
 * child or a template containing unrelated emitters. Fixed V5 ObjectChainSort
 * orders its layer and emitter distance; OnFrameRenderMesh_Draw then retains
 * particle-list, DrawCount and material-child order inside that sequence.
 */
import {nativeSequenceDistance} from './native-sequence-distance-v92.mjs';
const sequences=new WeakMap();
const renewedBirths=new WeakMap();
const splitPasses=new WeakMap(),meshPassOrder=new WeakMap();
export function orderNativeMeshPass(subMesh,pass,orders){
  if(pass)splitPasses.set(subMesh,pass);
  meshPassOrder.set(subMesh,orders);
}
const quadPassOrder=new WeakMap(),sharedQuadPasses=new WeakSet();
// Split planes and packed planes can alternate in the same texture pool.
// Tie-break by the logical slot the original whole-pass queue would use.
export function orderNativeQuadPass(subMesh,pass,slot,shared=false){
  if(shared)sharedQuadPasses.add(subMesh);
  if(pass)splitPasses.set(subMesh,pass);
  quadPassOrder.set(subMesh,slot);
}
// Array.sort consumes only the sign. Keep every numeric result small, not
// just the distance branch; a tagged floating result can allocate in V8.
// Preserve the original failure for unsupported BigInt comparator results.
const comparisonSign=value=>typeof value==='number'?(value<0?-1:value>0?1:0):value;

/** Reusing a private mesh must not move its new cast ahead of intervening
 * ordinary transparent objects when distances tie. Keep Babylon identities
 * intact and borrow the same scene sequence used by newly constructed Nodes. */
export function renewNativeTransparentBirthOrder(mesh){
  renewedBirths.set(mesh,mesh.getScene().getUniqueId());
}

export function nativeParticleTextureEventId(particle){
  let id=null;
  for(const event of particle.channels.get('Texture')??[]){
    if(particle.age<event.start)break;
    id=event.nativeTextureId;
  }
  return id;
}

/** PT_3D_PLANE walks the native std::map<int,Texture*> in ascending ID,
 * collects particles in list order, then repeats that entire group's DVB.
 * A reused texture file at two IDs still represents two distinct groups. */
export function nativeQuadTextureDrawGroups(rows){
  const textures=new Map();
  for(const row of rows){
    const id=Number(row.textureId);
    if(!Number.isInteger(id))throw Error('Invalid native particle texture id');
    if(!textures.has(id))textures.set(id,[]);
    textures.get(id).push(row);
  }
  const draws=[];
  for(const [textureId,particles] of [...textures].sort((a,b)=>a[0]-b[0])){
    const count=particles.reduce((max,row)=>Math.max(max,row.drawCount),0);
    for(let draw=0;draw<count;draw++)draws.push({textureId,draw,rows:particles.filter(row=>draw<row.drawCount)});
  }
  return draws;
}

export function setNativeSequenceRenderOrder(meshes,{emitterId,position,cameraPosition,particleOrder=0,drawOrder=0}){
  setNativeSequenceRenderOrderFields(meshes,emitterId,position,cameraPosition,particleOrder,drawOrder);
}

function updateSequence(mesh,emitterId,distance,particleOrder,drawOrder,childOrder){
  let sequence=sequences.get(mesh);
  if(!sequence){sequence={};sequences.set(mesh,sequence);}
  sequence.emitterId=emitterId;sequence.distance=distance;sequence.particleOrder=particleOrder;
  sequence.drawOrder=drawOrder;sequence.childOrder=childOrder;
}

// Private hot render callers already own these scalar values. Avoid an
// options object per draw and a temporary one-element array for every quad.
export function setNativeSequenceRenderOrderFields(meshes,emitterId,position,cameraPosition,particleOrder=0,drawOrder=0,childOffset=0){
  const distance=nativeSequenceDistance(position,cameraPosition);
  for(let childOrder=0;childOrder<meshes.length;childOrder++){
    updateSequence(meshes[childOrder],emitterId,distance,particleOrder,drawOrder,childOrder+childOffset);
  }
}
export function setNativeSequenceMeshOrder(mesh,emitterId,position,cameraPosition,particleOrder=0,drawOrder=0){
  updateSequence(mesh,emitterId,nativeSequenceDistance(position,cameraPosition),particleOrder,drawOrder,0);
}

export function nativeSequenceRenderOrder(mesh){return sequences.get(mesh);}

// Separate professions can reuse both IDs. Only a tie on *all* keys
// preceding drawOrder can interleave two particles' passes. Split those
// instances into independently sorted draws of the same geometry, without
// creating another material, pose or mesh on the battle tick.
function splitDraws(view){
  if(!(view.repeatCount>1)||view.splitDraws)return;
  const mesh=view.repeatMesh,source=mesh.subMeshes[0];
  mesh.overridenInstanceCount=0;
  view.splitDraws=[];
  for(let i=1;i<view.repeatCount;i++){
    const pass=source.clone(mesh);
    splitPasses.set(pass,i);
    view.splitDraws.push(pass);
  }
}

// A multi-pass model can have a separate palette for every DrawCount
// copy. A first-pass collision must restore child ordering in all copies.
function unpackParts(view,copies){
  if(!view.parts)return;
  view.parts.setPacked(false);
  if(copies)for(let i=1;i<copies.length;i++)copies[i].parts?.setPacked(false);
}

export function preserveTiedMeshPasses(view,particleId,earlierPlans,copies){
  for(let i=0;i<earlierPlans.length;i++){
    const siblings=earlierPlans[i].liveMeshes?.get(particleId),other=siblings?.[0];
    if(!other||!(view.repeatCount>1||other.repeatCount>1||view.parts||other.parts)||
       !other.root.isEnabled(false)&&!other.pendingRing)continue;
    const a=view.meshes[0],b=other.meshes[0];
    if(a.alphaIndex!==b.alphaIndex)continue;
    const left=sequences.get(a),right=sequences.get(b);
    if(!right||left.emitterId!==right.emitterId||left.distance!==right.distance)continue;
    // Equal keys also interleave by childOrder. Keep the original children
    // active for the rest of this birth, even if the distance later changes.
    unpackParts(view,copies);
    unpackParts(other,siblings);
    splitDraws(view);
    splitDraws(other);
  }
}

export function releaseTiedMeshPasses(view){
  for(const pass of view.splitDraws)pass.dispose();
  view.splitDraws=null;
}

export function compareNativeTransparentSubMeshes(a,b){
  const layer=a._alphaIndex-b._alphaIndex;if(layer)return comparisonSign(layer);
  const ma=a.getMesh(),mb=b.getMesh(),sa=sequences.get(ma),sb=sequences.get(mb);
  const distance=(sb?.distance??b._distanceToCamera)-(sa?.distance??a._distanceToCamera);
  // Array.sort consumes a tagged result. Returning each fractional distance
  // boxes a new HeapNumber in this hot comparator (twice for merged queues).
  // Only its sign participates in ordering; keep ties/NaN on the old path.
  if(distance)return distance<0?-1:1;
  if(sa&&sb){
    const delta=sa.emitterId-sb.emitterId||sa.particleOrder-sb.particleOrder||
      (splitPasses.get(a)??sa.drawOrder)-(splitPasses.get(b)??sb.drawOrder)||
      sa.childOrder-sb.childOrder||(a.index??0)-(b.index??0);
    if(delta)return comparisonSign(delta);
    // Full ties previously relied on stable queue order. Independently
    // prepared copies interleave across professions and the view pool is
    // LIFO, so the lead mesh alone cannot identify a later pass's slot.
    const aSlots=meshPassOrder.get(a),bSlots=meshPassOrder.get(b);
    if(aSlots||bSlots){
      const aOrder=aSlots?aSlots[splitPasses.get(a)??0]:ma.uniqueId;
      const bOrder=bSlots?bSlots[splitPasses.get(b)??0]:mb.uniqueId;
      return comparisonSign(aOrder-bOrder);
    }
    if(!sharedQuadPasses.has(a)&&!sharedQuadPasses.has(b))return comparisonSign(delta);
    const left=quadPassOrder.get(a),right=quadPassOrder.get(b);
    return left==null||right==null?comparisonSign(delta):comparisonSign(left-right);
  }
  // Equal-distance ordinary world/actor objects retain a stable unit identity.
  // Keep a sequence contiguous even if another object's center is identical.
  if(Boolean(sa)!==Boolean(sb))return sa?-1:1;
  return comparisonSign((renewedBirths.get(ma)??ma.uniqueId??0)-(renewedBirths.get(mb)??mb.uniqueId??0)||(a.index??0)-(b.index??0));
}
