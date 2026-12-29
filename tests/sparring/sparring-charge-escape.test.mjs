import test from 'node:test';
import assert from 'node:assert/strict';
import {arena,packet} from './openers-fixture.mjs';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createChargeEscape} from '../../packages/combat-core/sparring-charge-escape.mjs';

function setup(job,side) {
  const wall=job==='RF',dir=wall?-side:side;
  const {sim,map,me,target:foe}=arena(job,wall?820:400,wall?-1177:1986,dir,wall?112:170,'GM');
  if(!wall)for(const p of [me,foe]){
    p.lineId=p.lastTouchLineId=side>0?5:6;
    p.y=480;
    sim.enter(p,'RSI_WAIT','charge drill');
  }
  foe.mp=245;
  const slot=foe.loadout.findIndex(s=>s.skillId===28206);
  const charge=sim.skillAvailability(foe.id,slot).key;
  let prev=[],events=[];
  const step=keys=>{
    sim.step(1/60,{ai:keys,foe:packet([charge],prev)},{snapshot:false});
    prev=[charge];
    events=sim.drainEvents();
  };
  for(let i=0;i<55;i++){
    if(foe.state==='ESI_A_SGM_DRASTIC_CHARGE_LOOP' && Math.abs(foe.x-me.x)<=(wall?515:300))break;
    step(packet([]));
  }
  assert.equal(foe.state,'ESI_A_SGM_DRASTIC_CHARGE_LOOP');
  const begin=sim.snapshot();
  const hp=me.hp;
  for(let i=0;i<48;i++)step(packet([]));
  assert.ok(me.hp<hp,'The uninterrupted charge hits a stationary defender');
  sim.restore(begin);
  events=[];
  const ai=createSparringAI(job,{seed:2016,skillAvailability:i=>sim.skillAvailability(me.id,i),combatProfile:p=>sim.profileFor(p)});
  const self=sim.actor(me.id),enemy=sim.actor(foe.id);
  return {me:self,foe:enemy,map,step,play:()=>ai.input(self,enemy,events,map)};
}

for(const job of ['RF','LK'])for(const side of [1,-1]) {
  test(job+' escapes Drastic Charge on the castle shelf, side '+side,()=>{
    const {me,foe,map,step,play}=setup(job,side);
    const wall=job==='RF',hp=me.hp;
    const route=createChargeEscape();
    const floor=map.lines.find(l=>l.lineId===me.lineId);
    const unsafe=wall?{lines:[floor]}:{lines:[{...floor,end:[floor.end[0],floor.end[1]+50,floor.end[2]]}]};
    assert.equal(route.keys(me,foe,unsafe,1,[],[]),null);
    assert.equal(route.keys(me,foe,map,2,[],['AWAKEN']),null);
    let crossed=false,air=false,landed=null;
    const first=[];
    for(let n=0;n<62;n++) {
      const keys=play();
      if(n<4)first.push(keys.held);
      step(keys);
      if(!me.grounded)air=true;
      if(air && me.grounded && landed==null)landed=me.lineId;
      if((foe.x-me.x)*(wall?-side:side)<0)crossed=true;
    }
    const toward=side>0?'LEFT':'RIGHT';
    if(wall)assert.deepEqual(first,[[toward],[],[toward],[toward,'UP']]);
    else assert.deepEqual(first[0],['UP']);
    assert.equal(me.hp,hp);
    assert.ok(crossed);
    assert.equal(landed,wall?(side>0?7:8):(side>0?5:6));
  });
}
