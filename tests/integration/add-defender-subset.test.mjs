import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createNativeSamplers} from '../../packages/combat-assets/index.mjs';
import {composeCharacterPose} from '../../packages/combat-assets/shared-character.mjs';
import {compactPoseDocumentSlab} from '../../packages/combat-assets/compact-pose.mjs';
import {poseAssetWorkerMainV94} from '../../apps/web/pose-asset-worker-v94.mjs';
import {compose,createPoseLibrary,createPoseSubsetSampleBuffer} from '../../tools/assets/character/sample_pose.mjs';

// Compare the Web sampler with its full-hierarchy counterpart. These results
// are adapter parity evidence, not an original-client collision oracle.
const map={lines:[{lineId:0,start:[-100,5,-100],end:[100,55,100]},{lineId:1,start:[0,0,0],end:[100,0,0]}]};
const actor=()=>({id:'a',x:3,y:40,z:-0,facing:1,lineId:0,animationName:'move',animationTime:.1,animationLoop:false});
const sampler=(characterPose,compactDefenders,onUnsupported)=>createNativeSamplers({
  characterPose,compactDefenders,map,onUnsupported,effectIndex:{templates:{}},effectPoses:{},profile:{target:{}},
});
const body='COLLISION_SPHERE2_body',hand='ATTACK_SPHERE1_hand',head='collision_sphere1_head';
function fixture(){
  const frame=(name,parent,x)=>({name,parent,nativeRowMatrix:compose([x,0,0],[1,1,1],[0,0,0,1])});
  const track=(frame_name,x)=>({frame_name,translation:{times:[0,.5,1],values:[[x,0,0],[x,5,-9],[x*3,0,0]]},
    rotation:{times:[0,1],values:[[0,0,0,1],[0,1,0,0]]},scale:{times:[0,1],values:[[1,1,1],[2,4,5]]}});
  return {schemaVersion:1,frames:[frame(head,2,1),frame('Bip01',null,0),frame(body,1,3),frame(hand,1,5)],
    helpers:[{name:body,nativeStoredBoundingRadius:4,geometryBoundingSphereCandidate:{radius:99}},
      {name:hand,nativeStoredBoundingRadius:1},{name:head,geometryBoundingSphereCandidate:{radius:9}},
      {name:body,nativeStoredBoundingRadius:0,geometryBoundingSphereCandidate:{radius:7}},
      {name:body,nativeStoredBoundingRadius:2}],
    clips:[{name:'move',durationSeconds:1,tracks:[track('Bip01',2),track(body,3),track(hand,5)]},
      {name:'prev',durationSeconds:1,tracks:[track('Bip01',-1),track(head,10)]},{name:'bind',durationSeconds:1,tracks:[]}]};
}

test('defender subsets keep helper order, evidence and independent results for every live pose',()=>{
  const pose=fixture(),s=sampler(pose,true),full=sampler(pose,false),a=actor();
  const check=()=>{
    const expected=full.defenderSampler(a),shapes=s.defenderSampler(a);
    assert.deepEqual(shapes,expected);
    assert.deepEqual(shapes.map(h=>h.source.helper),[body,head,body]);
    assert.equal(shapes[0].radius,2*shapes[2].radius);
    const repeat=s.defenderSampler(a);
    assert.deepEqual(repeat,expected);
    shapes[0].source.helper='edited';shapes[0].center.fill(3);shapes[1].radius=0;shapes.pop();
    assert.deepEqual(repeat,expected);assert.deepEqual(s.defenderSampler(a),expected);
    return repeat;
  };
  const start=check(),retained=structuredClone(start);
  for(const change of [{x:8},{y:-40},{z:9},{facing:-1},{lineId:1},{consumeRootTranslation:false},
    {animationTime:.8},{animationName:'prev'},{animationLoop:true,animationTime:1.1},
    ...[.4,.7,0].map(elapsedSeconds=>({presentationTransition:{elapsedSeconds,durationSeconds:1,enabled:true,
      fromName:'move',fromSpeed:1,fromTime:.2,fromLoop:false,fromWeight:elapsedSeconds?1:0,
      retainedPose:{animationName:'bind',animationTime:0,animationLoop:false}}}))]){
    Object.assign(a,change);check();
  }
  assert.deepEqual(start,retained);
  assert.equal(s.actorSamplingStats().buffers,1);
  const attack=s.collisionSampler(a);
  assert.deepEqual(attack,full.collisionSampler(a));assert.equal(attack[0].source.helper,hand);
  assert.equal(s.actorSamplingStats().buffers,2,'an attack requires a complete hierarchy even on a pose hit');
  check();a.x=0;check();assert.deepEqual(s.collisionSampler(a),full.collisionSampler(a));
  assert.equal(s.actorSamplingStats().buffers,2,'full buffer stays in use after promotion');
  a.id='b';check();a.id='a';check();assert.equal(s.actorSamplingStats().buffers,3);
});

test('full and subset samples preserve missing inputs, duplicate frames and errors on unrelated bones',()=>{
  for(const issue of ['unknown','duplicate','empty','unrelated']){
    const pose=fixture(),a=actor();
    if(issue==='unknown')pose.helpers.push({name:'COLLISION_SPHERE9_absent',nativeStoredBoundingRadius:1});
    if(issue==='duplicate')pose.frames.push({...pose.frames[0]});
    if(issue==='empty')pose.helpers=pose.helpers.filter(h=>h.name===hand);
    if(issue==='unrelated')pose.clips[0].tracks[2].rotation.values=[[0,0,0,0],[0,0,0,0]];
    const x=[],y=[],s=sampler(pose,true,n=>x.push(n)),full=sampler(pose,false,n=>y.push(n));
    if(issue==='unrelated'){
      for(const r of [s,full])assert.throws(()=>r.defenderSampler(a),/quaternion/i);
      continue;
    }
    assert.deepEqual(s.defenderSampler(a),full.defenderSampler(a));
    assert.deepEqual(s.collisionSampler(a),full.collisionSampler(a));
    assert.equal(s.actorSamplingStats().buffers,1);
    a.animationName='missing';
    assert.deepEqual(s.defenderSampler(a),[]);assert.deepEqual(full.defenderSampler(a),[]);
    assert.deepEqual(x,y);assert.equal(x.length,1);
  }
});

const configuredRoot=process.env.WEBPVP_CHARACTER_ASSETS??process.env.WEB_PVP_ASSET_ROOT;
const root=resolve(configuredRoot??resolve(import.meta.dirname,'../../artifacts'));
const path=id=>resolve(root,id,'runtime-pose.json');
async function packed(path){
  let result;
  const scope={fetch:async()=>({ok:true,json:async()=>JSON.parse(readFileSync(path,'utf8'))}),
    postMessage(message,transfer){result=structuredClone(message,{transfer});}};
  poseAssetWorkerMainV94(compactPoseDocumentSlab,scope);
  await scope.onmessage({data:{kind:'load',id:1,url:'local',sourceUrl:'test'}});
  assert.equal(result.kind,'result',result.message);return result.document;
}

test('all locally installed LP, MM and DE worker clips match the full sphere sampler before and after an attack',
  {skip:!configuredRoot&&!['lp','mm','de'].every(id=>existsSync(path(id)))},async t=>{
    const lp=await packed(path('lp'));
    for(const id of ['lp','mm','de']){
      const raw=id==='lp'?lp:await packed(path(id));
      if(raw.sharedPose)assert.equal(resolve(root,id,raw.sharedPose),path('lp'));
      const pose=composeCharacterPose(raw,lp),library=createPoseLibrary(pose);
      const bones=library.helpers.map(h=>h.name).filter(n=>/^COLLISION_SPHERE\d+_/i.test(n));
      const subset=createPoseSubsetSampleBuffer(library,bones);
      assert.ok(subset.plan.order.length<pose.frames.length);
      const s=sampler(pose,true),full=sampler(pose,false),a=actor();
      let count=0;
      for(const clip of library.clips.values())for(const fraction of [0,.37,1]){
        a.animationName=clip.name;a.animationTime=fraction*clip.durationSeconds;
        a.facing=count%2?1:-1;a.lineId=(count>>1)%2;
        const expected=full.defenderSampler(a);
        assert.ok(expected.length);
        assert.deepEqual(s.defenderSampler(a),expected);
        assert.deepEqual(s.defenderSampler(a),expected);
        count++;
      }
      assert.equal(s.actorSamplingStats().buffers,1);
      assert.deepEqual(s.collisionSampler(a),full.collisionSampler(a));
      assert.deepEqual(s.defenderSampler(a),full.defenderSampler(a));
      assert.equal(s.actorSamplingStats().buffers,2);
      t.diagnostic(JSON.stringify({id,poses:count,bones:subset.plan.order.length,frames:pose.frames.length}));
    }
  });
