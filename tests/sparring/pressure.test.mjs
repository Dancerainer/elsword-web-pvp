import assert from 'node:assert/strict';
import test from 'node:test';
import {createSparringAI} from '../../packages/combat-core/sparring.mjs';
import {createPressure} from '../../packages/combat-core/sparring-pressure.mjs';
import {protection} from '../../packages/combat-core/sparring-armor-standoff.mjs';
import {arena,packet} from './openers-fixture.mjs';

const options=sim=>({seed:1234,skillAvailability:i=>sim.skillAvailability('ai',i),combatProfile:a=>sim.profileFor(a)});

for (const job of ['RF','LK','GM']) for (const side of [-1,1]) {
  test(`${job} varies the air cut and confirms on the floor against repeated Roll, side ${side}`,()=>{
    const {sim,map}=arena(job,220,520,side,0,'LK');
    const start=sim.snapshot();
    for(const gap of [220,270,360,400]) {
      sim.restore(start);
      const a=sim.actor('ai'),b=sim.actor('foe');
      b.x=a.x+side*gap;
      b.mp=300;
      assert.ok(sim.skillAvailability(b.id,0).available);
      const ai=createSparringAI(job,options(sim));
      let events=[],prev=[],defense=[],first=null,ground=false,attempts=0;
      const inputs=[];
      for(let t=0;t<60 && !ground;t++) {
        const input=ai.input(a,b,events,map);
        inputs.push(input.held);
        assert.deepEqual(input,packet(input.held,prev));
        prev=input.held;
        const pressed=first!==null && t%2 ? ['A'] : [];
        attempts+=pressed.length;
        sim.step(1/60,{ai:input,foe:packet(pressed,defense)},{snapshot:false});
        defense=pressed;
        events=sim.drainEvents();
        assert.ok(!events.some(e=>e.type==='skillStarted'),'neither a paid opener nor a successful Roll');
        for(const e of events)if(e.actorId===a.id && e.type==='hit' && e.amount>0){
          if(first===null){assert.equal(a.state,'RSI_JUMP_COMBO_Z');first=t;}
          else if(a.grounded && (a.state==='RSI_COMBO_Z'||a.state==='RSI_COMBO_X'))ground=true;
        }
      }
      const forward=side===1?'RIGHT':'LEFT',back=side===1?'LEFT':'RIGHT';
      if(gap<380)assert.deepEqual(inputs[0],['UP']);
      if(gap===400){
        assert.deepEqual(inputs.slice(0,6),[[forward],[],[forward],[forward,'UP'],[back],[forward,'Z']]);
        assert.ok(inputs[6].includes('DOWN'));
      }
      if(gap===220)assert.ok(inputs[1].includes('DOWN') && inputs[2].includes('Z'));
      if(gap===270)assert.ok(inputs[1].includes('Z') && inputs[2].includes('DOWN'));
      if(gap===360)assert.deepEqual(inputs.slice(1,6),[[forward],[],[forward],[back],[forward,'Z']]);
      assert.ok(ground && attempts>0,`failed confirmation from ${gap}`);
    }
  });
}

function duel(own,other,mp=245,gap=165) {
  const stage=arena('LK',gap,520,1,300,'LK');
  const {sim,me,target}=stage;
  target.mp=300;
  sim.step(1/60,{ai:packet(own?['D']:[]),foe:packet(other?['D']:[])},{snapshot:false});
  // Both buffs come from the real skill. Vary only the time left on the clocks.
  for(const [actor,seconds] of [[me,own],[target,other]])if(seconds){
    actor.buffs.find(b=>b.templateId===18).finalizers.find(t=>t.kind==='time').remaining=seconds;
    assert.equal(protection(actor),seconds);
  }
  sim.drainEvents();
  me.mp=mp;
  const ai=createSparringAI('LK',options(sim));
  let events=[];
  return {...stage,step(){
    const input=ai.input(me,target,events,stage.map);
    sim.step(1/60,{ai:input},{snapshot:false});
    events=sim.drainEvents();
    return {input,events};
  }};
}

test('LK contests longer armor at no MP cost, but gives ground against unilateral armor',()=>{
  for(const [own,advance] of [[2.5,true],[0,false]]) {
    const d=duel(own,1,151,420);
    const start=d.me.x;
    for(let i=0;i<12;i++) {
      const {events}=d.step();
      assert.ok(!events.some(e=>e.type==='skillStarted'));
    }
    assert.ok(advance ? d.me.x>start : d.me.x<start);
  }
});

test('Impact Smash bridges the last frames of Iron Body without stacking buffs early',()=>{
  const d=duel(.2,.1);
  assert.deepEqual(d.step().input.held,['W']);
  for(let t=1;t<20;t++) {
    d.step();
    assert.equal(d.me.superArmor,true);
  }
  assert.equal(protection(d.me),0);
  assert.ok(d.me.mp>=100);
  const early=duel(2,.1);
  assert.ok(!early.step().input.held.includes('W'));
});

test('Sonic Blade covers the final armor ticks and hits after expiry only with an MP reserve',()=>{
  const d=duel(.35,.25);
  assert.deepEqual(d.step().input.held,['C']);
  let stopped=false,hit=false;
  for(let t=1;t<38;t++){
    const {events}=d.step();
    if(d.target.worldStop>0)stopped=true;
    if(events.some(e=>e.type==='hit' && e.amount>0)){
      assert.equal(d.target.superArmor,false);
      hit=true;
    }
  }
  assert.ok(stopped && hit && d.me.mp>=100);
  for(const neg of [duel(.35,.25,135),duel(2.5,.25),duel(.35,2.5)]){
    assert.ok(!neg.step().input.held.includes('C'));
  }
});

test('a long neutral pause leads to movement, never to walking off a lip or overriding a stop',()=>{
  const {sim,map,me,target}=arena('RF',570);
  const p=createPressure(options(sim));
  const check=n=>p.keys(me,target,map,n,[],[],[],null);
  for(let n=1;n<5;n++)assert.equal(check(n),null);
  assert.deepEqual(check(5),['RIGHT']);
  me.worldStop=.1;
  for(let n=6;n<16;n++)assert.equal(check(n),null);
  me.worldStop=0;
  me.x=1970;target.x=2200;target.y=300;
  for(let n=16;n<22;n++)assert.ok(!check(n)?.includes('RIGHT'));
});
