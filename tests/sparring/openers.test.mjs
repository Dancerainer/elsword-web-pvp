import {opening,roofRush} from './rf-sparring-recovery-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createOpeners} from '../../packages/combat-core/sparring-openers.mjs';
import {createRfArmoredDash} from '../../packages/combat-core/rf-sparring-armored-dash.mjs';
import {arena,garpai,packet} from './openers-fixture.mjs';

// Enter a real dash with two direction edges. Hand control to the complete
// policy while both fighters are still grounded on the castle center floor.
function approach(job,gap,side,mp=0,end=300) {
  const stage=arena(job,gap,end,side,mp);
  const {sim,me}=stage;
  const direction=side>0?'RIGHT':'LEFT';
  for (let i=0;i<22;i++) sim.step(1/60,{},{snapshot:false});
  let previous=[];
  for (const held of [[direction],[],[direction],[direction]]) {
    sim.step(1/60,{ai:packet(held,previous)},{snapshot:false});
    previous=held;
  }
  sim.drainEvents();
  assert.equal(me.state,'RSI_DASH');
  const options={seed:2016,skillAvailability:i=>sim.skillAvailability(me.id,i),combatProfile:a=>sim.profileFor(a)};
  return {...stage,options,previous};
}

function exercise(job,gap,side,mp=0,end) {
  const {sim,me,target,map,options}=approach(job,gap,side,mp,end);
  const controller=createSparringAI(job,options);
  const hits=[],armored=new Set();
  let events=[],minMp=Infinity,peak=0;
  for (let i=0;i<125;i++) {
    const input=controller.input(me,target,events,map);
    sim.step(1/60,{ai:input},{snapshot:false});
    events=sim.drainEvents();
    minMp=Math.min(minMp,me.mp);
    peak=Math.max(peak,me.wayOfSword?.point??0);
    if (me.superArmor) armored.add(me.state);
    if (events.some(e=>e.type==='hit' && e.actorId===me.id && e.targetId===target.id && e.amount>0))
      hits.push(me.state);
    assert.ok(!target.state.includes('AIR_DOWN_LANDING'));
  }
  return {hits,armored,minMp,peak};
}

for (const side of [-1,1]) {
  test('LK banks blue on the outer X approach and catches with the armored follow-up, side '+side,()=>{
    const {hits,armored,peak}=exercise('LK',710,side);
    assert.ok(hits.includes('ESSI_ELK_DASH_COMBO_XX'));
    assert.ok(hits.includes('ESSI_ELK_DASH_COMBO_XXX'));
    assert.ok(armored.has('ESSI_ELK_DASH_COMBO_XX'));
    assert.ok(peak>0);
    assert.ok(hits.some(state=>state==='RSI_COMBO_Z' || state==='RSI_COMBO_X'),hits.join(','));
  });
  test('LK pushes with the armored Z branch at shorter reach, side '+side,()=>{
    const {hits,armored}=exercise('LK',440,side);
    assert.equal(hits[0],'RSI_DASH_COMBO_Z');
    for (const attack of ['ESSI_ESK_DASH_COMBO_ZX','ESSI_ESK_DASH_COMBO_ZXX']) {
      assert.ok(armored.has(attack));
      assert.ok(hits.includes(attack));
    }
  });
  test('GM waits for the armored strike and converts with a standing X, side '+side,()=>{
    const {hits,armored,peak}=exercise('GM',520,side);
    assert.ok(armored.has('ESI_DASH_COMBO_SGM_XX_ATTACK'));
    assert.deepEqual(hits.slice(0,2),['ESI_DASH_COMBO_SGM_XX_ATTACK','ESI_COMBO_X']);
    assert.ok(peak>0);
  });
  test('RF carries 270 units to the wall and lifts the falling opponent with Z, side '+side,()=>{
    const {hits,armored}=exercise('RF',430,side,0,1730);
    assert.ok(armored.has('RSI_OVER_TAKER_DASH_COMBO_ZX'));
    assert.deepEqual(hits.slice(0,3),['RSI_DASH_COMBO_Z','RSI_OVER_TAKER_DASH_COMBO_ZX','RSI_COMBO_Z']);
  });
  test('Mortal Blow hits outside the short approach and leaves one Mana Break, side '+side,()=>{
    const {hits,minMp}=exercise('LK',810,side,205);
    assert.equal(hits[0],'ESSI_SA_ESK_MORTAL_BLOW');
    assert.ok(hits.includes('RSI_DASH_COMBO_Z'));
    assert.ok(minMp>=100);
  });
}

test('do not spend the last break, challenge a protected target or push off a short floor',()=>{
  const {me,target,map,options,previous}=approach('LK',870,1,160);
  const policy=createOpeners(options);
  const start=()=>policy.keys(me,target,map,1,previous,['RIGHT'],[]);
  assert.equal(start(),null);
  me.mp=260;
  target.superArmor=true;
  assert.equal(start(),null);
  target.superArmor=false;
  target.mp=30;
  assert.equal(start(),null);
  target.mp=0;
  assert.deepEqual(start(),['E']);
  const edge=approach('LK',440,1,0,1900);
  assert.equal(createOpeners(edge.options).keys(edge.me,edge.target,edge.map,1,edge.previous,['RIGHT'],[]),null);
});

test('the longer RF carry needs a stationary opponent and a reachable wall',()=>{
  for (const end of [300,1730]) {
    const {me,target,map,previous}=approach('RF',430,1,0,end);
    if (end===1730) target.vx=200;
    assert.equal(createRfArmoredDash().keys(me,target,[],map,previous),null);
  }
});

for (const [stage,name] of [[arena,'Wally Castle Center'],[garpai,'Garpai Rock']]) {
  for (const job of ['LK','GM']) {
    test(job+' intercepts the opposing dash jump and earns blue on '+name,()=>{
      const {sim,me,target,map}=stage(job,1480,740);
      const create=actor=>createSparringAI(actor.professionId,{
        seed:2016,skillAvailability:i=>sim.skillAvailability(actor.id,i),combatProfile:a=>sim.profileFor(a),
      });
      const attack=create(me),defense=create(target);
      let events=[],first=null,peak=0;
      // Use the same initial run on each stage. Both controllers choose
      // their own jump and all subsequent commands.
      for (let i=0;i<57;i++) {
        const run=dir=>packet(i===1?[]:[dir],i===0 || i===2?[]:[dir]);
        const input=i<18 ? {ai:run('RIGHT'),foe:run('LEFT')} : {
          ai:attack.input(me,target,events,map),foe:defense.input(target,me,events,map),
        };
        sim.step(1/60,input,{snapshot:false});
        events=sim.drainEvents();
        if (!first && events.some(e=>e.type==='hit' && e.amount>0)) {
          const hit=events.find(e=>e.type==='hit' && e.amount>0);
          first={id:hit.actorId,state:me.state};
        }
        peak=Math.max(peak,me.wayOfSword.point);
      }
      assert.deepEqual(first,{id:me.id,state:job==='LK'?'ESSI_KNIGHT_DASH_JUMP_COMBO_X2':'ESI_DASH_JUMP_COMBO_SSK_XX'});
      assert.ok(peak>0);
    });
  }
}

const roof='elder-wally-castle-roof-stage4', rock='sander-garpai-rock-pvp';
// These starts cover a crest, a rising crossing, a descending crossing
// and a rush underneath a jump. The roof uses a fixed RF rush.
for (const [scene,seed,pair,reversed] of [
  [roof,17307,['LK','GM'],false],
  [roof,18008,['RF','LK'],true],
  [roof,18709,['GM','RF'],false],
  [rock,20111,['RF','LK'],false],
  [rock,20812,['GM','RF'],true],
]) {
  const index=pair[0]==='RF'?1:0;
  test(pair[index]+' opens toward blue against a rush on '+scene+' seed '+seed,async()=>{
    const {map,attacker,defender,attack,defend,advance,match}=await opening(scene,seed,pair,index,1,reversed);
    const rush=scene===roof && defender.professionId==='RF' ?
      roofRush(Math.sign(attacker.x-defender.x),33,attacker.professionId==='GM'?40:48) : null;
    let events=[],opener=null,confirmed=false;
    for(let tick=0;tick<545 && !confirmed;tick++) {
      if(match.state.phase!=='fight'){events=advance();continue;}
      events=advance({
        [attacker.id]:attack.input(attacker,defender,events,map),
        [defender.id]:rush && !opener ? rush.input() : defend.input(defender,attacker,events,map),
      });
      for(const event of events) {
        if(event.type!=='hit' || !(event.amount>0))continue;
        if(!opener) {
          assert.equal(event.actorId,attacker.id);
          assert.match(attacker.state,/COMBO_.*X/);
          opener=attacker.state;
        }
        if(event.actorId===attacker.id && attacker.wayOfSword.point>700)confirmed=true;
      }
    }
    assert.ok(confirmed,'connect before the opponent and leave neutral toward blue');
  });
}
