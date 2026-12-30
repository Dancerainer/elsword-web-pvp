import test from 'node:test';
import assert from 'node:assert/strict';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {fixture,packet} from './openers-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';

test('credit the jab effect only to its actual owner and collision',()=>{
  const read=createCommandContacts();
  const spawn={type:'effectStarted',name:'DamageEffect_RF_COMBO_Z',setName:'EffectSet_RF_COMBO_Z',
    effectId:9,actorId:'rf',skillId:null};
  const contact={type:'hit',origin:{kind:'effect',id:9},amount:1200,actorId:'rf'};
  assert.equal(read(contact),null);
  read(spawn);
  for (const change of [{guarded:true},{countered:true},{actorId:'other'},{amount:0},
    {origin:{kind:'effect',id:9,skillId:24032}},{origin:{kind:'effect',id:8}}])
    assert.equal(read({...contact,...change}),null);
  assert.equal(read(contact),'RSI_COMBO_Z');
  read({...spawn,name:'unknown'});
  assert.equal(read(contact),null);
});

async function setup(dir) {
  const top=dir===1?0:8,lower=dir===1?6:7;
  const arena=await fixture('elder-wally-castle-roof-stage4',top);
  const {sim,map,me:rf,target:lk}=arena('RF',120,1235,dir,290,'LK');
  for (let i=0;i<25;i++) sim.step(1/60,{},{snapshot:false});
  rf.awakening.orbs=1;
  lk.mp=240;
  rf.facing=-dir;
  const start=sim.snapshot();
  return (room,gap,phase,stopAt=0)=>{
    sim.restore(start);
    const me=sim.actor('ai'),foe=sim.actor('foe'),roll=sim.skillAvailability(foe.id,0);
    assert.equal(roll.skillId,21217);
    const ai=createSparringAI('RF',{seed:2016,skillAvailability:i=>sim.skillAvailability(me.id,i),
      combatProfile:p=>sim.profileFor(p)});
    const edge=map.lines.find(l=>l.lineId===top)[dir===1?'end':'start'];
    const read=createCommandContacts(),hits=[];
    let events=[],prev=[],placed=false,attempts=0;
    for (let i=0;i<350;i++) {
      // Use the last part of an actual Awakening stop. Only the
      // crossover pose is set up. Both landings are simulated.
      if (i>0 && !placed && me.state==='RSI_WAIT') {
        assert.ok(foe.worldStop>.4);
        placed=true;
        const x=edge[0]-room*dir;
        Object.assign(me,{x:x-gap*dir,facing:-dir});
        sim.enter(foe,'RSI_JUMP_UP','rising across the ledge');
        Object.assign(foe,{x,y:edge[1]+6,grounded:false,lineId:null,lastTouchLineId:top,
          facing:-dir,vx:-1157*dir,vy:1334});
      }
      const input=i===0 ? packet(['AWAKEN']) : stopAt && hits.length>=stopAt ?
        packet([]) : ai.input(me,foe,events,map);
      const held=placed && i%2===phase ? [roll.key] : [];
      if (held.length) attempts++;
      const ice=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===me.id;
      const kd=foe.knockdown.now;
      sim.step(1/60,{ai:input,foe:packet(held,prev)},{snapshot:false});
      prev=held;
      events=sim.drainEvents();
      for (const e of events) {
        if (e.type==='skillStarted') {
          assert.ok(e.actorId===foe.id && e.skillId===roll.skillId,'RF must save its skills');
          return 'roll';
        }
        const command=read(e);
        if (command && e.actorId===me.id && e.targetId===foe.id) {
          if (!hits.length) assert.ok(ice);
          if (command==='RSI_JUMP_COMBO_X') assert.ok(kd>0 && foe.knockdown.now===0);
          if (hits.length===6) assert.ok(me.lineId===lower && foe.lineId===lower);
          hits.push(command);
        }
      }
      if (foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING') return 'down';
      if (hits.length>=9) {
        assert.ok(attempts>75);
        return hits;
      }
    }
    assert.fail('The lower landing did not resolve');
  };
}

for (const dir of [1,-1]) {
  test('RF turns for Z and resets knockdown on the lower roof against repeated Roll, side '+dir,async()=>{
    const run=await setup(dir);
    const loop=['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX'];
    for (const phase of [0,1]) {
      assert.equal(run(14,119,phase,1),'roll');
      assert.equal(run(14,119,phase,4),'down');
      for (const [room,gap] of [[6,129],[14,119],[30,109]])
        assert.deepEqual(run(room,gap,phase),[...loop,'RSI_JUMP_COMBO_X',...loop]);
    }
  });
}
