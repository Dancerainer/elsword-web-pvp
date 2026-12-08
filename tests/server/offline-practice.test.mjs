import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createOfflinePractice} from '../../apps/server/offline-practice.mjs';
import {DEFAULT_KEY_BINDINGS} from '../../packages/input/key-bindings.mjs';
const inventory={'native/manifest.json':'0'.repeat(64),'scene/sander-garpai-rock-pvp/manifest.json':'1'.repeat(64)};
test('offline profile persists without an account and never exposes matchmaking or cross-origin writes',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'practice-')),profileDir=path.join(root,'profile');
 await mkdir(path.join(root,'dist'));await writeFile(path.join(root,'dist/game.js'),'');
 let host;
 async function open(){
   host=await createOfflinePractice({root,profileDir,assetRoot:root,inventory});
   await new Promise(r=>host.server.listen(0,'127.0.0.1',r));
   return 'http://127.0.0.1:'+host.server.address().port;
 }
 try{
   let origin=await open();
   const request=(endpoint,method='GET',value)=>fetch(origin+endpoint,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
   let session=await(await request('/api/session')).json();
   assert.equal(session.offlinePractice,true);assert.equal(Object.keys(session.professions).length,12);
   assert.equal((await request('/api/online/events')).status,404);
   assert.equal((await request('/api/online/queue','POST',{})).status,405);
   assert.equal((await fetch(origin+'/api/nickname-preferences',{method:'PUT',headers:{Origin:'https://example.org'},body:'{}'})).status,403);
   assert.equal((await request('/api/preferences/profession','POST',{professionId:'LK'})).status,200);
   assert.equal((await request('/api/preferences/costume','POST',{professionId:'LK',costumeId:'denif'})).status,200);
   assert.equal((await request('/api/nickname-preferences','PUT',{nickname:'Knight'})).status,200);
   const loadout={schemaVersion:1,professionId:'LK',loadout:Array(8).fill(null),branchChoices:{}};
   assert.equal((await request('/api/skill-preferences','PUT',loadout)).status,200);
   assert.equal((await request('/api/key-preferences','PUT',DEFAULT_KEY_BINDINGS)).status,200);
   await host.close();origin=await open();
   session=await(await request('/api/session')).json();assert.equal(session.nickname,'Knight');
   assert.equal(session.professionId,'LK');assert.equal(session.costumes.elsword,'denif');
   assert.deepEqual((await(await request('/api/skill-preferences?professionId=LK')).json()).preferences.loadout,loadout.loadout);
   assert.deepEqual((await(await request('/api/key-preferences')).json()).preferences.bindings,DEFAULT_KEY_BINDINGS.bindings);
 }finally{await host?.close();await rm(root,{recursive:true,force:true});}
});