import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {NullEngine,Scene} from '@babylonjs/core';
import {GLTFFileLoader,GLTFLoaderAnimationStartMode} from '@babylonjs/loaders/glTF/index.js';
import {compactCharacterGlb} from '../../apps/web/character-glb-storage.mjs';

const assets=characterAssets;
const file=id=>resolve(assets,id,id+'-runtime.glb');
const options=id=>({skip:skipModelTest(id)});

async function fixture(t,id){
  const engine=new NullEngine(),scene=new Scene(engine);
  scene.useRightHandedSystem=true;
  t.after(()=>{scene.dispose();engine.dispose();});
  // Keep the entire original file backing every view. Limit animation
  // decoding to one real clip, retaining all geometry and embedded PNGs.
  const bytes=readFileSync(file(id)),length=bytes.readUInt32LE(12),start=28+length;
  const json=JSON.parse(bytes.subarray(20,20+length));
  json.animations=json.animations.slice(0,1);
  const loader=new GLTFFileLoader();
  loader.animationStartMode=GLTFLoaderAnimationStartMode.NONE;
  const container=await loader.loadAssetContainerAsync(scene,{json,bin:{
    byteLength:bytes.length-start,
    readAsync:async(offset,count)=>new Uint8Array(bytes.buffer,bytes.byteOffset+start+offset,count),
  }},'/assets/'+id+'/',undefined,id+'-runtime.glb');
  const buffers=container.geometries.map(g=>[...new Set(Object.values(g.getVertexBuffers()).map(v=>v.getWrapperBuffer()))]);
  const textures=[...new Set(container.textures.map(t=>t.getInternalTexture()))];
  const slots=[...new Set(buffers.flat())].map(b=>[b,'_data']);
  for(const obj of [...container.textures,...textures])slots.push([obj,'_buffer']);
  const rows=slots.map(([obj,key])=>({obj,key,data:obj[key]}));
  assert.ok(textures.length&&buffers.length&&rows.every(({data})=>data instanceof Uint8Array&&data.buffer===bytes.buffer));
  return {engine,container,buffers,textures,rows,original:bytes.buffer};
}

for(const id of ['mm','lp','de','rf','vc','bm','lk','rs','is','gm','bh','ca']){
  test(id+' runtime GLB releases the file backing while keeping vertex and texture rebuild inputs',options(id),async t=>{
    const {engine,container,buffers,textures,rows,original}=await fixture(t,id);
    const decoded=()=>container.geometries.flatMap(g=>Object.values(g.getVertexBuffers())
      .map(v=>v.getFloatData(g.getTotalVertices(),true)));
    const attributes=decoded();
    const vertex=t.mock.method(engine,'createVertexBuffer'),texture=t.mock.method(engine,'createTexture');
    assert.ok(compactCharacterGlb(container)===container);
    assert.equal(vertex.mock.callCount()+texture.mock.callCount(),0);
    const replacements=new Map(),stores=new Set();
    for(const {obj,key,data} of rows){
      const copy=obj[key];
      assert.ok(copy instanceof Uint8Array&&copy.buffer!==original);
      assert.equal(Buffer.compare(copy,data),0);
      if(replacements.has(data))assert.ok(replacements.get(data)===copy);
      replacements.set(data,copy);stores.add(copy.buffer);
    }
    const size=[...stores].reduce((s,b)=>s+b.byteLength,0);
    assert.ok(size<original.byteLength/2);
    t.diagnostic(original.byteLength+' bytes of GLB storage -> '+size+' bytes held by vertex and texture views');
    compactCharacterGlb(container);
    assert.ok(rows.every(({obj,key,data})=>obj[key]===replacements.get(data)));
    assert.deepEqual(decoded(),attributes);

    // Exercise Babylon's own restore methods, observing inputs at the final
    // NullEngine upload boundary. No GPU or browser reset is simulated.
    for(const geometry of container.geometries)geometry._rebuild();
    assert.equal(vertex.mock.callCount(),buffers.flat().length);
    for(const [i,b] of buffers.flat().entries())assert.ok(vertex.mock.calls[i].arguments[0]===b.getData());
    for(const internal of textures)internal._rebuild();
    assert.equal(texture.mock.callCount(),textures.length);
    for(const [i,internal] of textures.entries()){
      const args=texture.mock.calls[i].arguments;
      assert.equal(args[0],internal.url);
      assert.ok(args[7]===internal._buffer);
    }
    await new Promise(done=>setTimeout(done,0));
    assert.ok(textures.every(internal=>internal.isReady));
    assert.deepEqual(decoded(),attributes);
    container.dispose();
  });
}

test('distinct wrappers sharing an identical or overlapping GLB span preserve the same byte aliases',options('mm'),async t=>{
  const {container,original}=await fixture(t,'mm');
  const {position,normal,uv}=container.geometries[0].getVertexBuffers();
  const [a,b,c]=[position,normal,uv].map(v=>v.getWrapperBuffer());
  assert.ok(a!==b&&b!==c&&a!==c);
  const offset=a._data.byteLength-4;
  b._data=a._data;
  c._data=new Uint8Array(original,a._data.byteOffset+offset,c._data.byteLength);
  const previous=c._data;
  compactCharacterGlb(container);
  assert.ok(a._data.buffer!==original&&a._data===b._data);
  assert.ok(c._data.buffer===a._data.buffer);
  assert.equal(c._data.byteOffset-a._data.byteOffset,offset);
  assert.equal(Buffer.compare(c._data,previous),0);
  container.dispose();
});

test('active tracks, external resources, dynamic buffers and external mesh owners leave all original views intact',options('mm'),async t=>{
  const {container,buffers,rows}=await fixture(t,'mm');
  const unchanged=()=>{
    assert.ok(compactCharacterGlb(container)===container);
    assert.ok(rows.every(({obj,key,data})=>obj[key]===data));
  };
  // A partial response, a mismatched declared size or another binary
  // format must remain untouched. Corrupt only our local in-memory copy.
  const header=new DataView(rows[0].data.buffer);
  for(const field of [0,4,8,12,16,20+header.getUint32(12,true),24+header.getUint32(12,true)]){
    const before=header.getUint32(field,true);
    header.setUint32(field,0xffffffff,true);
    try{unchanged();}finally{header.setUint32(field,before,true);}
  }
  const group=container.animationGroups[0];
  group.start(true);assert.ok(group.isStarted);unchanged();group.stop();
  const texture=container.textures[0],url=texture.url;
  texture.url='external.png';unchanged();texture.url=url;
  const buffer=buffers[0][0];
  assert.equal(buffer.isUpdatable(),false);
  buffer._updatable=true;unchanged();buffer._updatable=false;
  const external=container.meshes.find(m=>m.geometry).clone('outside',null,true);
  unchanged();external.dispose();
  const slot=rows.at(-1);
  Object.defineProperty(slot.obj,slot.key,{writable:false});
  try{unchanged();}finally{Object.defineProperty(slot.obj,slot.key,{writable:true});}
  container.dispose();
});
