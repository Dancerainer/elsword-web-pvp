import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {NullEngine,Scene,FreeCamera,Vector3} from '@babylonjs/core';
import {createEffectPrewarmPlanner} from '../../apps/web/effect-prewarm.mjs';
import {createProfessionEffects} from '../../apps/web/profession-effects.mjs';
import {createEffectsView} from '../helpers/effects-view-ready.mjs';
import {characterAssets} from '../helpers/character-assets.mjs';

const quality={level:'medium',particleDivisor:8};
const read=file=>JSON.parse(readFileSync(resolve(import.meta.dirname,'../..',file),'utf8'));
for(const entry of ['equip','enter']){
test('RF practice reserves one bounded Cannon Blade burst on '+entry, async t=>{
 const profile=read('packages/combat-core/rf-profile.json'),index=read(resolve(characterAssets,'rf/fx/index.json'));
 // Keep every source event, trace edge and plane. Only omit the unrelated
 // model loads in this test of plane reservations.
 for(const template of Object.values(index.templates))delete template.glb;
 const engine=new NullEngine(),scene=new Scene(engine);
 new FreeCamera('cannon-practice',new Vector3(0,0,10),scene);
 const base=[24203,24217,24219].map(skillId=>({skillId})),slots=[{skillId:24026},...base];
 const view=await createEffectsView({scene,engine,profile,index,samplers:{},loadout:slots,
   prepareResourcesOnly:true,effectQuality:quality});
 t.after(()=>{view.clear();scene.dispose();engine.dispose();});
 const practice=createProfessionEffects({RF:view});
 const count=name=>scene.meshes.filter(m=>m.name.startsWith('native-particle:'+name+'|')).length;
 const player={id:'p1',professionId:'RF',team:0,loadout:slots};
 const other={id:'p2',professionId:'RF',team:1,loadout:slots};
 const prepare=()=>entry==='equip'?practice.prewarm(slots):practice.prewarmActors([player,other],{practiceOwner:player});
 const before=view.proof().quadDrawSlots;
 await practice.prewarmActors([player,other]);
 await practice.prewarm(base);
 await view.prewarm(slots);
 assert.equal(view.proof().quadDrawSlots,before);
 // Two P06 emitters, each at most eleven trace births. The terminal
 // ComboXZZ contributes eight more F04 emitters and eight F01/F03.
 // F03 uses two passes per emitter. These are upper bounds, not observed
 // allocation counts from the browser run.
 const copies={CannonBlade_P06:2,CannonBladeP02:22,SwordFire_F01:8,SwordFire_F03:8,SwordFire_F04:30};
 const initial=Object.keys(copies).map(count);
 assert.deepEqual(initial,[1,1,1,2,1]);
 await prepare();
 for(const [name,n] of Object.entries(copies))assert.equal(count(name),n*(name==='SwordFire_F03'?2:1),name);
 assert.equal(view.proof().quadDrawSlots,before+72);
 await prepare();
 assert.equal(view.proof().quadDrawSlots,before+72);
 assert.deepEqual(view.proof().coldQuadTemplates,{});
});
}

test('practice reservations cannot leak across loadouts, quality levels or the roster cache',()=>{
 const profile=read('packages/combat-core/rf-profile.json'),index=read(resolve(characterAssets,'rf/fx/index.json'));
 const equipped=[{skillId:24026}];
 const plan=createEffectPrewarmPlanner(profile,index,{effectQuality:quality});
 assert.equal(plan(equipped).quadCopies.size,0);
 const active=plan(equipped,{practice:true});
 assert.deepEqual(Object.fromEntries(active.quadCopies),{
  CannonBlade_P06:2,CannonBladeP02:22,SwordFire_F01:8,SwordFire_F03:8,SwordFire_F04:30,
 });
 assert.equal(plan(equipped).quadCopies.size,0);
 assert.equal(plan([{skillId:24203}],{practice:true}).quadCopies.size,0);
 for(const q of [{level:'high',particleDivisor:1},{level:'medium',particleDivisor:4}]){
  const other=createEffectPrewarmPlanner(profile,index,{effectQuality:q});
  assert.equal(other(equipped,{practice:true}).quadCopies.size,0);
 }
});

test('LP practice reserves both authored Psychic Storm planes per template only when 29009 is equipped',async t=>{
 const profile=read('packages/combat-core/lp-profile.json'),index=read(resolve(characterAssets,'lp/fx/index.json'));
 for(const template of Object.values(index.templates))delete template.glb;
 const slots=[{skillId:29009}],names=['09','10','15'].map(id=>'ADD_PSYCHIC_STORM_'+id);
 const budget=createEffectPrewarmPlanner(profile,index,{effectQuality:quality})(slots,{practice:true});
 const sources=[
   ['Start',[[8,'Dummy02'],[10,'Dummy03']]],
   ['Start',[[9,'Dummy02'],[11,'Dummy03']]],
   ['End',[[5,'Bip01'],[11,'Bip01_Footsteps']]],
 ];
 for(const [i,name] of names.entries()){
   const [phase,expected]=sources[i],raw=profile.effectSets['EffectSet_SI_SA_ALP_Psychic_Storm_'+phase].raw;
   const members=Object.entries(raw).filter(([key,value])=>/^EFFECT\d+$/.test(key)&&value.NAME===name);
   assert.deepEqual(members.map(([key,value])=>[Number(key.slice(6)),value.BONE_NAME]),expected,name);
   assert.equal(budget.quadCopies.get(name),2,name);
   assert.equal(Object.keys(index.templates[name].textures).length,1,name);
 }
 const passes=names.map(name=>index.templates[name].fields.DrawCount??1);
 assert.deepEqual(passes,[1,1,2]);
 const engine=new NullEngine(),scene=new Scene(engine);
 new FreeCamera('psychic-storm-practice',new Vector3(0,0,10),scene);
 const view=await createEffectsView({scene,engine,profile,index,samplers:{},loadout:slots,
   prepareResourcesOnly:true,effectQuality:quality});
 t.after(()=>{view.clear();scene.dispose();engine.dispose();});
 const practice=createProfessionEffects({LP:view},'LP');
 const counts=()=>names.map(name=>scene.meshes.filter(m=>m.name.startsWith('native-particle:'+name+'|')).length);
 const before=view.proof().quadDrawSlots;
 // The two passes of 15 share one physical plane per emitter on ADD.
 assert.deepEqual(counts(),[1,1,1]);
 await practice.prewarm([]);
 await view.prewarm(slots);
 assert.deepEqual(counts(),[1,1,1]);
 assert.equal(view.proof().quadDrawSlots,before);
 await practice.prewarm(slots);
 const prepared=before+passes.reduce((a,b)=>a+b,0);
 assert.deepEqual(counts(),[2,2,2]);
 assert.equal(view.proof().quadDrawSlots,prepared);
 await practice.prewarm(slots);
 assert.deepEqual(counts(),[2,2,2]);
 assert.equal(view.proof().quadDrawSlots,prepared);
 assert.deepEqual(view.proof().coldQuadTemplates,{});
});
