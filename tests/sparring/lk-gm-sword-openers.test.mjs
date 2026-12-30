import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,packet,roofRush} from './rf-sparring-recovery-fixture.mjs';

const roof='elder-wally-castle-roof-stage4',center='elder-wally-castle-center-stage4';
const rising=['RSI_DASH_JUMP_COMBO_X','ESSI_KNIGHT_DASH_JUMP_COMBO_X2',
  'RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ'];
const scenarios=[
  ...[true,false].map(reverse=>[roof,18008,['RF','LK'],reverse,0,rising]),
  ['sander-garpai-rock-pvp',20111,['RF','LK'],true,0,
    ['ESSI_KNIGHT_DASH_JUMP_COMBO_X2','RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ']],
  [center,21513,['LK','GM'],true,0,
    ['RSI_DASH_JUMP_COMBO_X','ESI_DASH_JUMP_COMBO_SSK_XX','RSI_COMBO_X','ESI_COMBO_XX']],
  [center,22214,['RF','LK'],true,200,
    ['RSI_DASH_JUMP_COMBO_X','ESSI_KNIGHT_DASH_JUMP_COMBO_X2','RSI_COMBO_Z','RSI_COMBO_ZZ']]
];

// Run from team spawns. Only grant the defender MP after
// a character hit starts the combo. Passive effects alone confer no stun
// guarantee and are never credited as one of the required attacks.
for(const [stage,seed,pair,reverse,from,expected] of scenarios) {
  test(pair[1]+' builds blue against '+pair[0]+' on '+stage+', reverse '+reverse, async()=>{
    const m=await opening(stage,seed,pair,1,1,reverse);
    const {sim,map,match,advance,initial,round,policy}=m;
    for(const phase of [0,1])for(const stop of [false,true]){
      sim.restore(initial);
      match.restore(round);
      const a=sim.actor(m.attacker.id),b=sim.actor(m.defender.id);
      const attack=policy(a);
      const defend=stage===roof ? roofRush(Math.sign(a.x-b.x),reverse?33:31,reverse?48:47) : policy(b);
      const slot=b.professionId==='RF'?6:0;
      const escape=sim.skillAvailability(b.id,slot);
      assert.equal(escape.skillId,b.professionId==='RF'?24217:21217);
      let events=[],prior=[],prev=[],escaped,attempts=0,exposed=false,spent=false;
      const strikes=[];
      for(let t=0;t<from+360;){
        if(match.state.phase!=='fight'){events=advance();continue;}
        const live=strikes.length>0;
        const x=stop && live ? packet([],prev) : attack.input(a,b,events,map);
        const press=t%2===phase;
        let y=live ? packet(press?[escape.key]:[],prior) : defend.input(b,a,events,map);
        // Replay LK's original dash across the lip. The new 66X intercept
        // wins this clash before GM can demonstrate her rising opener.
        if (!live && a.professionId==='GM' && a.state==='RSI_JUMP_UP' &&
            b.state==='RSI_DASH' && b.y>a.y && y.pressed.includes('X'))
          y=packet([b.facing>0?'RIGHT':'LEFT'],prior);
        if(live && press)attempts++;
        if(live && sim.skillAvailability(b.id,slot).available)exposed=true;
        events=advance({[a.id]:x,[b.id]:y});
        prior=y.held;
        prev=x.held;
        if(t++<from)continue;
        for(const e of events){
          if(e.type==='skillStarted' && e.actorId===b.id)escaped=e.skillId;
          if(e.type==='skillStarted' && e.actorId===a.id)spent=true;
          if(e.type!=='hit' || e.amount<=0 || e.actorId!==a.id || e.targetId!==b.id ||
              !e.origin?.state || e.guarded || e.countered)continue;
          if(!strikes.length)b.mp=220;
          strikes.push(e.origin.state);
        }
        if(escaped || strikes.length>=expected.length)break;
      }
      const msg=JSON.stringify({strikes,escaped,phase,attempts,exposed,spent});
      if(stop){
        assert.equal(escaped,escape.skillId,msg);
        continue;
      }
      assert.deepEqual(strikes,expected,msg);
      assert.ok(!spent && attempts>15 && !escaped && !exposed,msg);
      assert.ok(a.wayOfSword.point>700);
      if(stage===roof)assert.ok(a.grounded && b.grounded && a.lineId===b.lineId);
    }
  });
}
