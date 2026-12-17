// Compare the live checkpoint decision with the JSON key from c55e3b4.
// The MM fixture is a recorded web simulation, not an original-client trace.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {captureDirectUploadCheckpoint as capture,sameDirectUploadCheckpoint as same} from '../../packages/online/owner-upload-schedule.mjs';

const {report}=JSON.parse(readFileSync(new URL('../../tests/fixtures/network2016-mm-capacity.json',import.meta.url)));
function jsonKey({epoch,actor:a,effects}){
  return JSON.stringify([epoch,a.hp,a.state,a.stateSerial,a.facing,a.grounded,a.lineId,a.animationName,a.animationTransitionSerial,
    a.invincible,a.superArmor,a.superArmorNotRed,a.skillSuperArmorNotRed,a.fired,a.pvpDead,
    (a.buffs??[]).map(b=>[b.id,b.name,b.level,b.stacks,b.sourceId]),
    effects.map(e=>[e.id,e.name,e.setName,e.active,e.dead,e.combatRetired])]);
}

for(const effects of [[],report.effects]){
  const samples=Array.from({length:128},(_,i)=>({...report,frameSeq:i,effects,
    actor:{...report.actor,x:i,stateSerial:Math.floor(i/16)}}));
  const comparisons=effects.length?16384:131072;
  const variants=[
    {read:jsonKey,equal:(a,b)=>a===b,us:[]},
    {read:capture,equal:same,us:[]},
  ];
  function measure({read,equal},count){
    let previous=null,changed=0;
    const start=performance.now();
    for(let i=0;i<count;i++){
      const key=read(samples[i%samples.length]);
      if(!equal(key,previous))changed++;
      previous=key;
    }
    const elapsed=performance.now()-start;
    assert.equal(changed,count/16);
    return elapsed*1000/count;
  }
  for(const variant of variants)measure(variant,4096);
  for(let i=0;i<9;i++)for(const variant of i%2?variants.toReversed():variants)
    variant.us.push(measure(variant,comparisons));
  const [json,scalar]=variants.map(({us})=>({medianUs:us.toSorted((a,b)=>a-b)[4],trialsUs:us}));
  console.log(JSON.stringify({node:process.version,effects:effects.length,comparisons,json,scalar}));
}
