import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture,packet} from './openers-fixture.mjs';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {uphillStopRush} from '../../packages/combat-core/rf-sparring-awakening-landing.mjs';

function run(arena,side,gap,phase,abandon) {
  const {sim,map,me:rf,target:lk}=arena('RF',gap,-1115+gap,side,170,'LK');
  const ai=createSparringAI('RF',{seed:2016,skillAvailability:i=>sim.skillAvailability(rf.id,i),
    combatProfile:a=>sim.profileFor(a)});
  // Start on the adjoining slope. Use its authored endpoints for height.
  const line=map.lines.find(l=>l.lineId===(side===1?2:4));
  const alpha=(lk.x-line.start[0])/(line.end[0]-line.start[0]);
  assert.ok(alpha>0 && alpha<1);
  Object.assign(lk,{lineId:line.lineId,lastTouchLineId:line.lineId,mp:64,
    y:line.start[1]+alpha*(line.end[1]-line.start[1])});
  for (let i=0;i<22;i++) sim.step(1/60,{},{snapshot:false});
  rf.awakening.orbs=1;
  const forward=side===1?'LEFT':'RIGHT';
  const roll=sim.skillAvailability(lk.id,lk.loadout.findIndex(s=>s.skillId===21217));
  assert.ok(roll.available);
  let last=[],events=[],stopped=false,attempts=0,checked=false;
  const hits=[];
  for (let i=0;i<210;i++) {
    if (lk.worldStop>0) stopped=true;
    if (rf.state==='RSI_DASH' && stopped && !checked && !abandon) {
      assert.ok(uphillStopRush(rf,lk,map,[]));
      for (const mutation of [{superArmor:true},{worldStop:.04},{sourceStopQueues:{}},{grounded:false}])
        assert.equal(uphillStopRush(rf,{...lk,...mutation},map,[]),null);
      checked=true;
    }
    // Force only the cast. Start contesting on the first frozen frame.
    const x=i<3 ? packet([]) : i===3 ? packet(['AWAKEN']) :
      abandon ? packet([]) : ai.input(rf,lk,events,map);
    const press=stopped && i%2===phase;
    if (press) attempts++;
    const y=packet(i===0 || i>=2 && !stopped ? [forward] : press ? [roll.key] : [],last);
    const ice=lk.worldStop>0 && lk.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    sim.step(1/60,{ai:x,foe:y},{snapshot:false});
    events=sim.drainEvents();
    last=y.held;
    for (const e of events) {
      if (e.type==='skillStarted') {
        assert.equal(e.actorId,lk.id,'RF must use normal attacks');
        assert.equal(e.skillId,roll.skillId);
        return {escape:true};
      }
      if (e.type!=='hit' || e.targetId!==lk.id || !(e.amount>0) ||
          !e.origin?.state || e.guarded || e.countered) continue;
      if (!hits.length) assert.ok(ice);
      hits.push(e.origin.state);
      if (e.origin.state==='RSI_COMBO_ZZXX') return {escape:false,checked,hits,attempts};
    }
  }
  assert.fail('Neither Roll nor the final lift occurred');
}

for (const side of [1,-1]) {
  test('RF converts the frozen uphill dash without passing over LK, side '+side,async()=>{
    const arena=await fixture('elder-wally-castle-roof-stage4',side===1?1:5);
    for (const phase of [0,1]) {
      assert.ok(run(arena,side,550,phase,true).escape);
      for (const gap of [525,550,610]) {
        const result=run(arena,side,gap,phase,false);
        assert.ok(!result.escape && result.checked && result.attempts>30);
        assert.deepEqual(result.hits,['RSI_DASH_COMBO_X','RSI_DASH_COMBO_X',
          'RSI_COMBO_ZZ','RSI_COMBO_ZZX','RSI_COMBO_ZZXX']);
      }
    }
  });
}
