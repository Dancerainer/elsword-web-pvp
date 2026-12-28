/** Resource identity fixtures only. The binary placeholders are never executed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {syncBuiltinESMExports} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import path from 'node:path';
import {loadServerCombatAssets} from '../../packages/combat-assets/server-assets.mjs';
import {createAddSummonSamplers,validateAddSummonPose} from '../../packages/combat-assets/add-summon-samplers.mjs';
import {DEFAULT_SCENE_ID} from '../../packages/online/map-pool.mjs';
import {FEEDBACK_FIXTURE_REFERENCE,writeFeedbackVisualFixture} from '../helpers/player-feedback-visual-fixture-v45.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const pose={schemaVersion:1,frames:[{name:'root'}],clips:[{name:'stand',tracks:[{frame_name:'root',
  translation:{times:[0,.5],values:[[0,0,0],[1,2,3]]}}]}]};
const sibling={schemaVersion:1,frames:pose.frames,clips:[],sharedPose:'../lk/pose.json',sharedClips:['stand']};

async function fixture(t){
  const assetRoot=await fs.mkdtemp(path.join(os.tmpdir(),'room-catalog-'));
  t.after(async()=>{
    assert.equal(path.dirname(path.resolve(assetRoot)),path.resolve(os.tmpdir()));
    await fs.rm(assetRoot,{recursive:true,force:true});
  });
  async function write(file,bytes){
    const full=path.join(assetRoot,file);
    await fs.mkdir(path.dirname(full),{recursive:true});await fs.writeFile(full,bytes);
    return hash(bytes);
  }
  const json=(file,data)=>write(file,JSON.stringify(data)+'\n');
  const index={schemaVersion:1,referenceVersion:FEEDBACK_FIXTURE_REFERENCE,templates:{}};
  const sceneId=DEFAULT_SCENE_ID,scene='scene/'+sceneId+'/';
  const collision={sceneId,lines:[{lineId:1,start:[0,0,0],end:[100,0,0]}],
    spawns:[true,false].flatMap(teamFlag=>Array.from({length:3},(_,i)=>({kind:'SetTeamStartPos',teamFlag,position:[10*i,0,0],lineId:1})))};
  const map={sceneId,collision:{url:'collision.json',sha256:await json(scene+'collision.json',collision)},
    geometry:{url:'scene.glb',sha256:await write(scene+'scene.glb','geometry placeholder')}};
  const manifestSha256=await json(scene+'manifest.json',map);
  await json('scene/catalog.json',{schemaVersion:1,maps:[{...map,manifestUrl:sceneId+'/manifest.json',manifestSha256}]});
  await json('native/manifest.json',{modules:{geometry:{file:'geometry.wasm'}}});
  await write('native/geometry.wasm','native placeholder');
  await writeFeedbackVisualFixture(write);
  for(const dir of ['fx','buff-fx','shadow-weapon-fx','awakening-fx','critical-fx','core-shield-fx','skill-fx-v11','xx2x-fx','xxx-fx','archenemy-fx-v17'])
    await json('rf/'+dir+'/index.json',index);
  for(const [folder,unitClass] of [['rf',107],['lk',100],['is',112]]){
    await json(folder+'/manifest.json',{schemaVersion:1,unitClass,referenceVersion:index.referenceVersion,
      effectAssetIndex:'effects.json',runtimePose:'pose.json',runtimeGlb:'character.glb'});
    await json(folder+'/fx/index.json',index);
    await json(folder+'/effects.json',{templates:{probe:{kind:'mesh',poseData:'../rf/effect.pose.json',events:[]}}});
    await json(folder+'/pose.json',folder==='is'?sibling:pose);
    await json('ui/skills/'+folder+'/catalog.json',{classId:unitClass});
    await write(folder+'/character.glb','character placeholder');
  }
  await json('rf/effect.pose.json',pose);
  return {assetRoot,json,write,load:roomCatalog=>loadServerCombatAssets({root,assetRoot,roomCatalog})};
}

test('one read per resource per load, unchanged seals, no sampler entry point in the room catalog',async t=>{
  const f=await fixture(t),reads=new Map(),original=fs.readFile;
  const spy=t.mock.method(fs,'readFile',async (file,...args)=>{
    const bytes=await original(file,...args);
    if(String(file).startsWith(f.assetRoot+path.sep))reads.set(file,(reads.get(file)??0)+1);
    return bytes;
  });
  syncBuiltinESMExports();
  t.after(()=>{spy.mock.restore();syncBuiltinESMExports();});
  const full=await f.load(false),catalog=await f.load(true),selected=catalog.forScene(DEFAULT_SCENE_ID);
  assert.ok(catalog.professions.LK&&catalog.professions.IS);
  assert.equal(typeof full.createRuntime,'function');assert.equal(full.roomNative,undefined);
  assert.equal(catalog.createRuntime,undefined);assert.equal(selected.createRuntime,undefined);
  assert.equal(catalog.roomNative,selected.roomNative);
  assert.equal(selected.roomNative.manifest.modules.geometry.file,'geometry.wasm');
  assert.deepEqual(selected.roomNative.binaries['geometry.wasm'],Buffer.from('native placeholder'));
  for(const key of ['versions','fingerprints','maps','professions','assetDiagnostics','map'])
    assert.deepEqual(catalog[key],full[key],key);
  for(const row of full.fingerprints.resources.files.filter(row=>row.file.startsWith('assets/'))){
    const file=path.join(f.assetRoot,row.file.slice('assets/'.length));
    assert.equal(reads.get(file),2,row.file);
    assert.equal(hash(await original(file)),row.sha256,row.file);
  }
  // Reformatting identical keys in a later load must invalidate the raw seal.
  await f.write('lk/pose.json',JSON.stringify(pose,null,2));
  assert.notEqual((await f.load(true)).versions.resourceSha256,full.versions.resourceSha256);
});

test('a partial profession cannot publish its private files or hide a shared dependency from a later profession',async t=>{
  const f=await fixture(t);
  await fs.rm(path.join(f.assetRoot,'lk/character.glb'));
  for(const roomCatalog of [true,false]){
    const result=await f.load(roomCatalog);
    assert.equal(result.professions.LK,false);assert.equal(result.professions.IS,true);
    assert.equal(result.assetDiagnostics.find(row=>row.professionId==='LK').file,'lk/character.glb');
    const paths=new Set(result.fingerprints.resources.files.map(row=>row.file));
    assert.ok(paths.has('assets/lk/pose.json'));assert.ok(paths.has('assets/is/pose.json'));
    for(const key of ['assets/lk/manifest.json','assets/lk/effects.json','packages/combat-core/lk-profile.json','config/lk-preset.json'])
      assert.ok(!paths.has(key),key);
  }
});

test('catalog validation rejects damaged shared channels, absent clips, escaped paths and changed map bytes',async t=>{
  const f=await fixture(t),damaged=structuredClone(pose);
  damaged.clips[0].tracks[0].translation.values.pop();
  await f.json('lk/pose.json',damaged);
  await assert.rejects(f.load(true),/Invalid runtime pose channel/);
  await f.json('lk/pose.json',{...pose,unsupportedTracks:['foreign']});
  await assert.rejects(f.load(true),/Source pose contains unsupported tracks/);
  await f.json('lk/pose.json',pose);
  await f.json('rf/effect.pose.json',{schemaVersion:2});
  await assert.rejects(f.load(true),/Unsupported RF pose schema/);
  await f.json('rf/effect.pose.json',pose);
  await f.json('is/pose.json',{...sibling,sharedClips:['missing']});
  await assert.rejects(f.load(true),/Invalid shared character clip/);
  await f.json('is/pose.json',{...sibling,sharedPose:'../../outside.json'});
  await assert.rejects(f.load(true),/invalid-lk-runtime-asset-path/);
  await f.json('is/pose.json',sibling);
  await f.json('scene/'+DEFAULT_SCENE_ID+'/collision.json',{sceneId:DEFAULT_SCENE_ID,lines:[]});
  await assert.rejects(f.load(true),/pvp-scene-collision-mismatch/);
});

test('summon catalog and full samplers use the same hierarchy and clip checks, including inferred periods',()=>{
  const manifest={npcId:1604,id:'apocalypse',unitScale:1,rawSystem:{UNIT_SCALE:1},
    stateBindings:{idle:{animationName:'stand',durationSeconds:.5}}};
  const source={...pose,frames:[{name:'COLLISION_SPHERE1'}]};
  for(const check of [validateAddSummonPose,createAddSummonSamplers]){
    assert.ok(check({manifest,pose:source}));
    assert.throws(()=>check({manifest,pose}),/Independent Apocalypse hierarchy/);
    assert.throws(()=>check({manifest,pose:{...source,clips:[]}}),/NPC state\/clip duration mismatch/);
    assert.throws(()=>check({manifest:{...manifest,unitScale:0},pose:source}),/Original Apocalypse manifest/);
  }
});
