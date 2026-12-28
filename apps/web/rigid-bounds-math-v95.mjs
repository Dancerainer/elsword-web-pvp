import {BoundingBox,Engine,Mesh,Vector3} from '@babylonjs/core';

const stockUpdate=BoundingBox.prototype._update;
const installed=new WeakSet();

// Exact Babylon 9.29 BoundingBox._update arithmetic. Keep all eight source
// corners and their original order, including projective reciprocal/multiply,
// strict min/max comparisons, signed zero and the world-matrix alias. This is
// per-box opt-in, not a change to scene culling or engine prototypes.
export function updateRigidBoundingBoxV95(world){
 const min=this.minimumWorld,max=this.maximumWorld,directions=this.directions,
  vectors=this.vectors,output=this.vectorsWorld,m=world.m;
 if(!world.isIdentity()){
  let lx=Number.MAX_VALUE,ly=Number.MAX_VALUE,lz=Number.MAX_VALUE,
   hx=-Number.MAX_VALUE,hy=-Number.MAX_VALUE,hz=-Number.MAX_VALUE;
  for(let i=0;i<8;i++){
   const source=vectors[i],target=output[i],x=source._x,y=source._y,z=source._z;
   const rx=x*m[0]+y*m[4]+z*m[8]+m[12],ry=x*m[1]+y*m[5]+z*m[9]+m[13],rz=x*m[2]+y*m[6]+z*m[10]+m[14],
    rw=1/(x*m[3]+y*m[7]+z*m[11]+m[15]);
   const a=rx*rw,b=ry*rw,c=rz*rw;
   target._x=a;target._y=b;target._z=c;target._isDirty=true;
   if(a<lx)lx=a;if(b<ly)ly=b;if(c<lz)lz=c;
   if(a>hx)hx=a;if(b>hy)hy=b;if(c>hz)hz=c;
  }
  min._x=lx;min._y=ly;min._z=lz;min._isDirty=true;
  max._x=hx;max._y=hy;max._z=hz;max._isDirty=true;
  const extent=this.extendSizeWorld,center=this.centerWorld;
  extent._x=(hx-lx)*.5;extent._y=(hy-ly)*.5;extent._z=(hz-lz)*.5;extent._isDirty=true;
  center._x=(hx+lx)*.5;center._y=(hy+ly)*.5;center._z=(hz+lz)*.5;center._isDirty=true;
 }else{
  min.copyFrom(this.minimum);max.copyFrom(this.maximum);
  for(let i=0;i<8;i++)output[i].copyFrom(vectors[i]);
  this.extendSizeWorld.copyFrom(this.extendSize);this.centerWorld.copyFrom(this.center);
 }
 for(let i=0;i<3;i++){
  const target=directions[i],offset=i*4;
  target._x=m[offset];target._y=m[offset+1];target._z=m[offset+2];target._isDirty=true;
 }
 this._worldMatrix=world;
}

function ordinaryVector(value){return Object.getPrototypeOf(value??{})===Vector3.prototype;}
function installBox(box){
 if(installed.has(box))return true;
 if(Object.getPrototypeOf(box??{})!==BoundingBox.prototype||box._update!==stockUpdate||
   box.vectors.length!==8||box.vectorsWorld.length!==8||box.directions.length!==3||
   ![...box.vectors,...box.vectorsWorld,...box.directions,box.minimumWorld,box.maximumWorld,
      box.extendSizeWorld,box.centerWorld,box.minimum,box.maximum,box.extendSize,box.center].every(ordinaryVector))return false;
 Object.defineProperty(box,'_update',{configurable:true,writable:true,value:updateRigidBoundingBoxV95});
 installed.add(box);return true;
}

/** Caller owns these immutable-layout, non-pickable rigid effect clones.
 * Skinning, morphs and instances retain their original bounds path. Replacement
 * BoundingInfo objects naturally start with the stock implementation again.
 * All local geometry, culling methods and sphere updates remain unchanged. */
export function installRigidBoundsMathV95(mesh){
 if(Engine.Version!=='9.29.0'||mesh.isPickable||mesh.skeleton||mesh.morphTargetManager||
   mesh.bakedVertexAnimationManager||mesh.hasThinInstances||mesh.instances?.length||!mesh.geometry)return false;
 return installMeshBoxes(mesh);
}

// A character's pose or skinning may change the local bounds. Keep the
// engine's complete reconstruction, skeleton and picking paths. Only the
// final projection of the eight current corners is shared with rigid FX.
// The caller owns the character and its separate native outline clone.
export function installCharacterBoundsMath(mesh){
 if(Engine.Version!=='9.29.0'||Object.getPrototypeOf(mesh)!==Mesh.prototype||
    mesh.morphTargetManager||mesh.bakedVertexAnimationManager||mesh.hasThinInstances||
    mesh.instances?.length||!mesh.geometry||mesh._masterMesh)return false;
 return installMeshBoxes(mesh);
}

function installMeshBoxes(mesh){
 const info=mesh.getBoundingInfo();
 if(!installBox(info.boundingBox))return false;
 for(const sub of mesh.subMeshes??[]){const box=sub.getBoundingInfo()?.boundingBox;if(box&&box!==info.boundingBox)installBox(box);}
 return true;
}
