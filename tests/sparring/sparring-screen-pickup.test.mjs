import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {assets} from './combat-assets.mjs';

const idle={held:[],pressed:[],released:[]};
const press=key=>({held:[key],pressed:[key],released:[]});

async function arena(place,low) {
  const roof=place==='roof',spiral=place==='spiral';
  const scene=assets.forScene(low?low.scene:spiral?'peita-spiral-corridor-pvp':'elder-wally-castle-'+place+'-stage4');
  const {native,samplers}=await scene.createRuntime();
  const {map,profiles,presets,commonBuffs,versions}=scene;

  // Both actors spawn on a real deck. After funding one opening neither
  // position, animation, time stop nor hit reaction is assigned by the test.
  return function play(job,gap,lead,phase,{side=1,withdraw=false,manual=false,far=false}={}) {
    const seed=2016,foe=low?low.foe:roof?'RF':'LK';
    const actor=(id,team,professionId,x)=>low?{
      id,team,professionId,facing:-1,lineId:team?low.upper:1,
      position:[low.x-x,low.y+240*team,low.z],loadout:createSparringLoadout(professionId),
    }:({id,team,professionId,
      lineId:spiral?2:roof?(side>0?7:6):0,facing:roof&&team?-side:side,
      position:spiral?[-3106+x*side,1357,350]:[(x-(roof?1252:0))*side,roof?240:0,roof?0:-187],loadout:createSparringLoadout(professionId)});
    const sim=createSimulation({actors:[actor('target',1,foe,gap),actor('bot',0,job,0)],
      seed,map,profiles,presets,commonBuffs,versions,...samplers,
      profile:profiles[job],preset:{...presets[job],onlineMatch:true},nativeGeometry:native.geometry,
      nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
      nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
    const bot=sim.actor('bot'),target=sim.actor('target');
    const ai=createSparringAI(job,{seed,skillAvailability:s=>sim.skillAvailability(bot.id,s),combatProfile:x=>sim.profileFor(x)});
    const step=(bot,target)=>{sim.step(1/60,{bot,target},{snapshot:false});return sim.drainEvents();};
    const slot=(a,id)=>sim.skillAvailability(a.id,a.loadout.findIndex(s=>s?.skillId===id));
    bot.mp=manual?296:185;
    bot.awakening.orbs=manual?0:1;
    target.mp=230;
    const reply=slot(target,low?low.escape:roof?24217:21217);
    assert.ok(reply.available);
    let last=[];
    function command(held) {
      const input={held,pressed:held.filter(k=>!last.includes(k)),released:last.filter(k=>!held.includes(k))};
      last=held;
      return input;
    }
    // The lower fighter must not jump through the platform while the
    // opponent is still dropping through it. Let the fall start naturally.
    let events=low?step(idle,command(['DOWN'])):[];
    for (let t=0;t<lead;t++) events=step(idle,command(!t&&!low?['UP']:[]));
    let stopped=false;
    const result={hits:[],physical:[],casts:[],floors:[],attempts:0};
    for (let f=0;f<(far?6:170);f++) {
      const owned=target.worldStop>0 && target.sourceStopQueues.world.at(-1)?.sourceId===bot.id;
      if (owned) stopped=true;
      const ready=owned && bot.skillId==null && !bot.hitStop && !bot.worldStop && !bot.inputLock &&
        bot.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_JUMP_LANDING'].includes(bot.state);
      const keys=manual && !f ? press(slot(bot,job==='RF'?24008:21008).key) :
        withdraw && stopped ? idle : ai.input(bot,target,events,map);
      if (ready && result.first==null) result.first=keys.held.join('+');
      if (keys.pressed.includes('AWAKEN')) result.wake??=f;
      if (keys.pressed.includes('X') && keys.held.includes('DOWN') && !bot.grounded) result.dive??=bot.y;
      if (bot.grounded && keys.pressed.includes('Z')) result.jab??=f;
      if (result.hits.length && !target.state.includes('DAMAGE_')) result.recovered??=f;
      const mash=stopped && f%2===phase;
      if (mash) result.attempts++;
      if (low && stopped && !result.hits.length && bot.lastTouchLineId!==1) result.upper??=f;
      events=step(keys,command(mash?[reply.key]:low&&!stopped&&f>=2?['LEFT']:[]));
      for (const e of events) {
        if (e.type==='skillStarted') result.casts.push([e.actorId,e.skillId]);
        if (e.type!=='hit' || e.actorId!=='bot' || !(e.amount>0) || e.countered || e.guarded || e.origin?.skillId!=null) continue;
        if (!result.hits.length) {
          result.beforeThaw=owned;
          result.opener=e.origin?.state;
        }
        // Raven's core may connect as the landing jab becomes active.
        if (e.origin?.state) result.physical.push(e.origin.state);
        result.floors.push(bot.lineId);
        result.hits.push(e.origin?.state??bot.state);
        if (result.hits.length===2) result.second=f;
      }
      if (result.casts.some(([id])=>id===target.id) ||
          result.hits.length>=3 && (!spiral || result.hits.at(-1)==='RSI_COMBO_ZZ')) break;
    }
    return result;
  };
}

function check(r,job,opener,casts=[]) {
  const detail=JSON.stringify(r);
  assert.ok(r.first && r.beforeThaw && r.attempts>=15,detail);
  assert.equal(r.recovered,undefined,detail);
  assert.deepEqual(r.casts,casts,detail);
  assert.ok(r.jab<r.second,detail);
  const end=job==='GM'?'ESI_COMBO_ZZ':'RSI_COMBO_ZZ';
  assert.equal(r.opener,opener,detail);
  assert.equal(r.physical.at(-1),end,detail);
  if (job!=='RF') assert.ok(r.physical.includes('RSI_COMBO_Z'),detail);
  assert.deepEqual(r.hits,[opener,'RSI_COMBO_Z',job==='GM'?'ESI_COMBO_ZZ':'RSI_COMBO_ZZ'],detail);
}

const play=await arena('center');
for (const job of ['LK','GM','RF']) {
  test(job+' claims a free jump, changes spike timing and converts before Roll',()=>{
    for (const phase of [0,1]) {
      const side=phase?1:-1;
      const low=play(job,95,4,phase,{side}),high=play(job,-140,19,phase,{side});
      for (const r of [low,high]) {
        assert.equal(r.wake,0);
        check(r,job,'RSI_JUMP_COMBO_X');
      }
      assert.ok(high.dive>low.dive);
      const chase=play(job,345,14,phase,{side});
      assert.equal(chase.wake,0);
      check(chase,job,'RSI_DASH_JUMP_COMBO_Z');
    }
  });
  test(job+' saves the orb beyond the opening route and Roll punishes a missed pickup',()=>{
    const far=play(job,685,9,0,{far:true});
    assert.equal(far.wake,undefined);
    assert.deepEqual(far.casts,[]);
    assert.deepEqual(play(job,125,19,0,{withdraw:true}).casts,[['target',21217]]);
  });
}

for (const [job,id] of [['LK',21008],['RF',24008]]) {
  test(job+' turns into a manual skill stop with no second spend',()=>{
    for (const phase of [0,1]) {
      const r=play(job,-125,19,phase,{manual:true});
      check(r,job,'RSI_JUMP_COMBO_X',[['bot',id]]);
      assert.equal(r.wake,undefined);
    }
  });
}

test('GM clears the overlapping roof before picking up the descending Raven',async()=>{
  const roof=await arena('roof');
  for (const side of [-1,1]) for (const phase of [0,1]) {
    const r=roof('GM',-145,29,phase,{side});
    assert.equal(r.wake,0,JSON.stringify(r));
    check(r,'GM','RSI_JUMP_COMBO_X');
    assert.deepEqual(roof('GM',-145,29,phase,{side,withdraw:true}).casts,[['target',24217]]);
  }
});

test('RF steps out of an overhang and keeps the pickup as LK crosses the lower lip',async()=>{
  const spiral=await arena('spiral');
  for (const phase of [0,1]) {
    assert.deepEqual(spiral('RF',-96,19,phase,{side:-1,withdraw:true}).casts,[['target',21217]]);
    for (const gap of [-86,-96,-104]) for (const lead of [14,16,19,24,28]) {
      const r=spiral('RF',gap,lead,phase,{side:-1});
      const detail=JSON.stringify({gap,lead,phase,r});
      assert.equal(r.wake,0,detail);
      assert.equal(r.first,'RIGHT',detail);
      assert.ok(r.beforeThaw && r.attempts>=30,detail);
      assert.ok(r.jab!=null && !r.recovered,detail);
      assert.deepEqual(r.casts,[],detail);
      // Body separation can push RF back over the upper shelf. Air Z
      // and its core hit can still carry into the same standing string.
      const open=gap===-86 ? 'RSI_JUMP_COMBO_Z' : 'RSI_JUMP_COMBO_X';
      assert.equal(r.opener,open,detail);
      assert.equal(r.physical.at(-1),'RSI_COMBO_ZZ',detail);
      assert.ok(r.hits.slice(0,-2).every(state=>state===open),detail);
      assert.deepEqual(r.hits.slice(-2),['RSI_COMBO_Z','RSI_COMBO_ZZ'],detail);
    }
  }
});

for (const low of [
  {scene:'peita-spiral-corridor-pvp',foe:'RF',x:-2995,y:1117,z:350,upper:2,escape:24217},
  {scene:'sander-garpai-rock-pvp',foe:'GM',x:-1769,y:2600,z:0,upper:0,escape:28217},
]) test('LK stays under the ceiling while catching '+low.foe+' dropping through the platform',async()=>{
  const play=await arena('drop',low);
  for (const phase of [0,1]) {
    const control=play('LK',103,0,phase,{withdraw:true});
    assert.deepEqual(control.casts,[['target',low.escape]]);
    for (const gap of [87,117]) for (const lead of [0,2]) {
      const r=play('LK',gap,lead,phase);
      const detail=JSON.stringify(r);
      assert.equal(r.wake,0,detail);
      assert.equal(r.first,'UP',detail);
      assert.equal(r.upper,undefined,detail);
      assert.ok(r.dive>low.y && r.dive<low.y+240,detail);
      assert.deepEqual(r.floors.slice(-2),[1,1],detail);
      check(r,'LK','RSI_JUMP_COMBO_X');
    }
  }
});
