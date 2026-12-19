import test from 'node:test';
import assert from 'node:assert/strict';
import {createOwnedRelayPacer} from '../../apps/server/owned-relay-pacer.mjs';

function fixture(options={}) {
  let now=0;const timers=new Set(),sent=[];
  const timerApi={setTimeout(fn,ms){const timer={fn,due:now+ms,unref(){}};timers.add(timer);return timer;},clearTimeout(timer){timers.delete(timer);}};
  const pacer=createOwnedRelayPacer({clock:()=>now,timers:timerApi,send:(value,context)=>sent.push({value,context,at:now}),...options});
  return {pacer,sent,timers,setTime(value){now=value;},advance(value){now=value;for(const timer of [...timers])if(timer.due<=now&&timers.delete(timer))timer.fn();}};
}

test('idle relay can absorb one frame of arrival jitter without accumulating rate credit',()=>{
  const arrivals=[0,40,90,140,200,240,300];
  const run=earlyToleranceMs=>{
    const f=fixture({earlyToleranceMs,canAdvance:()=>true});
    for(let i=0;i<arrivals.length;i++){
      f.advance(arrivals[i]);f.pacer.offer('a',i);
      f.advance(i*50);
    }
    assert.deepEqual(f.sent.map(row=>row.value),arrivals.map((_,i)=>i));
    return f.sent.map(row=>row.at-arrivals[row.value]);
  };
  assert.deepEqual(run(0),[0,10,10,10,0,10,0]);
  assert.deepEqual(run(1000/60),[0,0,0,0,0,0,0]);
  const f=fixture({earlyToleranceMs:1000/60,canAdvance:()=>true});
  f.pacer.offer('a',0);f.setTime(35);f.pacer.offer('a',1);
  f.setTime(70);f.pacer.offer('a',2);
  assert.deepEqual(f.sent.map(row=>row.at),[0,35]);
  assert.equal([...f.timers][0].due,85);
  f.advance(85);assert.equal(f.pacer.performance().earlyMs,15);
  f.setTime(120);f.pacer.offer('a',3);assert.equal([...f.timers][0].due,135);
});

const adaptiveOptions={earlyToleranceMs:1000/60,adaptive:true};
const pose=(frameSeq,epoch=1)=>({frameSeq,epoch});
function steadyRelay(options={}){
  const f=fixture({...adaptiveOptions,...options});
  f.pacer.offer('a',pose(3));f.setTime(40);f.pacer.offer('a',pose(6));
  return f;
}

test('adaptive catch-up requires recent ordinary progress and retains the sustained 20 Hz budget',()=>{
  const f=steadyRelay();
  f.setTime(80);f.pacer.offer('a',pose(9));
  assert.deepEqual(f.sent.map(row=>row.at),[0,40,80]);
  assert.equal(f.pacer.performance().adaptiveSent,1);
  for(let i=3;i<300;i++){
    // A fast producer cannot carry an early slot forward indefinitely.
    f.advance(40*i);f.pacer.offer('a',pose(3*(i+1)));
    const timer=[...f.timers][0];
    if(timer?.due<40*(i+1))f.advance(timer.due);
  }
  f.advance(12050);
  for(const [i,row] of f.sent.entries()){
    assert.ok(row.at>=i*50-2000/60);
    if(i>0)assert.ok(row.at-f.sent[i-1].at>=1000/30);
  }
  assert.equal(f.sent.at(-1).value.frameSeq,900);
  assert.ok(f.pacer.performance().replaced>0);
  assert.equal(f.pacer.performance().maxPending,1);
});

test('adaptive timer checks current pressure, replacements and receiver identity at flush',()=>{
  for(const change of ['idle','busy','replaced','retired','receipt']){
    let idle=true,live=true;
    const f=steadyRelay({canAdvance:()=>idle,canSend:()=>live});
    f.setTime(60);f.pacer.offer('a',pose(9));
    const timer=[...f.timers][0];assert.equal(timer.due,74);
    f.setTime(65);
    if(change==='busy')idle=false;
    if(change==='replaced')f.pacer.offer('a',pose(12));
    if(change==='retired')live=false;
    if(change==='receipt')f.pacer.clear('a',{resetClock:false});
    f.advance(74);assert.equal(f.sent.length,change==='idle'?3:2,change);
    if(change==='busy'||change==='replaced'){
      assert.equal([...f.timers][0].due,90);
      f.advance(90);assert.equal(f.sent.at(-1).value.frameSeq,change==='busy'?9:12);
    }
    timer.fn();assert.equal(f.timers.size,0);
    assert.equal(f.pacer.performance().adaptiveSent,change==='idle'?1:0);
  }
});

test('an epoch, receipt, short frame step or controller edge disarms adaptive delivery',()=>{
  for(const change of ['epoch','receipt','short-step','controller','burst']){
    const f=steadyRelay();
    if(change==='receipt')f.pacer.clear('a',{resetClock:false});
    if(change==='controller')f.pacer.offer('a',pose(7),undefined,{immediate:true});
    f.setTime(change==='burst'?45:65);
    f.pacer.offer('a',pose(change==='short-step'?8:10,change==='epoch'?2:1));
    assert.equal([...f.timers][0].due,90,change);
  }
  assert.throws(()=>fixture({...adaptiveOptions,intervalMs:33}),/invalid-owned-relay-pacer/);
});

test('the last ordinary pose in a sudden burst waits at most one interval after an advance',()=>{
  const f=fixture({earlyToleranceMs:1000/60});
  f.pacer.offer('a',0);f.setTime(40);f.pacer.offer('a',1);
  f.setTime(41);f.pacer.offer('a',2);f.setTime(49);f.pacer.offer('a',3);
  f.advance(90);assert.deepEqual(f.sent.map(row=>[row.value,row.at]),[[0,0],[1,40],[3,90]]);
  assert.equal(f.pacer.performance().replaced,1);
});

test('pressure, dense arrivals and stale leases cannot borrow the early window',()=>{
  let idle=false,live=true;
  const f=fixture({earlyToleranceMs:1000/60,canAdvance:()=>idle,canSend:()=>live});
  f.pacer.offer('a',0);f.setTime(40);f.pacer.offer('a',1);
  idle=true;f.setTime(48);f.pacer.offer('a',2);
  assert.equal(f.sent.length,1);f.advance(50);assert.equal(f.sent.at(-1).value,2);
  live=false;f.setTime(90);assert.equal(f.pacer.offer('a',3),false);
  assert.equal(f.timers.size,0);assert.equal(f.pacer.performance().earlySent,0);
  live=true;f.setTime(95);f.pacer.offer('a',4);assert.equal([...f.timers][0].due,100);
  f.advance(100);assert.deepEqual(f.sent.map(row=>row.value),[0,2,4]);
  for(const earlyToleranceMs of [NaN,-1,17,Infinity])assert.throws(()=>fixture({earlyToleranceMs}),/invalid-owned-relay-pacer/);
});

test('first frame is immediate and replacements retain the original 50 ms deadline',()=>{
  const f=fixture();f.pacer.offer('a',{frameSeq:1});f.setTime(10);f.pacer.offer('a',{frameSeq:2});
  const timer=[...f.timers][0];assert.equal(timer.due,50);
  f.setTime(49);f.pacer.offer('a',{frameSeq:3});assert.equal([...f.timers][0],timer);assert.equal(f.sent.length,1);
  f.advance(50);assert.deepEqual(f.sent.map(row=>[row.value.frameSeq,row.at]),[[1,0],[3,50]]);
  f.setTime(55);f.pacer.offer('a',{frameSeq:4});f.advance(100);assert.equal(f.sent.at(-1).value.frameSeq,4);
  assert.equal(f.pacer.performance().replaced,1);assert.equal(f.pacer.performance().pending,0);
});

test('each of the five other owners has one bounded pending packet and an independent clock',()=>{
  const f=fixture();for(let i=0;i<5;i++){f.setTime(i);f.pacer.offer(String(i),{frameSeq:1});}
  f.setTime(10);for(let frame=2;frame<=200;frame++)for(let i=0;i<5;i++)f.pacer.offer(String(i),{frameSeq:frame});
  assert.equal(f.pacer.performance().pending,5);assert.equal(f.timers.size,5);assert.equal(f.pacer.performance().maxPending,5);
  assert.equal(f.pacer.offer('outside',{frameSeq:1}),false);assert.equal(f.pacer.performance().sources,5);
  f.advance(50);assert.equal(f.sent.length,6);f.advance(54);assert.equal(f.sent.length,10);
  assert.ok(f.sent.slice(5).every(row=>row.value.frameSeq===200));
});

test('birth boundary drops old pending without postponing cadence; life boundary sends immediately',()=>{
  const f=fixture();f.pacer.offer('a',{epoch:1,frameSeq:1});f.setTime(10);f.pacer.offer('a',{epoch:1,frameSeq:2});
  const retired=[...f.timers][0];f.pacer.clear('a',{resetClock:false});f.setTime(20);f.pacer.offer('a',{epoch:1,frameSeq:3});
  assert.equal([...f.timers][0].due,50);retired.fn();assert.equal(f.sent.length,1);
  f.setTime(30);f.pacer.clear('a');f.pacer.offer('a',{epoch:2,frameSeq:0});f.advance(50);
  assert.deepEqual(f.sent.map(row=>[row.value.epoch,row.value.frameSeq]),[[1,1],[2,0]]);
  f.setTime(35);f.pacer.offer('a',{epoch:2,frameSeq:1});f.pacer.offer('a',{epoch:2,frameSeq:2,dead:true},undefined,{immediate:true});
  assert.equal(f.sent.at(-1).value.dead,true);assert.equal(f.pacer.performance().pending,0);
});

test('seed and lease retirement cancel all timers, including callbacks already queued by the runtime',()=>{
  const f=fixture();for(const source of ['a','b']){f.pacer.offer(source,{frameSeq:1});f.setTime(10);f.pacer.offer(source,{frameSeq:2});}
  const retired=[...f.timers];f.pacer.clearAll();assert.equal(f.timers.size,0);assert.equal(f.pacer.performance().sources,0);
  f.setTime(100);for(const timer of retired)timer.fn();assert.equal(f.sent.length,2);
  f.pacer.offer('a',{frameSeq:3});assert.equal(f.sent.at(-1).at,100);
});

test('flush rechecks stream identity, current life and newly healthy RTC rather than sending a captured report',()=>{
  let identity='lease-a',epoch=1,healthy=false;
  const f=fixture({canSend:(value,context)=>context.identity===identity&&value.epoch===epoch&&!healthy});
  f.pacer.offer('a',{epoch:1,frameSeq:1},{identity});f.setTime(10);f.pacer.offer('a',{epoch:1,frameSeq:2},{identity});
  identity='lease-b';f.advance(50);assert.equal(f.sent.length,1);
  f.setTime(60);f.pacer.offer('a',{epoch:1,frameSeq:3},{identity});f.setTime(65);f.pacer.offer('a',{epoch:1,frameSeq:4},{identity});
  healthy=true;f.advance(110);assert.equal(f.sent.length,2);
  healthy=false;f.setTime(120);f.pacer.offer('a',{epoch:1,frameSeq:5},{identity});f.setTime(125);f.pacer.offer('a',{epoch:1,frameSeq:6},{identity});
  epoch=2;f.advance(170);assert.equal(f.sent.length,3);assert.equal(f.pacer.performance().staleDropped,3);
});

test('a late timer cannot replay an old dynamic after a fresh packet already met the deadline',()=>{
  const f=fixture();f.pacer.offer('a',{frameSeq:1});f.setTime(10);f.pacer.offer('a',{frameSeq:2});const retired=[...f.timers][0];
  f.setTime(80);f.pacer.offer('a',{frameSeq:3});retired.fn();assert.deepEqual(f.sent.map(row=>row.value.frameSeq),[1,3]);
  f.setTime(90);f.pacer.offer('a',{frameSeq:4});assert.equal([...f.timers][0].due,130);
});

test('a lifecycle immediate packet cancels its old clock packet and begins the next deadline at actual send time',()=>{
  const f=fixture();f.pacer.offer('a',{frameSeq:1});f.setTime(10);f.pacer.offer('a',{frameSeq:2});
  f.setTime(20);f.pacer.offer('a',{frameSeq:3,dead:true},undefined,{immediate:true});
  assert.equal(f.timers.size,0);f.setTime(30);f.pacer.offer('a',{frameSeq:4,dead:true});assert.equal([...f.timers][0].due,70);
});

test('a retired transport returning false never advances successful send time or starts a retry loop',()=>{
  let writable=false;const delivered=[];
  const f=fixture({send:value=>{if(!writable)return false;delivered.push(value.frameSeq);return true;}});
  assert.equal(f.pacer.offer('a',{frameSeq:1}),false);assert.equal(f.pacer.performance().sent,0);assert.equal(f.timers.size,0);
  writable=true;f.setTime(10);assert.equal(f.pacer.offer('a',{frameSeq:2}),true);assert.deepEqual(delivered,[2]);
  f.setTime(20);f.pacer.offer('a',{frameSeq:3});assert.equal([...f.timers][0].due,60);
  writable=false;const retired=[...f.timers][0];f.advance(60);
  assert.equal(f.pacer.performance().sent,1);assert.equal(f.pacer.performance().pending,0);assert.equal(f.timers.size,0);
  writable=true;f.setTime(61);assert.equal(f.pacer.offer('a',{frameSeq:4}),true);assert.deepEqual(delivered,[2,4]);
  assert.equal(f.timers.size,0,'failed flush must retain the earlier successful send deadline');
  f.setTime(62);f.pacer.offer('a',{frameSeq:5});assert.equal([...f.timers][0].due,111);
  f.pacer.clearAll();retired.fn();assert.deepEqual(delivered,[2,4]);assert.equal(f.timers.size,0);
});
