import test from 'node:test';
import assert from 'node:assert/strict';
import {arena,packet} from './openers-fixture.mjs';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';

function drill(job) {
  const {sim,map}=arena('GM',95,300,1,0,job);
  const start=sim.snapshot();
  return (side,{lag=0,release,phase=0,early=false,abandon=false}={})=>{
    sim.restore(start);
    const me=sim.actor('ai'),foe=sim.actor('foe');
    me.x*=side;
    foe.x*=side;
    me.facing=side;
    foe.facing=-side;
    foe.mp=230;
    const ai=createSparringAI('GM',{seed:2016,skillAvailability:i=>sim.skillAvailability(me.id,i),
      combatProfile:p=>sim.profileFor(p)});
    const slot=job==='LK'?0:6;
    let prev=[],last=[],events=[],first,hit,free,charge,wait,skill,cost,gap=false;
    for(let t=0;t<162;t++){
      const input=ai.input(me,foe,events,map);
      if(hit!=null && me.state==='RSI_WAIT' && free==null){
        free=t;
        charge=foe.manaBreak.charge;
      }
      const startMash=free!=null && release!=null && t>=free+release;
      const key=sim.skillAvailability(foe.id,slot);
      if(hit!=null && key.available)gap=true;
      const enemy=startMash ? (t%2===phase?[key.key]:[]) : first!=null && t>first+lag?['Z']:[];
      const mine=free!=null && (abandon || early)?packet(abandon?[]:['Z'],last):input;
      if(free!=null && mine.pressed.includes('Z'))wait??=t-free;
      sim.step(1/60,{ai:mine,foe:packet(enemy,prev)},{snapshot:false});
      prev=enemy;
      last=mine.held;
      events=sim.drainEvents();
      let jab=false;
      for(const e of events) {
        if(e.type==='skillStarted' && e.actorId===foe.id)skill=e.skillId;
        if(e.type==='manaBreakTriggered' && e.actorId===foe.id)cost=e.cost;
        if(e.type!=='hit' || e.actorId!==me.id || e.targetId!==foe.id ||
            e.amount<=0 || e.guarded || e.countered)continue;
        first??=t;
        if(e.origin?.state==='ESI_DASH_COMBO_SSK_ZZ')hit=t;
        if(free!=null && e.origin?.state==='RSI_COMBO_Z')jab=true;
      }
      if(jab || skill)return {jab,charge,wait,gap,skill,cost,t};
    }
    assert.fail('Missing dash pickup or escape');
  };
}

for(const job of ['LK','RF'])test('GM varies a payable jab without leaving a gap against '+job,()=>{
  const run=drill(job);
  for(const side of [1,-1]) {
    const full=run(side),early=run(side,{early:true});
    assert.ok(full.jab && full.charge>=100 && !full.gap && full.cost>early.cost+14,JSON.stringify(full));
    assert.ok(full.wait>=6 && full.wait<=8);
    const low=run(side,{lag:33});
    assert.ok(low.charge<100 && low.wait===0 && low.jab,JSON.stringify(low));
    for(const phase of [0,1]){
      for(const release of [0,1,4,7]){
        const r=run(side,{phase,release});
        assert.ok(r.jab && !r.gap && !r.skill && r.wait<=release+1,JSON.stringify(r));
      }
      const escape=run(side,{phase,release:4,abandon:true});
      assert.equal(escape.skill,job==='LK'?21217:24217);
    }
  }
});
