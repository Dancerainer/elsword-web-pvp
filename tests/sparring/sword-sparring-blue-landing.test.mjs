import test from 'node:test';
import assert from 'node:assert/strict';
import {createSwordFlow} from '../../packages/combat-core/sword-sparring-flow.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

const routes={
  LK:['RSI_COMBO_X','RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ',
    'RSI_DASH_COMBO_X','RSI_JUMP_COMBO_X','RSI_COMBO_Z'],
  GM:['RSI_COMBO_X','RSI_COMBO_Z','ESI_COMBO_ZZ','ESI_COMBO_ZZZ','ESI_COMBO_SGM_ZZZX']
};

// Replay just the defender's challenge from the same first contact.
// If the attacker stops here, the chosen skill must actually come out.
function checkEscape(m,contact,skill,phase) {
  const {sim,match,advance,attacker,defender}=m;
  sim.restore(contact.state);
  match.restore(contact.round);
  let last=contact.last,previous=[];
  for (let n=0;n<100;n++) {
    const keys=n%2===phase?[skill.key]:[];
    const events=advance({[attacker.id]:packet([],last),[defender.id]:packet(keys,previous)});
    last=[];
    previous=keys;
    const cast=events.find(e=>e.type==='skillStarted' && e.actorId===defender.id);
    if (cast) return assert.equal(cast.skillId,skill.skillId);
  }
  assert.fail('RF could not cast '+skill.skillId+' after the attacker stopped');
}

for (const [job,route] of Object.entries(routes)) {
  test(job+' lands a blue X and clears knockdown against a funded RF',async()=>{
    const m=await opening('elder-wally-castle-center-stage4',675307,[job,'RF'],0,1,false);
    const {sim,match,advance,map,policy}=m;
    for (const [slot,id] of [[6,24217],[0,24010]]) for (const phase of [0,1]) {
      sim.restore(m.initial);
      match.restore(m.round);
      const a=sim.actor(m.attacker.id),rf=sim.actor(m.defender.id),ai=policy(a);
      const skill=sim.skillAvailability(rf.id,slot);
      assert.equal(skill.skillId,id);
      const hits=[];
      let events=[],previous=[],contact,attempts=0,landed=false;
      const message=()=>JSON.stringify({job,id,phase,hits,attempts});
      for (let tick=0;tick<850 && hits.length<route.length;tick++) {
        if (match.state.phase!=='fight') {events=advance();continue;}
        const input=ai.input(a,rf,events,map);
        const press=contact && (tick-contact.tick-1)%2===phase;
        const keys=press?[skill.key]:[];
        if (press) attempts++;
        const kd=rf.knockdown.now;
        const airborne=!a.grounded;
        events=advance({[a.id]:input,[rf.id]:packet(keys,previous)});
        previous=keys;
        if (airborne && a.grounded) landed=true;
        for (const e of events) {
          if (e.type==='skillStarted') assert.fail('Unexpected cast '+e.skillId+' '+message());
          if (e.type!=='hit' || !(e.amount>0) || e.actorId!==a.id || e.targetId!==rf.id ||
              e.origin?.kind!=='character') continue;
          assert.ok(!e.guarded && !e.countered,message());
          const move=e.origin.state;
          assert.equal(move,route[hits.length],message());
          hits.push(move);
          if (!contact) {
            assert.ok(landed && a.grounded && rf.grounded && a.lineId===rf.lineId,message());
            assert.equal(a.wayOfSword.state,1,message());
            assert.ok(a.wayOfSword.point>0,message());
            rf.mp=rf.mpMax;
            contact={tick,state:sim.snapshot(),round:match.snapshot(),last:input.held};
          }
          if (move==='RSI_JUMP_COMBO_X' || move==='ESI_COMBO_SGM_ZZZX') {
            assert.ok(kd>0,message());
            assert.equal(rf.knockdown.now,0,message());
          }
        }
        assert.ok(!rf.knockdown.activated,message());
      }
      assert.deepEqual(hits,route,message());
      assert.ok(attempts>30 && a.wayOfSword.point>0,message());
      checkEscape(m,contact,skill,phase);
    }
  });
}

test('A late landing X yields to an air catch, a turn, a loaded defender or a broken lane',()=>{
  for(const facing of [1,-1]) {
    const map={lines:[{lineId:7,start:[-1050,720,0],end:[1050,720,0],type:0}]};
    const self={id:'sword',professionId:'LK',state:'RSI_JUMP_UP',x:-135*facing,y:704,z:0,
      facing,vx:510*facing,vy:460,hp:100,mp:5,wayOfSword:{state:0,point:0},
      manaBreak:{minimumCharge:100},grounded:false};
    const foe={id:'raven',state:'RSI_WAIT',facing,x:0,y:720,z:0,vx:0,grounded:true,lineId:7,
      hp:100,hpMax:100,mp:5,manaBreak:{minimumCharge:100},knockdown:{now:0,max:100}};
    for (const threat of [{grounded:false,lineId:null,state:'RSI_JUMP_UP'}, {facing:-facing},
      {mp:100}, {superArmor:true}, {worldStop:10}, {state:'RSI_COMBO_Z'}, {z:120}]) {
      const flow=createSwordFlow(true,()=>null);
      const toward=facing===1?'RIGHT':'LEFT';
      assert.deepEqual(flow.keys(self,foe,map,1,[],['Z'],[]),[toward,'DOWN']);
      assert.equal(flow.keys(self,{...foe,...threat},map,2,[toward,'DOWN'],['Z'],[]),null);
      assert.equal(flow.keys(self,foe,map,3,[],[],[]),null);
    }
    const flow=createSwordFlow(true,()=>null);
    const short={lines:[{...map.lines[0],start:[-300,720,0],end:[300,720,0]}]};
    assert.equal(flow.keys(self,foe,short,1,[],['Z'],[]),null);
    assert.equal(flow.keys({...self,wayOfSword:{state:1,point:500}},foe,map,2,[],['Z'],[]),null);
  }
});

// Normal MP and skills throughout. Raven can try to escape after the
// first contact. Track the actual gauge activation, beyond the first X.
for (const job of Object.keys(routes)) {
  test(job+' activates blue before red from a neutral gauge on the castle platforms',async()=>{
    const m=await opening('elder-wally-castle-center-stage4',675307,[job,'RF'],0,1,false);
    const {sim,match,advance,map,attacker:a,defender:rf,attack}=m;
    const step=sim.skillAvailability(rf.id,6);
    assert.equal(step.skillId,24217);
    let events=[],last=[],hits=0,frames=0;
    assert.equal(a.wayOfSword.state,0);
    for (let t=0;t<2700 && Math.abs(a.wayOfSword.state)!==2;t++) {
      if (match.state.phase!=='fight') {events=advance();continue;}
      const keys=hits && frames%2===0?[step.key]:[];
      events=advance({[a.id]:attack.input(a,rf,events,map),[rf.id]:packet(keys,last)});
      last=keys;
      frames++;
      for (const e of events) {
        if (e.type==='hit' && e.actorId===a.id && e.targetId===rf.id && e.amount>0) hits++;
        if (e.type==='skillStarted' && e.actorId===rf.id) assert.fail('Shadow Step on frame '+frames);
      }
    }
    assert.ok(hits>0);
    assert.equal(a.wayOfSword.state,2);
  });
}
