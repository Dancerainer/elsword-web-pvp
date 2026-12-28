/** Exact current-sampler equivalence, not original-client pose acceptance.
 * Small authored fixtures exercise arithmetic/storage/errors independently;
 * real DE rows below are immutable source inputs, with no generated goldens. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createPoseLibrary,createPoseSampleBuffer,createPoseSubsetSampleBuffer,samplePose,samplePoseToRef,samplePoseSubsetToRef,compose,transform,resolveControllerPose} from '../../tools/assets/character/sample_pose.mjs';
import {compactPoseDocument} from '../../packages/combat-assets/compact-pose.mjs';
import {composeCharacterPose} from '../../packages/combat-assets/shared-character.mjs';
import {createNativeSamplers} from '../../packages/combat-assets/index.mjs';
import {actorWorldQuaternion} from '../../packages/combat-assets/line-basis.mjs';
import {ADD_FORMATION_EFFECT_SET,addFormationPersistentMembers,formationBone,createFormationPoseCache} from '../../apps/web/add-formation-effects.mjs';

const configuredRoot=process.env.WEBPVP_CHARACTER_ASSETS??process.env.WEB_PVP_ASSET_ROOT;
const root=resolve(configuredRoot??resolve(import.meta.dirname,'../../artifacts'));
const posePath=id=>resolve(root,id,'runtime-pose.json');
const identity=compose([0,0,0],[1,1,1],[0,0,0,1]);
const channel=(values,times)=>({times,values});
const track=(name,sign=1)=>({frame_name:name,
 translation:channel([[0,-0,1],[2,3,4],[5,6,7],[8,9,10]],[0,.2,.2,1]),
 scale:channel([[1,2,3],[4,5,6]],[0,1]),
 rotation:channel([[0,0,0,2*sign],[0,3*sign,0,sign],[0,-4*sign,0,-sign]],[0,.2,1])});
function document(){return {schemaVersion:1,helpers:[{name:'COLLISION_SPHERE1_body',nativeStoredBoundingRadius:7}],frames:[
 {name:'Bip01_Head',parent:6,nativeRowMatrix:identity},
 {name:'unrelatedChild',parent:5,nativeRowMatrix:compose([2,3,4],[1,2,3],[1,2,3,4])},
 {name:'Bip01',parent:7,nativeRowMatrix:identity},
 {name:'Bip01_Pelvis',parent:2,nativeRowMatrix:compose([7,8,9],[1,1,1],[0,0,0,1])},
 {name:'Bip01_Spine',parent:3,nativeRowMatrix:identity},
 {name:'unrelated',parent:2,nativeRowMatrix:identity},
 {name:'Bip01_Neck',parent:11,nativeRowMatrix:identity},
 {name:'Scene_Root',parent:null,nativeRowMatrix:identity},
 {name:'COLLISION_SPHERE1_body',parent:4,nativeRowMatrix:identity},
 {name:'Weapon01',parent:2,nativeRowMatrix:identity},
 {name:'weaponTip',parent:9,nativeRowMatrix:identity},
 {name:'Bip01_Spine1',parent:4,nativeRowMatrix:identity}],clips:[
 {name:'current',durationSeconds:1,tracks:[track('Bip01'),track('Bip01_Head'),track('Weapon01')]},
 {name:'previous',durationSeconds:1,tracks:[track('Bip01',-1),track('Bip01_Neck'),track('unrelatedChild')]},
 {name:'bind',durationSeconds:1,tracks:[]}]};}

test('attachment subsets preserve exact full-sampler matrices for packed/unpacked tracks, roots and blends',()=>{
 for(const source of [document(),compactPoseDocument(document())]){
  const library=createPoseLibrary(source),full=createPoseSampleBuffer(library);
  for(const names of [['Bip01'],['Bip01_Head'],['Bip01','Bip01_Head','Weapon01']]){
   const subset=createPoseSubsetSampleBuffer(library,names);
   for(const clip of ['current','previous','bind'])for(const time of [-1,0,.1,.2,.37,1,2])
    for(const options of [{},{rootTranslationOverride:[0,null,0]},
     {worldMatrix:compose([1,2,3],[2,3,4],[1,2,3,4])},
     ...['current','previous','bind'].flatMap(name=>[0,.37,1].map(weight=>({
      worldMatrix:compose([17,-23,39],[1.33,1.33,1.33],[0,1,0,1]),rootTranslationOverride:[0,undefined,0],
      transition:{clipName:name,timeSeconds:.63,weight}})))]){
     const expected=samplePose(library,clip,time,options),complete=samplePoseToRef(library,clip,time,full,options);
     const actual=samplePoseSubsetToRef(library,clip,time,subset,options);
     assert.equal(subset.lastSampleWasFull,false,'ordinary supported source rows use the subset loop');
     assert.deepEqual(complete,expected,'the existing complete output contract remains unchanged');
     assert.deepEqual([...actual.keys()],names);
     for(const name of names)assert.deepEqual(actual.get(name),expected.get(name),`${clip}/${time}/${name}`);
    }
  }
 }
});

test('subset plans share only immutable traversal and allocate exactly the required ancestor matrix slots',()=>{
 const library=createPoseLibrary(document()),root=createPoseSubsetSampleBuffer(library,['Bip01']),head=createPoseSubsetSampleBuffer(library,['Bip01_Head']);
 const head2=createPoseSubsetSampleBuffer(library,['Bip01_Head']),union=createPoseSubsetSampleBuffer(library,['Bip01_Head','Bip01','Bip01_Head']);
 assert.equal(root.world.filter(Boolean).length,2);assert.equal(head.world.filter(Boolean).length,7);
 assert.equal(union.world.filter(Boolean).length,7);assert.deepEqual([...union.matrices.keys()],['Bip01_Head','Bip01']);
 assert.equal(head.plan,head2.plan);assert.notEqual(head.world,head2.world);
 const map=samplePoseSubsetToRef(library,'current',.1,head),matrix=map.get('Bip01_Head');
 const retained=structuredClone(map);samplePoseSubsetToRef(library,'current',.1,head2);
 assert.equal(samplePoseSubsetToRef(library,'previous',.9,head),map);assert.equal(map.get('Bip01_Head'),matrix);
 assert.deepEqual(head2.matrices,retained,'another attachment owner never overwrites retained storage');
 samplePoseSubsetToRef(library,'current',.1,head);assert.deepEqual(map,retained,'time can rewind without stale parents');
 assert.equal(createPoseSampleBuffer(library).world.filter(Boolean).length,12);
});

test('subset creation keeps global skeleton validation, duplicate-name fallback and explicit malformed-input failures',()=>{
 for(const parent of [999,-1,.5,undefined]){
  const bad=document();bad.frames[1].parent=parent;
  assert.throws(()=>createPoseSubsetSampleBuffer(createPoseLibrary(bad),['Bip01']),/Invalid skeleton parent/,
   'an unrelated invalid parent is not hidden by a small requested closure');
 }
 const cyclic=document();cyclic.frames[5].parent=1;
 assert.throws(()=>createPoseSubsetSampleBuffer(createPoseLibrary(cyclic),['Bip01']),/Cyclic skeleton/);
 const duplicate=document();duplicate.frames[5].name='Bip01_Head';
 const legacy=createPoseLibrary(duplicate),fallback=createPoseSubsetSampleBuffer(legacy,['Bip01_Head']);
 assert.equal(fallback.plan.referenceOnly,true);
 assert.deepEqual(samplePoseSubsetToRef(legacy,'current',.37,fallback).get('Bip01_Head'),samplePose(legacy,'current',.37).get('Bip01_Head'));
 const library=createPoseLibrary(document()),subset=createPoseSubsetSampleBuffer(library,['Bip01']);
 assert.throws(()=>createPoseSubsetSampleBuffer(library,[]),/Unknown original subset frame/);
 assert.throws(()=>createPoseSubsetSampleBuffer(library,['absent']),/Unknown original subset frame/);
 assert.throws(()=>samplePoseSubsetToRef(library,'current',NaN,subset),/Invalid animation time/);
 assert.throws(()=>samplePoseSubsetToRef(library,'absent',0,subset),/Unknown original animation/);
 assert.throws(()=>samplePoseSubsetToRef(createPoseLibrary(document()),'current',0,subset),/another library/);
 assert.throws(()=>samplePoseSubsetToRef(library,'current',0,subset,{transition:{clipName:'previous',timeSeconds:0,weight:2}}),/Invalid previous animation/);
 assert.throws(()=>samplePoseSubsetToRef(library,'current',0,createPoseSampleBuffer(library)),/Subset pose sample buffer required/);
 assert.throws(()=>samplePoseToRef(library,'current',0,subset),/Subset pose buffer requires subset sampling/);
 const incomplete=document();delete incomplete.clips[0].tracks[0].rotation;
 const broken=createPoseLibrary(incomplete);
 assert.throws(()=>samplePoseSubsetToRef(broken,'current',0,createPoseSubsetSampleBuffer(broken,['Bip01'])),/Incomplete KAC/);
 const unsupported=document();unsupported.unsupportedTracks=['unknown'];assert.throws(()=>createPoseLibrary(unsupported),/unsupported tracks/);
});

test('unrelated malformed current/old tracks and bind rows retain the full sampler failure path',()=>{
 const source=document(),bad=track('unrelatedChild');delete bad.rotation;source.clips[0].tracks.push(bad);
 const library=createPoseLibrary(source),buffer=createPoseSubsetSampleBuffer(library,['Bip01']);
 assert.throws(()=>samplePose(library,'current',0),/Incomplete KAC/);
 assert.throws(()=>samplePoseSubsetToRef(library,'current',0,buffer),/Incomplete KAC/);
 for(const sample of [samplePose,(l,c,t,o)=>samplePoseSubsetToRef(l,c,t,buffer,o)]){
  assert.throws(()=>sample(library,'bind',0,{transition:{clipName:'current',timeSeconds:.2,weight:.5}}),/Incomplete KAC/);
  assert.doesNotThrow(()=>sample(library,'bind',0,{transition:{clipName:'current',timeSeconds:.2,weight:1}}),
   'an unused weight-one old clip retains its original admission');
 }
 const matrix=document();matrix.frames[1].nativeRowMatrix=null;
 const invalid=createPoseLibrary(matrix),subset=createPoseSubsetSampleBuffer(invalid,['Bip01']);
 assert.throws(()=>samplePose(invalid,'bind',0),TypeError);
 assert.throws(()=>samplePoseSubsetToRef(invalid,'bind',0,subset),TypeError);
});

function timeConditionalDocument(){
 const source=document(),bad=track('unrelatedChild');bad.rotation=channel([[0,0,0,1],[0,0,0,0]],[0,1]);
 source.clips[0].tracks.push(bad);return source;
}
test('unsafe-to-safe clip switches retain canonical storage and full time-dependent errors',()=>{
 const library=createPoseLibrary(timeConditionalDocument()),buffer=createPoseSubsetSampleBuffer(library,['Bip01']),map=buffer.matrices;
 for(const [clip,time,full]of [['current',0,true],['previous',.3,false],['current',0,true],['bind',0,false],['current',0,true],['previous',.8,false]]){
  assert.equal(samplePoseSubsetToRef(library,clip,time,buffer),map);
  assert.deepEqual(map.get('Bip01'),samplePose(library,clip,time).get('Bip01'));
  assert.equal(buffer.lastSampleWasFull,full);
 }
 assert.throws(()=>samplePose(library,'current',1),/Invalid quaternion/);
 assert.throws(()=>samplePoseSubsetToRef(library,'current',1,buffer),/Invalid quaternion/);
 for(const magnitude of [1e-323,1e308]){
  const source=document(),extreme=track('unrelatedChild');extreme.rotation=channel([[magnitude,magnitude,magnitude,magnitude],[-magnitude,-magnitude,-magnitude,-magnitude]],[0,1]);source.clips[0].tracks.push(extreme);
  const l=createPoseLibrary(source),b=createPoseSubsetSampleBuffer(l,['Bip01']);
  assert.throws(()=>samplePose(l,'current',.5),/Invalid quaternion/);
  assert.throws(()=>samplePoseSubsetToRef(l,'current',.5,b),/Invalid quaternion/);
 }
 const source=document(),extreme=track('unrelatedChild');extreme.rotation=channel([[0,0,0,1],[0,1,0,0]],[-1e308,1e308]);source.clips[0].tracks.push(extreme);
 const l=createPoseLibrary(source),b=createPoseSubsetSampleBuffer(l,['Bip01']);
 assert.throws(()=>samplePose(l,'current',9e307),/Invalid native quaternion weight/);
 assert.throws(()=>samplePoseSubsetToRef(l,'current',9e307,b),/Invalid native quaternion weight/);
});

const actor=(id='a')=>({id,x:10,y:20,z:30,facing:1,lineId:0,animationName:'current',animationTime:.1,animationLoop:false});
const lineMap={lines:[{lineId:0,start:[-100,5,-100],end:[100,55,100]},{lineId:1,start:[0,0,0],end:[100,0,0]}]};
function referenceBone(library,a,name,map){
 const pose=resolveControllerPose(a,n=>library.clips.get(n)?.durationSeconds,n=>library.clips.get(n)?.nativePlaybackField);
 return samplePose(library,pose.clipName,pose.timeSeconds,{transition:pose.transition,
  rootTranslationOverride:a.consumeRootTranslation===false?null:[0,null,0],worldMatrix:compose([a.x,a.y,a.z],[1,1,1],actorWorldQuaternion(a,map))}).get(name);
}
function samplers(pose=document(),map=lineMap,onUnsupported=()=>{}){
 return createNativeSamplers({compactAttachments:true,characterPose:pose,effectIndex:{templates:{}},effectPoses:{},profile:{target:{}},map,onUnsupported});
}
function anchor(s,a,name='Bip01') {return s.effectAnchorSampler({definition:{BONE_NAME:name,TRACE_MATRIX:1}},a);}

test('default callers keep full pose storage while ADD can opt into attachment and defender subsets',()=>{
 const options={characterPose:document(),effectIndex:{templates:{}},effectPoses:{},profile:{target:{}},map:lineMap};
 const full=createNativeSamplers(options),web=createNativeSamplers({...options,compactDefenders:true,staticEffectHelpers:true});
 const a=actor();
 for(const name of ['Bip01','_HEAD_BONE','Weapon01'])assert.deepEqual(anchor(web,a,name),anchor(full,a,name));
 assert.deepEqual(full.actorAttachmentSamplingStats(),{evaluations:0,reused:0,buffers:0,frameSlots:0});
 assert.equal(full.actorSamplingStats().buffers,1);
 assert.equal(web.actorAttachmentSamplingStats().buffers,3);
 assert.equal(web.actorSamplingStats().buffers,0);
 for(const change of [{},{animationTime:.2},{animationName:'previous',facing:-1,lineId:1},
  {presentationTransition:{enabled:true,durationSeconds:1,elapsedSeconds:.4,fromName:'current',fromTime:.1,fromSpeed:1,fromLoop:false}},
  {animationName:'current',animationTime:.1,presentationTransition:null,facing:1,lineId:0}]){
  Object.assign(a,change);
  assert.deepEqual(web.defenderSampler(a),full.defenderSampler(a));
  assert.deepEqual(anchor(web,a,'Bip01'),anchor(full,a,'Bip01'));
 }
 assert.deepEqual(web.collisionSampler(a),full.collisionSampler(a));
 assert.deepEqual(web.defenderSampler(a),full.defenderSampler(a));
 assert.equal(full.actorSamplingStats().buffers,1);
 assert.equal(web.actorSamplingStats().buffers,2);
 a.presentationTransition={enabled:true,durationSeconds:1,elapsedSeconds:.4,fromName:'previous',fromTime:.1,fromLoop:false};
 for(const s of [web,full])assert.throws(()=>s.defenderSampler(a),/Invalid native animation transition/);
});

test('only attachments use subset buffers, with exact yaw/root/blend/rewind keys and isolated actor/bone slots',()=>{
 const pose=document(),s=samplers(pose),library=createPoseLibrary(pose),a=actor(),saved=[];
 const check=name=>{const result=anchor(s,a,name),bone=name==='_HEAD_BONE'?'Bip01_Head':name,expected=referenceBone(library,a,bone,lineMap);
  assert.deepEqual(result.matrix,expected);assert.deepEqual(result.position,transform(expected,[0,0,0]).map((v,i)=>v+(name==='_HEAD_BONE'&&i===1?70:0)));
  saved.push({result,copy:structuredClone(result)});return result;};
 check('Bip01');assert.deepEqual(s.actorAttachmentSamplingStats(),{evaluations:1,reused:1,buffers:1,frameSlots:2});
 check('_HEAD_BONE');assert.equal(s.actorAttachmentSamplingStats().frameSlots,9);
 assert.deepEqual(s.actorSamplingStats(),{evaluations:0,reused:0,buffers:0},'an attachment never forces the complete character sampler');
 const mutations=[a=>a.x=400,a=>a.y=-20,a=>a.z=500,a=>a.facing=-1,a=>a.animationTime=.8,a=>a.animationTime=.1,
  a=>a.lineId=1,a=>a.consumeRootTranslation=false,a=>a.animationName='previous',
  a=>a.presentationTransition={enabled:true,durationSeconds:1,elapsedSeconds:.3,fromName:'current',fromTime:.1,fromSpeed:1,fromLoop:false},
  a=>a.presentationTransition.elapsedSeconds=.7,
  a=>a.presentationTransition={enabled:true,durationSeconds:1,elapsedSeconds:0,fromName:'current',fromTime:0,fromSpeed:1,fromLoop:false,fromWeight:0,
   retainedPose:{animationName:'bind',animationTime:0,animationLoop:false}}];
 for(const mutate of mutations){mutate(a);check('Bip01');check('_HEAD_BONE');}
 const temporary={...a,x:900,presentationTransition:null};assert.deepEqual(anchor(s,temporary).matrix,referenceBone(library,temporary,'Bip01',lineMap));
 check('Bip01');const b={...actor('b'),x:800};assert.deepEqual(anchor(s,b).matrix,referenceBone(library,b,'Bip01',lineMap));
 assert.equal(s.actorAttachmentSamplingStats().buffers,3,'two independent named buffers for a, one for b');
 s.defenderSampler(a);assert.equal(s.actorSamplingStats().buffers,1);assert.equal(s.actorSamplingStats().evaluations,1);
 const prior=s.actorAttachmentSamplingStats().evaluations;check('Bip01');assert.equal(s.actorAttachmentSamplingStats().evaluations,prior,
  'a complete collision sample does not replace attachment storage');
 for(const {result,copy}of saved)assert.deepEqual(result,copy,'returned anchor/matrix never borrows a later sample');
});

test('missing bones and unsupported weapon slots retain their original null/note path',()=>{
 const notes=[],s=samplers(document(),lineMap,n=>notes.push(n)),a=actor();
 assert.equal(anchor(s,a,'absent'),null);assert.ok(notes.some(n=>n.id==='bone:absent'));
 assert.equal(s.effectAnchorSampler({definition:{WEAPON_BONE_NAME:'Weapon01',WEAPON_BONE_WEAPON_INDEX:1,TRACE_MATRIX:1}},a),null);
 assert.ok(notes.some(n=>n.id==='weapon-bone-slot:1:undefined'));
 const invalid=document();invalid.frames[1].parent=999;assert.throws(()=>anchor(samplers(invalid),a,'absent'),/Invalid skeleton parent/);
 const prior=notes.length;a.animationName='absent';assert.equal(anchor(s,a),null);
 assert.equal(notes.length,prior,'a missing attachment clip retains the existing early-null path');
});

test('actor attachment cache preserves same-id clip switches through a valid full fallback',()=>{
 const pose=timeConditionalDocument(),s=samplers(pose),library=createPoseLibrary(pose),a=actor();a.animationTime=0;
 const first=anchor(s,a),saved=structuredClone(first);assert.deepEqual(first.matrix,referenceBone(library,a,'Bip01',lineMap));
 assert.equal(s.actorAttachmentSamplingStats().frameSlots,12,'fallback proof records complete work rather than two planned slots');
 a.animationName='previous';a.animationTime=.4;assert.deepEqual(anchor(s,a).matrix,referenceBone(library,a,'Bip01',lineMap));
 assert.equal(s.actorAttachmentSamplingStats().frameSlots,14);
 a.animationName='current';a.animationTime=0;assert.deepEqual(anchor(s,a).matrix,referenceBone(library,a,'Bip01',lineMap));
 a.animationName='bind';assert.deepEqual(anchor(s,a).matrix,referenceBone(library,a,'Bip01',lineMap));
 assert.deepEqual(first,saved);assert.equal(s.actorAttachmentSamplingStats().buffers,1);
});

test('real DE Moonlight, Wait and ordinary Z preserve full-source attachment matrices with 2/7 frame closures',
 {skip:!existsSync(posePath('de'))||!existsSync(posePath('lp'))},t=>{
 const de=JSON.parse(readFileSync(posePath('de'))),shared=JSON.parse(readFileSync(posePath('lp')));
 const library=createPoseLibrary(composeCharacterPose(de,shared));assert.equal(library.frames.length,60);
 const root=createPoseSubsetSampleBuffer(library,['Bip01']),head=createPoseSubsetSampleBuffer(library,['Bip01_Head']);
 assert.equal(root.world.filter(Boolean).length,2);assert.equal(head.world.filter(Boolean).length,7);let comparisons=0;
 for(const name of ['SI_SA_ADE_MOONLIGHT_RHAPSODY','Wait','Combo_Z'])for(const fraction of [0,.2,.37,1])for(const facing of [1,-1]){
  const clip=library.clips.get(name),time=clip.durationSeconds*fraction;
  for(const options of [{worldMatrix:compose([20,30,40],[1,1,1],facing===1?[0,0,0,1]:[0,1,0,0]),rootTranslationOverride:[0,null,0]},
   {transition:{clipName:'Wait',timeSeconds:.173,weight:.37},worldMatrix:compose([90,40,50],[1,1,1],[0,.3,0,.9])}]){
   const expected=samplePose(library,name,time,options);
   for(const [bone,buffer]of [['Bip01',root],['Bip01_Head',head]]){
    assert.deepEqual(samplePoseSubsetToRef(library,name,time,buffer,options).get(bone),expected.get(bone));comparisons++;
    assert.equal(buffer.lastSampleWasFull,false,`${name}/${bone} qualifies for exact subset execution`);
   }
  }
 }
 t.diagnostic(JSON.stringify({sourceFrames:library.frames.length,rootFrameSlots:root.world.filter(Boolean).length,headFrameSlots:head.world.filter(Boolean).length,exactMatrices:comparisons}));
});

test('grouped TRACE_MATRIX anchors copy outputs and preserve validation, clip switches and rewinds',()=>{
 const s=samplers(timeConditionalDocument()),a=actor(),reference=samplers(timeConditionalDocument());
 for(const names of [['Bip01'],['Bip01','absent'],['Bip01','_HEAD_BONE']])assert.equal(s.createTraceAnchorBatch(names),null);
 const names=['Weapon01','weaponTip','Bip01_Head'],batch=s.createTraceAnchorBatch([...names,'Weapon01']);
 const saved=[];
 for(const [clip,time]of [['current',0],['previous',.8],['bind',0],['previous',.6],['current',0],['missing',0]]){
  a.animationName=clip;a.animationTime=time;
  const row=new Map();batch(a,row);
  if(clip==='missing'){assert.equal(row.size,0);continue;}
  assert.deepEqual([...row.keys()],names);
  for(const name of names)assert.deepEqual(row.get(name),anchor(reference,a,name));
  saved.push([row,structuredClone(row)]);
 }
 assert.equal(s.actorAttachmentSamplingStats().buffers,1);
 assert.equal(s.actorSamplingStats().buffers,0);
 a.animationName='current';a.animationTime=1;
 assert.throws(()=>batch(a,new Map()),/Invalid quaternion/);
 for(const [row,copy]of saved)assert.deepEqual(row,copy);
});

for(const id of ['lp','mm','de'])test(id+' formation samples a shared ancestor once per pose, including blends and mirrored lines',
 {skip:!existsSync(posePath(id))||!existsSync(posePath('lp'))},()=>{
 const read=path=>JSON.parse(readFileSync(path)),shared=read(posePath('lp'));
 const doc=id==='lp'?shared:composeCharacterPose(read(posePath(id)),shared);
 const profile=read(resolve(import.meta.dirname,'../../packages/combat-core',id+'-profile.json'));
 const members=addFormationPersistentMembers(profile).map(({definition})=>{
  const p={setName:ADD_FORMATION_EFFECT_SET,definition};p.formationBone=formationBone(p);return p;
 }).filter(p=>p.formationBone);
 const grouped=samplers(doc),separate=samplers(doc),cache=createFormationPoseCache(grouped,profile);
 const a={...actor(),animationName:'Wait'},state={actors:[a]};
 assert.equal(new Set(members.map(m=>m.formationBone)).size,10);
 const check=()=>{
  cache.begin(state);
  for(const m of members)assert.deepEqual(cache.sample(m,a,state),separate.effectAnchorSampler(m,a));
  cache.end();
 };
 check();
 assert.deepEqual(grouped.actorAttachmentSamplingStats(),{evaluations:1,buffers:1,frameSlots:26,reused:0});
 assert.equal(separate.actorAttachmentSamplingStats().frameSlots,62);
 check();
 assert.equal(grouped.actorAttachmentSamplingStats().reused,1);
 for(const mutation of [{x:37},{y:-1},{facing:-1},{lineId:1},{animationName:'Combo_Z',animationTime:.3},
  {consumeRootTranslation:false},{animationTime:.01},
  {presentationTransition:{enabled:true,durationSeconds:1,elapsedSeconds:.4,fromName:'Wait',fromTime:0,fromSpeed:1,fromLoop:true}},
  {id:'b',x:0,y:77},{animationName:'absent'}]){
  Object.assign(a,mutation);check();
 }
 assert.equal(grouped.actorAttachmentSamplingStats().buffers,2);
 assert.equal(grouped.actorSamplingStats().buffers,0);
});
