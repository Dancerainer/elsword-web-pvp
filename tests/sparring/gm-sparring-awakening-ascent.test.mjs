import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {assets} from './combat-assets.mjs';

const scene=assets.forScene('besma-besma-lake-pvpmap');
const {native,samplers}=await scene.createRuntime();
const {map,profiles,presets,commonBuffs,versions}=scene;

const keys=(held,before)=>({held,pressed:held.filter(k=>!before.includes(k)),released:before.filter(k=>!held.includes(k))});
function chase(offset,control='',reverse=false) {
  const seed=2031932325;
  function actor(id,team,professionId,x) {
    const {start,end}=map.lines.find(l=>l.lineId===55);
    const u=(x-start[0])/(end[0]-start[0]);
    return {id,team,professionId,lineId:55,position:start.map((v,i)=>v+u*(end[i]-v)),
      facing:1,loadout:createSparringLoadout(professionId)};
  }
  const actors=[actor('lk',1,'LK',3747),actor('gm',0,'GM',3615+offset)];
  if (reverse) actors.reverse();
  const profile=actors[0].professionId;
  const sim=createSimulation({actors,seed,map,profiles,presets,commonBuffs,versions,...samplers,
    profile:profiles[profile],preset:{...presets[profile],onlineMatch:true},nativeGeometry:native.geometry,
    nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
    nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
  const lk=sim.actor('lk'),gm=sim.actor('gm');
  const ai=createSparringAI('GM',{seed,skillAvailability:i=>sim.skillAvailability(gm.id,i),combatProfile:a=>sim.profileFor(a)});
  sim.grantBuff(lk,lk,18,5);
  sim.step(1/60,{gm:keys([],[]),lk:keys([],[])},{snapshot:false});
  sim.enter(lk,'RSI_WALK','turning during Iron Body');
  sim.enter(gm,'RSI_WAIT','awakening recovery');
  lk.mp=197;gm.mp=204;
  lk.vx=696;
  // The remaining awakening freeze is just long enough to start both jumps.
  lk.worldStop=.6;
  assert.ok(lk.superArmor);
  const view=control==='gap'?{...map,lines:map.lines.filter(l=>l.lineId!==28)}:map;
  let last=[],events=sim.drainEvents(),idle=0,contact=null,ready=0;
  const casts=[],decks=[],turns=[];
  for (let t=0;t<185;t++) {
    const input=ai.input(gm,lk,events,view);
    const pursuit=lk.x>gm.x?'LEFT':'RIGHT';
    const reply=lk.worldStop>0?[]:++ready===4?['Q']:ready<=3?['LEFT']:[pursuit,'UP'];
    if (!input.held.length && gm.state==='RSI_WAIT') idle++;
    sim.step(1/60,{gm:control==='stop'?keys([],[]):input,lk:keys(reply,last)},{snapshot:false});
    events=sim.drainEvents();last=reply;
    if (gm.grounded && decks.at(-1)!==gm.lineId) decks.push(gm.lineId);
    if (gm.grounded && gm.lineId===28 && Math.abs(gm.vx)>20 && turns.at(-1)!==Math.sign(gm.vx)) turns.push(Math.sign(gm.vx));
    for (const e of events) {
      if (e.type==='skillStarted') casts.push([e.actorId,e.skillId]);
      if (e.type==='hit' && e.amount>0 && e.targetId===gm.id) contact??=t;
    }
  }
  return {idle,casts,decks,turns,contact};
}

test('GM climbs twice during the awakening freeze and keeps moving above Iron Body',()=>{
  for (const offset of [-22,-16,-12,-6,0,6,12,18,26,34]) for (const reverse of [false,true]) {
    const run=chase(offset,'',reverse);
    const sample=`offset ${offset}, reverse ${reverse}`;
    assert.deepEqual(run.casts,[['lk',21204]],sample);
    assert.deepEqual(run.decks,[55,24,28],sample);
    assert.equal(run.contact,null,sample);
    assert.equal(run.idle,0,sample);
    assert.ok(run.turns.length>=4,sample);
  }
});

test('Armor Break connects without the escape and a missing upper shelf prevents the route',()=>{
  const still=chase(0,'stop'),missing=chase(0,'gap');
  assert.deepEqual(still.casts,[['lk',21204]]);
  assert.ok(still.contact!=null);
  assert.ok(!missing.decks.includes(28));
  assert.ok(missing.contact!=null);
});
