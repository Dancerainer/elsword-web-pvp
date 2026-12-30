import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {lkCutClimb} from '../../packages/combat-core/lk-sparring-rising-guard-catch.mjs';

test('LK intercepts the returning high jump through the second deck without spending Iron Body',async()=>{
  const {sim,match,attacker,defender,map,advance,policy}=
    await opening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1,true);
  while (match.state.phase!=='fight') advance();
  const start=sim.snapshot(),round=match.snapshot();
  function replay({offset=0,slot=2,phase=0,hp=200000,respond=true}={}) {
    sim.restore(start);
    match.restore(round);
    const rf=sim.actor(attacker.id),lk=sim.actor(defender.id);
    Object.assign(rf,{lineId:2,lastTouchLineId:2,x:969+offset,y:3080,z:0,facing:1,mp:220,hp,forceInvincible:.3});
    Object.assign(lk,{lineId:9,lastTouchLineId:9,x:965+offset,y:3560,z:0,facing:-1,mp:236,hp:119844});
    const brain=policy(lk),escape=sim.skillAvailability(rf.id,slot);
    assert.equal(escape.skillId,slot===2?24203:24217);
    let previous=[],events=[],attempts=0;
    const hits=[],skills=[];
    for (let n=0;n<120;n++) {
      // Dash jump away and immediately reverse. Hand control to LK
      // on the first vulnerable sample, before RF reaches the deck.
      const mash=n>=32 && n%2===phase;
      const move=n===1?[]:n===3?['LEFT','UP']:n<8?['LEFT']:n<25?['RIGHT']:
        n===25?['Z']:mash?[escape.key]:[];
      const input=n<20 || !respond?packet([],[]):brain.input(lk,rf,events,map);
      if (n===20 && respond) {
        assert.ok(rf.y<lk.y && rf.vy>0 && !rf.invincible);
        assert.deepEqual(input.pressed,['Z']);
        const keys=(patch,stage=map)=>lkCutClimb(lk,{...rf,...patch},stage,[],['D'],'D');
        for (const change of [{invincible:true},{forceInvincible:.1},{superArmor:true},{vy:-50},
          {z:rf.z+100},{skillId:24203},{facing:lk.facing},{lastTouchLineId:null},
          {state:'RSI_JUMP_COMBO_Z'},{awakening:{remaining:1}}]) assert.equal(keys(change),null);
        assert.equal(keys({},{lines:[]}),null);
      }
      if (mash) attempts++;
      events=advance({[rf.id]:packet(move,previous),[lk.id]:input});
      previous=move;
      for (const event of events) {
        if (event.type==='skillStarted') skills.push(event.skillId);
        if (event.type!=='hit' || event.amount<=0 || !respond) continue;
        assert.equal(event.actorId,lk.id);
        assert.equal(event.targetId,rf.id);
        assert.ok(!event.guarded && !event.countered);
        if (event.origin?.kind==='character') hits.push(event.origin.state);
      }
      if (!rf.hp || hits.length===5 || skills.length) break;
    }
    return {hp:rf.hp,skills,hits,attempts};
  }
  for (const offset of [-30,0,30]) {
    const finish=replay({offset,hp:796});
    assert.equal(finish.hp,0);
    assert.deepEqual(finish.skills,[]);
  }
  for (const slot of [2,6]) for (const phase of [0,1]) {
    const result=replay({slot,phase});
    assert.ok(result.attempts>30);
    assert.deepEqual(result.skills,[]);
    assert.deepEqual(result.hits,['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ',
      'RSI_JUMP_COMBO_X','RSI_COMBO_Z']);
    assert.deepEqual(replay({slot,phase,respond:false}).skills,[slot===2?24203:24217]);
  }
});
