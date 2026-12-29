import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {assets} from './combat-assets.mjs';

const scene=assets.forScene('elder-wally-castle-center-stage4');
const {native,samplers}=await scene.createRuntime();
const {map,profiles,presets,commonBuffs,versions}=scene;

const roll=21217;
function contest(direction,pose,gap,phase,control='') {
  const seed=2016;
  const actor=(id,team,professionId,x)=>({id,team,professionId,lineId:0,facing:direction,
    position:[x*direction,0,-187],loadout:createSparringLoadout(professionId)});
  const actors=[actor('lk',1,'LK',gap),actor('rf',0,'RF',0)];
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles.RF,preset:{...presets.RF,onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
  const rf=sim.actor('rf'),lk=sim.actor('lk');
  const ai=createSparringAI('RF',{seed,skillAvailability:s=>sim.skillAvailability('rf',s),combatProfile:a=>sim.profileFor(a)});
  const step=(rf,lk)=>{sim.step(1/60,{rf,lk},{snapshot:false});return sim.drainEvents();};
  const idle={held:[],pressed:[],released:[]};
  const press=k=>({held:[k],pressed:[k],released:[]});
  const dash=pose==='RSI_DASH_JUMP';
  const {key,available}=sim.skillAvailability(lk.id,lk.loadout.findIndex(slot=>slot.skillId===roll));
  assert.ok(available);
  // Carry pressure from the previous exchange into RF's actual stop.
  const hit={type:'hit',actorId:'lk',targetId:'rf',amount:1000};
  sim.enter(rf,'RSI_DAMAGE_SMALL_FRONT','pressure');
  ai.input(rf,lk,[hit,hit,hit,hit],map);
  sim.enter(rf,'RSI_WAIT','break recovery');
  Object.assign(rf,{mp:68,hp:rf.hpMax*.57});
  lk.mp=190;
  rf.awakening.orbs=1;
  let events=step(press('AWAKEN'),idle);
  assert.equal(rf.state,'RSI_HYPER_MODE');
  for(let i=0;i<75 && rf.state==='RSI_HYPER_MODE';i++)
    events=step(ai.input(rf,lk,events,map),idle);
  assert.ok(lk.worldStop>.4);
  // Move the stopped target to the final frames of a fall on this deck.
  sim.enter(lk,pose,'caught in the air');
  Object.assign(lk,{lineId:null,grounded:false,lastTouchLineId:0,x:gap*direction,
    y:dash?83:91,vx:direction*(dash?-1257:512),
    vy:dash?-2000:-1800,facing:dash?-direction:direction,downForce:dash});
  Object.assign(rf,{x:0,facing:direction});
  if (control==='owner') lk.sourceStopQueues.world.at(-1).sourceId=lk.id;
  if (control==='rage') lk.wayOfSword.state=-2;
  if (control==='low') lk.hp=lk.hpMax*.13;
  // Shift both actors back on the same level floor for an extra
  // loop of runway. Keep the original approach near the next shelf.
  const repeat=control==='repeat' || control==='shelf';
  if (repeat) {
    if (control==='repeat') {
      rf.x-=640*direction;
      lk.x-=640*direction;
    }
    rf.mp=268;
    lk.mp=110;
    lk.hp=lk.hpMax*.7;
  }
  let rollGap,attempts=0,last=false,thawed=false,recovered=false;
  const hits=[],casts=[];
  for(let i=0;i<(repeat?270:130);i++) {
    if (!hits.length && lk.worldStop<=0) thawed=true;
    if (hits.length && !lk.state.startsWith('RSI_DAMAGE_')) recovered=true;
    const input=ai.input(rf,lk,events,map);
    const mash=hits.length>0 && i%2===phase;
    if(mash) attempts++;
    const response=mash?press(key):{...idle,released:last?[key]:[]};
    last=mash;
    const gapBefore=Math.abs(rf.x-lk.x);
    events=step(input,response);
    for (const e of events) {
      if (e.type==='skillStarted' && e.actorId===lk.id && e.skillId===roll) rollGap??=gapBefore;
      if (e.type==='skillStarted') casts.push([i,e.actorId,e.skillId]);
      if (e.type==='hit' && e.amount>0 && !e.guarded && !e.countered)
        hits.push([i,e.actorId,e.origin?.state??rf.state]);
    }
    if(control!=='rage' && (hits.length===(repeat?11:5) || casts.length)) break;
  }
  return {hits,casts,attempts,thawed,recovered,rollGap,gapAfter:Math.abs(rf.x-lk.x),mp:rf.mp,mpMax:rf.mpMax};
}

for (const phase of [0,1]) {
  test('RF uses Z against a frozen fall and holds ZZXX into jump X, Roll phase '+phase,()=>{
    for (const direction of [-1,1]) for (const pose of ['RSI_JUMP_DOWN','RSI_DASH_JUMP']) {
      for (const gap of [90,130,155]) {
        const result=contest(direction,pose,gap,phase);
        const {hits,casts,attempts,thawed,recovered,mp}=result;
        assert.ok(attempts>0 && !thawed && !recovered,JSON.stringify(result));
        assert.deepEqual(casts,[]);
        assert.deepEqual(hits.map(([,owner,state])=>[owner,state]),
          ['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX','RSI_JUMP_COMBO_X']
            .map(state=>['rf',state]));
        assert.ok(mp>=100,'command hits rebuild the full break reserve');
      }
    }
  });
}

test('RF retains Drill for a different stop owner or a possible finish',()=>{
  for (const control of ['owner','low']) {
    const {casts}=contest(1,'RSI_JUMP_DOWN',144,0,control);
    assert.deepEqual(casts.map(([,owner,skill])=>[owner,skill]),[['rf',24203]]);
  }
});

test('RF leaves after two free hits against Destruction before LK can Roll',()=>{
  for(const direction of [-1,1])for(const phase of [0,1]){
    const result=contest(direction,'RSI_JUMP_DOWN',144,phase,'rage');
    assert.ok(!result.thawed && result.attempts>0);
    assert.deepEqual(result.hits.map(([,owner,state])=>[owner,state]),
      [['rf','RSI_JUMP_COMBO_Z'],['rf','RSI_COMBO_Z']]);
    assert.deepEqual(result.casts.map(([,owner,skill])=>[owner,skill]),[['lk',roll]]);
    assert.ok(result.rollGap>=280 && result.gapAfter>=600,JSON.stringify(result));
  }
});

test('Awakened RF keeps two confirmed loops at full MP against repeated Roll inputs',()=>{
  const loop=['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX','RSI_JUMP_COMBO_X'];
  for (const direction of [-1,1]) for (const phase of [0,1]) {
    for (const [gap,start] of [[90,'repeat'],[130,'repeat'],[155,'repeat'],[155,'shelf']]) {
      const result=contest(direction,'RSI_DASH_JUMP',gap,phase,start);
      const {hits,casts,attempts,thawed,recovered,mp}=result;
      assert.ok(attempts>=100 && !thawed && !recovered,JSON.stringify(result));
      assert.deepEqual(casts,[]);
      assert.deepEqual(hits.map(([,owner,state])=>[owner,state]),
        [...loop,...loop,'RSI_COMBO_Z'].map(state=>['rf',state]));
      assert.equal(mp,result.mpMax);
    }
  }
});
