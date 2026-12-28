import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshBuilder,NullEngine,Scene} from '@babylonjs/core';
import {createQuadSlots} from '../../apps/web/native-quad-slots.mjs';
import {compareNativeTransparentSubMeshes,setNativeSequenceMeshOrder} from '../../apps/web/native-sequence-render-order.mjs';

const plane={name:'spark',fields:{DrawCount:2,NumParticles:8},textures:{a:{file:'a'}},events:[{property:'Texture'}]};
function fixture(t){
  const engine=new NullEngine(),scene=new Scene(engine);
  t.after(()=>{if(!scene.isDisposed)scene.dispose();engine.dispose();});
  const make=(name,share=true)=>createQuadSlots({scene,share,
    create:(_t,_path,index)=>({mesh:MeshBuilder.CreatePlane(name+index,{},scene)})});
  return {scene,make};
}

test('a packed emitter consumes one logical slot, preserving pass ties from concurrent preparation',t=>{
  const {make}=fixture(t);
  const a=make('a'),b=make('b');
  // The first emitters will pack. The next two passes must retain the
  // reservation order of slots 1 and 2 even though they now use plane 1.
  for(const [slot,first,second] of [[0,a,b],[1,b,a],[2,a,b],[3,b,a]]){
    first.prepare(plane,'a',slot);second.prepare(plane,'a',slot);
  }
  for(const pool of [a,b]){pool.beginFrame();pool.acquire(plane,'a',1);}
  const queue=[];
  for(const pool of [a,b]){
    const batch=pool.acquire(plane,'a',2);
    batch.mesh.subMeshes=batch.split;
    setNativeSequenceMeshOrder(batch.mesh,2,[0,0,0],[0,0,10]);
    queue.push(...batch.mesh.subMeshes);
    assert.equal(pool.capacity,4);
  }
  queue.reverse().sort(compareNativeTransparentSubMeshes);
  assert.deepEqual(queue.map(s=>s.getMesh().name),['b1','a1','a1','b1']);
});

test('different texture groups, override counts and non-ADD views retain independent passes',t=>{
  const {make}=fixture(t);
  const shared=make('add');
  const row={p:{template:plane},path:'a',drawCount:2};
  const group={rows:[row,row],drawCount:2};
  const sequence={groups:[group]};
  assert.equal(shared.splitCount(sequence,group),2);
  assert.equal(shared.splitCount({groups:[group,group]},group),1);
  assert.equal(shared.splitCount(sequence,{...group,rows:[row,{...row,drawCount:1}]}),1);
  assert.equal(shared.splitCount(sequence,{...group,rows:[row,{...row,path:'b'}]}),1);
  for(const [i,changes] of [{untexturedPlane:true},{fields:{DrawCount:{random:[1,2]}}},
    {events:[...plane.events,...plane.events]},{textures:{...plane.textures,b:{file:'b'}}},{}].entries()){
    const pool=make('test'+i,i!==4),data={...plane,...changes};
    assert.notEqual(pool.prepare(data,'a',0),pool.prepare(data,'a',1));
    assert.equal(pool.capacity,2);
  }
});

test('parked global submeshes are released with the single active pass at scene disposal',t=>{
  const {scene,make}=fixture(t),pool=make('a'),batch=pool.prepare(plane,'a',0);
  assert.equal(pool.prepare(plane,'a',1),batch);
  assert.equal(batch.mesh.subMeshes.length,1);
  const cleanups=batch.split.map(pass=>t.mock.method(pass,'dispose'));
  scene.dispose();
  for(const cleanup of cleanups)assert.equal(cleanup.mock.callCount(),1);
});
test('four overlapping single-particle hits can borrow all original packed slots',t=>{
  const {make}=fixture(t),pool=make('ring');
  const ring={...plane,name:'ADD_DamageImpact02_Ring',fields:{DrawCount:2,NumParticles:1}};
  const slots=Array.from({length:4},(_,i)=>pool.prepare(ring,'a',i));
  assert.equal(new Set(slots).size,4);
  pool.beginFrame();
  for(const b of slots)assert.equal(pool.acquire(ring,'a',1),b);
  assert.equal(pool.capacity,4);
});
