import test from 'node:test';
import assert from 'node:assert/strict';
import {rememberProfessionSampler,createParticleBoneOrigin} from '../../apps/web/particle-bone-origin.mjs';

const frame={},owner={id:'p'},effect={id:1,x:7};
function original(){
  let calls=0;
  const samplers={effectBoneSampler(e,a,name,options){
    assert.deepEqual(options,{nativeMissingFramePosition:true});
    calls++;
    if(name==='throw')throw Error('failed');
    if(name==='null')return null;
    return name==='missing'?[0,0,0]:[e.x,a.y??0,-0];
  }};
  rememberProfessionSampler(samplers);
  return {samplers,origin:createParticleBoneOrigin(samplers),count:()=>calls};
}

test('reuse consecutive native carrier queries, never across an update or a display interpolation',()=>{
  const {origin,count}=original(),actor={...owner,y:2},carrier={...effect};
  const read=(state=frame,e=carrier,a=actor,name='Dummy01')=>origin.read(state,e,a,name);
  origin.begin(frame);
  const first=read();
  assert.deepEqual(first,[7,2,-0]);assert.strictEqual(read(),first);assert.equal(count(),1);
  assert.notStrictEqual(read(frame,{...carrier}),first);
  read(frame,carrier,{...actor});
  read();read(frame,carrier,actor,'Dummy02');
  assert.equal(count(),5);
  origin.end();
  carrier.x=8;actor.y=10;
  origin.begin(frame);assert.deepEqual(read(),[8,10,-0]);assert.equal(count(),6);
  const display={actors:[actor]};
  actor.y=10.5;origin.begin(display);
  assert.deepEqual(read(display),[8,10.5,-0]);assert.equal(count(),7);
  read(frame);read(frame);assert.equal(count(),9);
  origin.end();read();read();assert.equal(count(),11);
});

test('missing frame, no pose and exceptions preserve distinct outputs',()=>{
  const {origin,count}=original();
  const at=name=>origin.read(frame,effect,owner,name);
  origin.begin(frame);
  assert.deepEqual(at('missing'),[0,0,0]);assert.deepEqual(at('missing'),[0,0,0]);
  assert.equal(at('null'),null);assert.equal(at('null'),null);assert.equal(count(),2);
  try{assert.throws(()=>at('throw'),/failed/);}finally{origin.end();}
  origin.begin(frame);at('null');assert.equal(count(),4);origin.end();
});

test('unregistered and replaced samplers retain their original callback semantics',()=>{
  const {samplers,origin,count}=original();
  assert.equal(createParticleBoneOrigin({...samplers}),null);
  const read=()=>origin.read(frame,effect,owner,'Dummy01');
  origin.begin(frame);read();read();assert.equal(count(),1);
  const stock=samplers.effectBoneSampler;
  let alt=0;
  samplers.effectBoneSampler=function(){assert.equal(this,samplers);return [++alt,0,0];};
  assert.equal(createParticleBoneOrigin(samplers),null);
  assert.deepEqual(read(),[1,0,0]);assert.deepEqual(read(),[2,0,0]);
  samplers.effectBoneSampler=stock;
  read();assert.equal(count(),2);origin.end();
});
