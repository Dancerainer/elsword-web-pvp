import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createGmFrozenPickup} from '../../packages/combat-core/gm-sparring-frozen-pickup.mjs';

test('GM turns under frozen Raven and takes his landing with 82X and confirmed Z pressure',async()=>{
  const {sim,map,match,advance,policy,attacker:gm,defender:rf}=
    await opening('elder-druid-forest-stage-pvp',834517,['GM','RF'],0,1,false);
  while (match.state.phase!=='fight') advance();
  // Trigger a real Awakening under the descent instead of injecting a stop.
  Object.assign(gm,{x:7912,y:231.4,z:0,facing:1,grounded:true,lineId:15,lastTouchLineId:15,mp:122});
  gm.awakening.orbs=1;
  sim.enter(gm,'RSI_WAIT','opposite landing');
  sim.enter(rf,'RSI_JUMP_DOWN','falling overhead');
  Object.assign(rf,{x:7894,y:575,z:0,vx:-529,vy:-152,facing:-1,grounded:false,
    lineId:null,lastTouchLineId:15,mp:200});
  const idle=packet([],[]);
  let initial;
  for (let i=0;i<80;i++) {
    initial=advance({[gm.id]:i?idle:packet(['AWAKEN'],[]),[rf.id]:idle});
    if (gm.awakening.remaining>0 && gm.state==='RSI_WAIT') break;
  }
  assert.ok(gm.awakening.remaining>0 && gm.state==='RSI_WAIT' && gm.facing*(rf.x-gm.x)<0);
  assert.equal(rf.sourceStopQueues.world.at(-1)?.sourceId,gm.id);
  assert.ok(rf.worldStop>.45 && rf.y-gm.y>300);
  const start=sim.snapshot(),round=match.snapshot();
  const choose=(foe,stage=map)=>createGmFrozenPickup().keys(gm,foe,initial,stage,0,[],null);
  assert.deepEqual(choose(rf),['LEFT']);
  for (const override of [{superArmor:true},{worldStop:.15},{y:gm.y+95},{z:gm.z+100},
      {sourceStopQueues:{world:[{sourceId:rf.id,remaining:.6}]}}]) {
    assert.equal(choose({...rf,...override}),null);
  }
  // The recovery carries Raven beyond the original lane's left edge.
  const source=map.lines.find(l=>l.lineId===gm.lineId);
  assert.equal(choose(rf,{...map,lines:map.lines.filter(l=>l.lineId!==source.beforeLine)}),null);

  function challenge(dx,dy,key,phase,pressure) {
    sim.restore(start);
    match.restore(round);
    const p=sim.actor(gm.id),q=sim.actor(rf.id),ai=policy(p);
    q.x+=dx;
    q.y+=dy;
    let events=initial,last=[];
    const hits=[];
    for (let t=0;t<95;t++) {
      const keys=t%2===phase?[key]:[];
      const frozen=q.worldStop>0;
      events=advance({[p.id]:pressure?ai.input(p,q,events,map):idle,[q.id]:packet(keys,last)});
      last=keys;
      for (const e of events) {
        if (e.actorId===q.id && e.type==='skillStarted') return e.skillId;
        assert.notEqual(e.type,'skillStarted');
        if (e.type!=='hit' || !(e.amount>0)) continue;
        assert.ok(e.actorId===p.id && !e.guarded && !e.countered);
        if (!hits.length) assert.ok(frozen && p.facing===-1);
        hits.push(e.origin?.state);
      }
      if (hits.length) assert.match(q.state,/^RSI_DAMAGE_/);
      if (hits.length===4) break;
    }
    return hits;
  }
  for (const [key,id] of [['A',24010],['D',24203]]) for (const phase of [0,1]) {
    for (const [dx,dy] of [[-20,15],[0,0],[20,-15]]) {
      const label=JSON.stringify({key,phase,dx,dy});
      assert.equal(challenge(dx,dy,key,phase,false),id,label);
      assert.deepEqual(challenge(dx,dy,key,phase,true),
        ['RSI_JUMP_COMBO_X','RSI_COMBO_Z','ESI_COMBO_ZZ','ESI_COMBO_ZZZ'],label);
    }
  }
});
