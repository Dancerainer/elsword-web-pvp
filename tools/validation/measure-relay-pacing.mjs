// Deterministic server queue experiment. No socket, renderer or WAN timing.
import assert from 'node:assert/strict';
import {createOwnedRelayPacer} from '../../apps/server/owned-relay-pacer.mjs';

function trace(jitterMs,stallMs){
  let seed=20161218,previous=0;
  return Array.from({length:1200},(_,index)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const source=index*50;
    const jitter=Math.floor(seed/2**32*(jitterMs*2+1))-jitterMs;
    const stall=index%40===20?stallMs:0;
    // An ordered connection releases delayed samples before newer ones.
    const arrival=Math.max(previous,source+30+jitter+stall);
    previous=arrival;
    return {index,source,arrival,epoch:1,frameSeq:3*(index+1)};
  });
}

function run(samples,intervalMs,earlyToleranceMs,adaptive=false){
  let now=0,timer=null;
  const sent=[];
  const pacer=createOwnedRelayPacer({intervalMs,earlyToleranceMs,adaptive,clock:()=>now,
    timers:{
      setTimeout(callback,delay){assert.equal(timer,null);return timer={callback,due:now+delay};},
      clearTimeout(handle){if(handle===timer)timer=null;},
    },
    send(sample){sent.push({...sample,at:now});},
  });
  function advance(to){
    while(timer&&timer.due<=to){
      const next=timer;timer=null;now=next.due;next.callback();
    }
    now=to;
  }
  for(const sample of samples){advance(sample.arrival);pacer.offer('source',sample);}
  advance(samples.at(-1).arrival+100);
  assert.equal(sent.at(-1).index,samples.at(-1).index);
  assert.equal(sent.length+pacer.performance().replaced,samples.length);
  const waits=sent.map(row=>row.at-row.arrival).sort((a,b)=>a-b);
  // Include coalescing in the comparison. Sample the age of the most
  // recently delivered source at each millisecond of the same time range.
  const age=[];
  for(let i=0,t=samples[0].arrival;t<now;t++){
    while(sent[i+1]?.at<=t)i++;
    age.push(t-sent[i].source);
  }
  age.sort((a,b)=>a-b);
  const p95=sorted=>sorted[Math.ceil(sorted.length*.95)-1];
  const mean=values=>Number((values.reduce((a,b)=>a+b,0)/values.length).toFixed(2));
  return {intervalMs,earlyToleranceMs,adaptive,sent:sent.length,early:pacer.performance().earlySent,
    meanWait:mean(waits),p95Wait:p95(waits),maxWait:waits.at(-1),meanAge:mean(age),p95Age:p95(age)};
}

for(const [jitterMs,stallMs] of [[0,0],[5,0],[15,0],[25,100]]){
  const samples=trace(jitterMs,stallMs);
  console.log(JSON.stringify({jitterMs,stallMs,samples:samples.length,
    trials:[[50,0],[50,1000/60],[50,1000/60,true],[33,0]].map(options=>run(samples,...options))}));
}
