/** Real Web simulation parity, independent of target-client evidence. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createBattleDriverFactory} from '../../apps/server/battle-driver.mjs';
import {createRoomWorkerFactory} from '../../apps/server/room-worker-factory.mjs';
import {openRoomRules} from '../../apps/server/room-catalog.mjs';
import {getProfessionProfile} from '../../packages/professions/profiles.mjs';
import {encodeOwnedState} from '../../packages/online/owned-state.mjs';
import {createOwnerStatusClock} from '../../packages/online/owner-status-clock.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const assetRoot=process.env.WEB_PVP_ASSET_ROOT??process.env.RF_ASSET_ROOT??join(root,'artifacts');
const roster=ids=>ids.map((professionId,i)=>({id:'p'+i,team:i<ids.length/2?0:1,professionId}));
function matchFor(factory,ids,sceneId=factory.versions.sceneId){
  const side=ids.length/2;
  return {id:'paired',seed:2016,mode:side+'v'+side,players:roster(ids),sceneId,
    versions:{...factory.versions,...factory.mapVersions(sceneId)},
    ownerStatusVersion:1,continuousAuraVersion:2,combatPlaybackVersion:1};
}
function exercise(driver,match){
  const rows=[],clocks=new Map();
  function checkpoint(){
    const {snapshot,pvp,owners,inputs,ownership}=driver.snapshot();
    rows.push({snapshot,pvp,owners,inputs,lives:Object.values(ownership.actors).map(a=>[a.epoch,a.frameSeq])});
    return rows.at(-1);
  }
  const send=(id,owner)=>driver.submitInput(id,{frames:[{held:[],frameSeq:owner.frameSeq}],owner});
  function report(id,frameSeq,dead=false){
    const {snapshot,ownership}=driver.snapshot();
    const actor=snapshot.actors.find(a=>a.id===id),profile=getProfessionProfile(actor.professionId);
    const owner=encodeOwnedState({state:snapshot,profile,profileFor:()=>profile},id,{epoch:ownership.actors[id].epoch,frameSeq});
    if(!clocks.has(id))clocks.set(id,createOwnerStatusClock());
    owner.actor=clocks.get(id).encode(owner.actor,owner.epoch,frameSeq).actor;
    if(dead){
      Object.assign(owner.actor,{hp:0,deathComplete:true});
      owner.hits=[{id:1,attackerId:match.players.at(-1).id,damage:actor.hpMax}];
    }
    return owner;
  }
  checkpoint();
  for(const {id} of match.players)driver.ready(id);
  driver.tick(10);driver.tick(1);
  assert.equal(checkpoint().pvp.phase,'fight');
  for(const {id} of match.players)assert.equal(send(id,report(id,1)).frameSeq,1);
  checkpoint();
  const dead=report('p0',2,true);
  assert.deepEqual(send('p0',dead).consumedHitIds,[1]);
  driver.tick(.1);
  assert.deepEqual(checkpoint().pvp.score,[0,1]);
  if(match.mode==='1v1'){
    driver.tick(10);
    assert.equal(checkpoint().pvp.phase,'result');
  }else{
    driver.tick(16);
    assert.equal(checkpoint().lives[0][0],2);
    assert.equal(send('p0',dead).ignored,'old-life');
    for(const {id} of match.players){
      driver.disconnect(id,{recoverable:true});
      assert.equal(driver.reconnect(id).resumed,true);
      assert.equal(send(id,report(id,1)).frameSeq,1);
    }
    checkpoint();
  }
  assert.equal(driver.snapshot().stats.combatSteps,0);
  return rows;
}

test('real catalog and full local ownership agree on room state and lifecycle', {timeout:300000}, async t=>{
  const light=await createBattleDriverFactory({root,assetRoot,roomCatalog:true});
  const full=await createBattleDriverFactory({root,assetRoot});
  assert.equal(Object.values(light.professions).filter(Boolean).length,12);
  assert.deepEqual(light.maps,full.maps);
  assert.deepEqual(light.versions,full.versions);
  assert.deepEqual(light.professions,full.professions);
  for(const {id} of full.maps)assert.deepEqual(light.mapVersions(id),full.mapVersions(id));
  const match=matchFor(light,['GM','GM','BH','CA']);
  const {rules}=light.roomBootstrap(match),a=openRoomRules(rules),b=openRoomRules(rules);
  assert.equal(Object.keys(a.profileIds).length,12);
  assert.equal(typeof Object.getOwnPropertyDescriptor(a.profiles,'DE').get,'function');
  assert.equal(a.profiles.DE.profileId,a.profileIds.DE);
  assert.equal(a.profiles.DE,a.profiles.DE);
  assert.notEqual(a.profiles.DE,b.profiles.DE);
  assert.equal(Object.values(a.profiles.DE.states).some(state=>state.rootMotion),false);
  assert.equal(typeof Object.getOwnPropertyDescriptor(a.profiles,'MM').get,'function');
  await assert.rejects(createBattleDriverFactory({root,assetRoot,roomCatalog:true,ownership:'server-authoritative'}),/requires-local-ownership/);
  for(const key of ['mapCollisionSha256','mapGeometrySha256','mapManifestSha256','resourceSha256','hostProgramSha256','nativeManifestSha256']){
    assert.throws(()=>light.roomBootstrap({...match,versions:{...match.versions,[key]:'wrong'}}),/version-mismatch/);
  }
  const altered=structuredClone(match);
  altered.players[0].professionVersions={profile:'wrong'};
  assert.throws(()=>light.roomBootstrap(altered),/profession-version-mismatch/);
  const sets=[['RF','LK','GM','MM'],['BH','CA','DE','LP'],['BM','VC','IS','RS'],['MM','MM','MM','MM'],
    ['LK','IS','RS','LP','MM','DE'],['LK','RF']];
  for(const [index,ids] of sets.entries()){
    await t.test(ids.join('/'),async()=>{
      const mode=ids.length/2+'v'+ids.length/2;
      const maps=full.maps.filter(m=>m.modes.includes(mode));
      const actual=matchFor(light,ids,maps[index%maps.length].id);
      const run=async factory=>{
        const results=[];
        const d=await factory({match:structuredClone(actual),manual:true,emit(){},finish:result=>results.push(result)});
        try{return {states:exercise(d,actual),results};}finally{d.stop();}
      };
      const expected=await run(full),observed=await run(light);
      assert.deepEqual(observed,expected);
    });
  }
  await t.test('real isolated worker runs without its own asset directory',async()=>{
    const worker=await createRoomWorkerFactory({root,assetRoot:join(root,'nonexistent-room-input'),metadataFactory:light});
    try{
      const options={match,emit(){},finish(){}};
      await assert.rejects(worker({...options,match:altered}),/profession-version-mismatch/);
      assert.equal(worker.workerDiagnostics().active,0);
      const d=await worker(options);
      assert.equal(d.diagnostics().roomMode,'catalog');
      assert.equal(d.snapshot().snapshot.actors.length,4);
      await Promise.all(match.players.map(p=>d.ready(p.id)));
      const prior=d.snapshot();
      assert.deepEqual(Object.keys(prior.snapshot.profileIds),Object.keys(a.profileIds));
      d.stop();
      assert.equal(worker.workerDiagnostics().active,0);
    }finally{worker.close();}
  });
});
