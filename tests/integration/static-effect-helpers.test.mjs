import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createNativeSamplers,mergeEffectIndexes} from '../../packages/combat-assets/index.mjs';
import {compactPoseDocument,compactPoseDocumentSlab} from '../../packages/combat-assets/compact-pose.mjs';

// Compare the opt-in web sampler and the full-pose adapter. This tests host
// parity with the current implementation, not native collision fidelity.
const configuredRoot=process.env.WEBPVP_CHARACTER_ASSETS??process.env.WEB_PVP_ASSET_ROOT;
const root=resolve(configuredRoot??resolve(import.meta.dirname,'../../artifacts'));
const actor={id:'a',facing:1};
const cases=[
  ['de','ATT_Stardust_Shower_M03_Small','DamageEffect_ATT_Stardust_Shower_Ball_Small_Explosion'],
  ['mm','Mesh_Star_Fall_Explode','DAMAGE_EFFECT_Star_Fall_Explode'],
  ['de','ATT_Stardust_Shower_M01','DamageEffect_ATT_Stardust_Shower_Ball'],
];
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const characterPose={schemaVersion:1,frames:[],helpers:[],clips:[]};
function pair(t,pose,target){
  const effectIndex=mergeEffectIndexes({templates:{}},{templates:{[t.name]:t}});
  const options={characterPose,effectIndex,effectPoses:{[t.poseData]:pose},profile:{target}};
  return [createNativeSamplers(options),createNativeSamplers({...options,staticEffectHelpers:true})];
}
function entity(t,name){
  const currentAnchor={position:[-0,3,-2],rotation:[27,-160,51],facing:-1};
  return {name,mainEffectName:t.name,definition:{},damage:{MAIN_EFFECT_NAME:t.name},currentAnchor,animationTime:.017,elapsed:.017};
}
function sample([full,fast],e){
  const shapes=fast.effectSampler(e,actor),dummy=fast.effectBoneSampler(e,actor,'Dummy01');
  assert.deepStrictEqual(shapes,full.effectSampler(e,actor));
  assert.deepStrictEqual(dummy,full.effectBoneSampler(e,actor,'Dummy01'));
  return {shapes,dummy};
}
function check(t,pose,target,name){
  const adapters=pair(t,pose,target),[full,fast]=adapters,e=entity(t,name);
  const prior=sample(adapters,e),saved=structuredClone(prior);
  assert.deepStrictEqual(prior.shapes.map(h=>h.kind),name.includes('Star_Fall')?['sphere','line']:['sphere']);
  for(const age of [0,.01,.016,.033333333,.06666666666666667,.499,.5,.51,.69,.7,1.25,12345]){
    for(const sign of [-1,1]){
      e.animationTime=e.meshLifetimeElapsed=e.elapsed=age;
      e.definition={SCALE_X:sign*.731,SCALE_Y:0,SCALE_Z:1.375};
      e.currentAnchor.position=[age*sign,sign*Number.MIN_VALUE,sign*0];
      e.currentAnchor.rotation=[age*13.25,sign*180,91.75];
      sample(adapters,e);
    }
  }
  if(t.name==='ATT_Stardust_Shower_M01'){
    Object.assign(e,{skillId:29021,sourceAddStardustMesh:{version:1,lifeTime:Math.fround(.61),velocityX:Math.fround(73.75)}});
    sample(adapters,e);
  }
  // Exercise exact cancellation, including source line ends, shear and -0.
  const channel=pose.clips[0].tracks.find(t=>t.frame_name==='ATTACK_SPHERE1').translation;
  const offset=channel.stride?channel.values:channel.values[0];
  e.sourcePhantomSword=true;
  e.currentAnchor.matrix=[1,0,-0,0,0,1,0,0,0,0,1,0,-offset[0],-offset[1],-offset[2],1];
  const {shapes}=sample(adapters,e);
  assert.deepStrictEqual(shapes[0].center,[0,0,0]);
  e.currentAnchor.matrix=[-0,4,5,0,2,0,-3,0,3,9,-1,0,-0,-0,-0,1];
  const next=sample(adapters,e);
  assert.deepStrictEqual(next.dummy,[0,0,0]);
  next.shapes[0].center[0]=777;next.shapes[0].source.helper='bad';next.dummy[0]=123;
  sample(adapters,e);
  assert.deepStrictEqual(prior,saved);
  assert.equal(fast.effectSamplingStats().evaluations,0);
  assert.equal(fast.effectPoseStorageStats().buffersCreated,0);
  assert.ok(full.effectSamplingStats().evaluations>0);
  for(const bone of ['Dummy01','ATTACK_SPHERE1','missing']){
    for(const bindPose of [false,true]){
      assert.deepStrictEqual(fast.effectBoneMatrixSampler(e,actor,bone,{bindPose}),full.effectBoneMatrixSampler(e,actor,bone,{bindPose}));
      assert.deepStrictEqual(fast.effectBoneSampler(e,actor,bone,{bindPose,nativeMissingFramePosition:true}),full.effectBoneSampler(e,actor,bone,{bindPose,nativeMissingFramePosition:true}));
    }
  }
  assert.ok(fast.effectSamplingStats().evaluations>0);
}
const formats=[['json',p=>p],['compact',compactPoseDocument],['slab',compactPoseDocumentSlab]];
for(const [folder,key,name] of cases)for(const [format,pack] of formats)test(format+' static pose parity for '+key,t=>{
  const base=resolve(root,folder),index=resolve(base,'fx/index.json');
  if(!existsSync(index))return t.skip('local ADD visual index unavailable');
  const template=read(index).templates[key];
  assert.ok(template?.poseData);
  if(!existsSync(resolve(base,template.poseData)))return t.skip('local ADD effect pose unavailable');
  const raw=read(resolve(base,template.poseData)),pose=pack(structuredClone(raw)),target={unitType:9,unitClass:folder==='mm'?123:126};
  if(format!=='json'){
    const {translation,rotation}=pose.clips[0].tracks[0];
    assert.ok(translation.values instanceof Float64Array&&translation.times instanceof Float64Array);
    assert.equal(translation.stride,3);assert.equal(rotation.stride,4);
    assert.equal(translation.values.buffer===rotation.times.buffer,format==='slab');
  }
  check(template,pose,target,name);
  // Runtime inputs must drop to the stock sampler without pinning a stale
  // cached world. Normal inputs must still work after the fallback.
  for(const mutate of [
    e=>{e.currentAnchor.position[0]=Number.MAX_VALUE;},
    e=>{e.sourcePhantomSword=true;e.currentAnchor.matrix=Array(16).fill(Number.POSITIVE_INFINITY);},
    e=>{e.sourceArcStartMesh=true;e.sourceArcPose={animationName:'Normal',animationTime:.05,animationLoop:true,
      presentationTransition:{enabled:true,durationSeconds:.3,elapsedSeconds:.01,fromTime:.02,fromSpeed:1,fromName:'Normal'}};},
  ]){
    const adapters=pair(template,pose,target),e=entity(template,name);
    sample(adapters,e);mutate(e);sample(adapters,e);
    assert.ok(adapters[1].effectSamplingStats().evaluations>0);
    sample(adapters,entity(template,name));
  }
  for(const mutate of [
    p=>{p.clips[0].tracks[0].unknownInterpolation=true;},
    p=>{p.helpers[0].extraOffset=[1,2,3];},
    p=>{p.clips[0].tracks.find(t=>t.frame_name==='Dummy01').translation.values[0][1]=2;},
    p=>{p.clips[0].tracks.find(t=>t.frame_name==='ATTACK_SPHERE1').scale.values[0][0]=2;},
    p=>{p.clips[0].tracks.find(t=>t.frame_name==='Scene_Root').rotation.values[0][0]=.3;},
    p=>{p.frames.push(structuredClone(p.frames[0]));},
    p=>{p.clips[0].tracks[0].rotation.unknownField=1;},
  ]){
    const copy=structuredClone(raw);mutate(copy);
    const adapters=pair(template,pack(copy),target),e=entity(template,name);
    sample(adapters,e);
    assert.ok(adapters[1].effectSamplingStats().evaluations>0||adapters[0].effectSamplingStats().evaluations===0);
  }
  // A missing tick rate must still pass the stock staticClip check, even
  // if an already-registered document stops being constant after setup.
  {
    const noRate={...template,animationMissingTickRate:true};
    const copy=structuredClone(raw),translation=copy.clips[0].tracks.find(t=>t.frame_name==='ATTACK_SPHERE1').translation;
    if(translation.times.length===1){
      translation.times.push(.02);translation.values.push([...translation.values[0]]);
    }
    const adapters=pair(noRate,pack(copy),target),e=entity(noRate,name);
    assert.ok(sample(adapters,e).shapes.length>0);
    assert.equal(adapters[1].effectSamplingStats().evaluations,0);
    if(translation.stride)translation.values[translation.stride]+=.01;
    else translation.values[1][0]+=.01;
    assert.deepStrictEqual(sample(adapters,e),{shapes:[],dummy:null});
    const initiallyDynamic=pair(noRate,copy,target);
    assert.deepStrictEqual(sample(initiallyDynamic,e),{shapes:[],dummy:null});
  }
  if(folder==='de'){
    for(const [full,fast] of [pair(template,pose,target)]){
      const e=entity(template,name);e.animationTime=NaN;
      for(const adapter of [full,fast])assert.throws(()=>adapter.effectSampler(e,actor),/Invalid native clip clock/);
    }
  }
});
