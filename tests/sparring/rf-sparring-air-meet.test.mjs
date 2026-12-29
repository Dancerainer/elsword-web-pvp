import assert from 'node:assert/strict';
import test from 'node:test';
import {createAirMeet} from '../../packages/combat-core/rf-sparring-air-meet.mjs';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';

test('RF leaves separated arcs, protected targets and other inputs alone',()=>{
  const ai=createAirMeet();
  const rf={id:'r',professionId:'RF',hp:100,x:0,y:100,z:0,vx:1250,vy:1550,
    state:'RSI_DASH_JUMP',facing:1,grounded:false};
  const foe={...rf,id:'s',professionId:'GM',x:460,vx:-1250,facing:-1};
  const propose=(change={},held=['RIGHT'])=>ai.keys(rf,{...foe,...change},1,[],held,[]);
  for(const change of [{y:190},{vy:2600},{vx:-340},{x:600},{x:290},{z:70},
      {invincible:true},{superArmor:true},{worldStop:.5},{manaBreak:{pendingDown:true}}])
    assert.equal(propose(change),null);
  assert.equal(propose({},['DOWN']),null);
  assert.equal(propose({},['AWAKEN']),null);
  assert.deepEqual(propose(),['RIGHT','Z']);
  ai.reset();
  assert.deepEqual(propose(),['RIGHT','Z']);
});

// Start at the real opposing spawns. Fund Roll or Dodge on the first
// confirmed cut, then mash it on alternating frames through ZZXX.
// Releasing the pursuit after contact must allow the same escape.
for(const [pair,seed] of [[['RF','LK'],18008],[['GM','RF'],18709]])for(const reverse of [false,true]){
  const job=pair.find(p=>p!=='RF');
  test('RF meets '+job+' in the air and closes the slope before an escape, reverse '+reverse,async()=>{
    const m=await opening('elder-wally-castle-roof-stage4',seed,pair,pair.indexOf('RF'),1,reverse);
    const {sim,advance,map,match,policy,initial,round}=m;
    const drills=[0,1].flatMap(phase=>[[phase,false,0],[phase,true,0]]);
    // Vary separation in flight before either controller swings.
    if (job==='GM') for (const shift of [-30,-20,-10,30,40]) drills.push([0,false,shift]);
    for(const [phase,release,shift] of drills){
      sim.restore(initial);
      match.restore(round);
      const r=sim.actor(m.attacker.id),s=sim.actor(m.defender.id);
      const attack=policy(r),defend=policy(s),escape=sim.skillAvailability(s.id,0);
      assert.equal(escape.skillId,job==='LK'?21217:28217);
      let events=[],prior=[],previous=[],spent=false,escaped,attempts=0,exposed=false;
      const hits=[];
      while(match.state.phase!=='fight') events=advance();
      for(let t=0;t<240;t++){
        if(t===37 && shift)r.x+=shift*r.facing;
        const live=hits.length>0,press=t%2===phase;
        const x=live && release?packet([],previous):attack.input(r,s,events,map);
        const y=live?packet(press?[escape.key]:[],prior):defend.input(s,r,events,map);
        previous=x.held;
        prior=y.held;
        if(live && press)attempts++;
        if(live && sim.skillAvailability(s.id,0).available)exposed=true;
        events=advance({[r.id]:x,[s.id]:y});
        for(const e of events){
          if(e.type==='skillStarted' && e.actorId===s.id)escaped=e.skillId;
          if(e.type==='skillStarted' && e.actorId===r.id)spent=true;
          if(e.type!=='hit' || e.amount<=0 || e.countered || e.guarded)continue;
          if(e.actorId===s.id && e.targetId===r.id)assert.fail('RF lost the crossing');
          if(e.actorId!==r.id || e.targetId!==s.id || !e.origin?.state)continue;
          if(!hits.length)s.mp=220;
          hits.push(e.origin.state);
        }
        if(escaped || hits.at(-1)==='RSI_COMBO_ZZXX')break;
      }
      const msg=JSON.stringify({phase,release,shift,hits,escaped,attempts,exposed,spent});
      if(release){
        assert.equal(escaped,escape.skillId,msg);
        continue;
      }
      assert.equal(hits[0],'RSI_DASH_JUMP_COMBO_Z',msg);
      if(!shift)assert.equal(hits[1],'RSI_DASH_JUMP_COMBO_Z',msg);
      assert.deepEqual(hits.slice(-3),['RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX'],msg);
      assert.ok(attempts>45 && !escaped && !exposed && !spent,msg);
    }
  });
}
