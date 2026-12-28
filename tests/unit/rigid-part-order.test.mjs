import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareNativeTransparentSubMeshes, preserveTiedMeshPasses, releaseTiedMeshPasses,
  setNativeSequenceRenderOrderFields,
} from '../../apps/web/native-sequence-render-order.mjs';

// A glTF root precedes the drawable children. Use the production order keys
// and sorter with just the SubMesh lifetime methods used by splitDraws.
function view(name,{parts=false,repeat=1,layer=15,emitter=3,id=7,position=[300,400,0],
  enabled=true,pendingRing=false,registered=true}={}){
  const meshes=[{alphaIndex:layer,subMeshes:[]}];
  const v={id,meshes,pendingRing,root:{isEnabled:()=>enabled}};
  if(parts)v.parts={packed:true,setPacked(value){this.packed=value;}};
  for(let child=1;child<=(parts?2:1);child++){
    const mesh={alphaIndex:layer,subMeshes:[]};
    function append(){
      const pass=mesh.subMeshes.length;
      const sub={_alphaIndex:layer,getMesh:()=>mesh,label:name+child+'.'+pass,
        clone:append,dispose(){mesh.subMeshes.splice(mesh.subMeshes.indexOf(this),1);}};
      mesh.subMeshes.push(sub);return sub;
    }
    append();meshes.push(mesh);
  }
  if(repeat>1){
    v.repeatCount=repeat;v.repeatMesh=meshes[1];v.repeatMesh.overridenInstanceCount=repeat;
  }
  // effects-view checks ties on the first physical draw of each particle.
  if(registered)setNativeSequenceRenderOrderFields(meshes,emitter,position,[0,0,0],id,0);
  return v;
}
const plan=v=>({liveMeshes:new Map([[v.id,[v]]])});
const preserve=(v,...earlier)=>preserveTiedMeshPasses(v,v.id,earlier.map(plan));
const order=(...views)=>views.flatMap(v=>v.meshes.flatMap(mesh=>mesh.subMeshes))
  .sort(compareNativeTransparentSubMeshes).map(sub=>sub.label);

test('single-pass compound views unpack on either side of a tied ordinary mesh',()=>{
  for(const firstPacked of [true,false]){
    const a=view('a',{parts:firstPacked}),b=view('b',{parts:!firstPacked});
    preserve(b,a);
    assert.equal((a.parts??b.parts).packed,false);
    assert.deepEqual(order(a,b),['a1.0','b1.0',firstPacked?'a2.0':'b2.0']);
  }
});

test('equal camera distance at different positions unpacks both views and interleaves child order',()=>{
  const a=view('a',{parts:true}),b=view('b',{parts:true,position:[0,500,0]});
  preserve(b,a);
  assert.equal(a.parts.packed,false);assert.equal(b.parts.packed,false);
  assert.deepEqual(order(a,b),['a1.0','b1.0','a2.0','b2.0']);
});

test('a different layer, distance, emitter or particle leaves both views packed',()=>{
  for(const change of [{layer:14},{position:[300,400,.1]},{emitter:4},{id:8}]){
    const a=view('a',{parts:true}),b=view('b',{parts:true,...change});
    preserve(b,a);
    assert.equal(a.parts.packed,true);assert.equal(b.parts.packed,true);
  }
});

test('all earlier professions must be checked, including a pending, temporarily disabled layer',()=>{
  const a=view('a',{parts:true}),b=view('b',{repeat:3,enabled:false,pendingRing:true}),c=view('c',{parts:true});
  preserve(c,a,b);
  assert.equal(a.parts.packed,false);assert.equal(c.parts.packed,false);
  assert.equal(b.repeatMesh.overridenInstanceCount,0);assert.equal(b.splitDraws.length,2);
  assert.deepEqual(order(a,b,c),['a1.0','b1.0','c1.0','a2.0','c2.0','b1.1','b1.2']);
  preserve(c,a,b);
  assert.equal(b.repeatMesh.subMeshes.length,3);
  releaseTiedMeshPasses(b);
  assert.equal(b.repeatMesh.subMeshes.length,1);
});

test('hidden and unregistered earlier views do not cause spurious fallback',()=>{
  const hidden=view('h',{parts:true,enabled:false}),unknown=view('u',{parts:true,registered:false});
  const current=view('c',{parts:true});
  preserveTiedMeshPasses(current,current.id,[{},plan(hidden),plan(unknown)]);
  assert.equal(hidden.parts.packed,true);assert.equal(unknown.parts.packed,true);assert.equal(current.parts.packed,true);
});

test('a later repeated mesh still splits when it ties an earlier packed view',()=>{
  const a=view('a',{parts:true}),b=view('b',{repeat:2});
  preserve(b,a);
  assert.equal(a.parts.packed,false);assert.equal(b.repeatMesh.overridenInstanceCount,0);
  assert.deepEqual(order(a,b),['a1.0','b1.0','a2.0','b1.1']);
});

test('interleaved multi-pass palettes unpack all copies on both sides',()=>{
  const make=name=>Array.from({length:3},()=>view(name,{parts:true}));
  const a=make('a'),b=make('b');
  preserveTiedMeshPasses(b[0],7,[{liveMeshes:new Map([[7,a]])}],b);
  for(const v of [...a,...b])assert.equal(v.parts.packed,false);
});
