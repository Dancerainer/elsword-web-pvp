import test from 'node:test';
import assert from 'node:assert/strict';
import {createOnlineSocket} from '../../apps/web/online-socket.mjs';

const settle=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
const bytes=value=>new TextEncoder().encode(JSON.stringify(value));
const deferred=()=>{let resolve;const promise=new Promise(yes=>{resolve=yes;});return {promise,resolve};};
function fixture(t,{compress,decode,...socketOptions}={}){
 let now=0,serial=0;const tasks=new Map(),sockets=[],events=[],inactive=[];
 const timers={setTimeout(callback,ms){const id=++serial;tasks.set(id,{callback,at:now+ms});return id;},clearTimeout(id){tasks.delete(id);}};
 class Socket{
  bufferedAmount=0;sent=[];
  constructor(){sockets.push(this);}
  send(value){this.sent.push(JSON.parse(new TextDecoder().decode(value)));}
  close(){this.closed=true;}
  message(value){this.onmessage?.({data:bytes(value).buffer});}
 }
 const relay=createOnlineSocket({WebSocket:Socket,url:'ws://fixture',timers,clock:()=>now,
  compress:compress??(async text=>new TextEncoder().encode(text)),decode:decode??(async data=>JSON.parse(new TextDecoder().decode(data))),
  onInactive:()=>inactive.push(now),onEvent:(type,data)=>events.push({type,data}),...socketOptions});
 t.after(()=>relay.close());relay.open();
 async function advance(ms){const end=now+ms;while(true){const due=[...tasks].filter(([,row])=>row.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
  if(!due)break;now=due[1].at;tasks.delete(due[0]);due[1].callback();await settle();}now=end;await settle();}
 return {relay,sockets,events,inactive,tasks,advance,async activate(){sockets.at(-1).message({type:'transport',data:{connected:true}});await settle();}};
}

test('continuous 20 Hz reports still transmit when each compression takes 75 ms',async t=>{
 const jobs=[],receipts=[],superseded=[];
 const f=fixture(t,{compress:text=>{const gate=deferred();jobs.push({gate,text});return gate.promise;}});await f.activate();
 f.relay.send({sequence:0},{onSent:()=>receipts.push(0),onSuperseded:()=>superseded.push(0)});
 for(let elapsed=25;elapsed<=1500;elapsed+=25){
  await f.advance(25);
  if(elapsed%50===0){const sequence=elapsed/50;f.relay.send({sequence},{onSent:()=>receipts.push(sequence),onSuperseded:()=>superseded.push(sequence)});}
  if(elapsed%75===0){const job=jobs[elapsed/75-1];assert.ok(job);job.gate.resolve(new TextEncoder().encode(job.text));await settle();}
 }
 assert.equal(f.sockets[0].sent.length,20,'a completed packet cannot be perpetually discarded merely because a newer sample arrived');
 const expected=[0,1,3,4,6,7,9,10,12,13,15,16,18,19,21,22,24,25,27,28];
 assert.deepEqual(f.sockets[0].sent.map(row=>row.sequence),expected);assert.deepEqual(receipts,expected);
 assert.deepEqual(superseded,[2,5,8,11,14,17,20,23,26,29]);assert.equal(f.relay.performance().maximumCompressionMs,75);
});

test('a never-resolving retired compression cannot block replacement connection uploads',async t=>{
 const old=deferred();let first=true;const f=fixture(t,{compress:async text=>{if(first){first=false;return old.promise;}return new TextEncoder().encode(text);}});
 await f.activate();f.relay.send({sequence:1});f.relay.fail();await f.advance(1000);await f.activate();f.relay.send({sequence:2});await settle();
 assert.deepEqual(f.sockets[1].sent,[{sequence:2}]);assert.deepEqual(f.sockets[0].sent,[]);
 old.resolve(bytes({sequence:1}));await settle();assert.deepEqual(f.sockets[1].sent,[{sequence:2}]);
});

test('a never-resolving retired decode cannot block replacement connection handshake',async t=>{
 const old=deferred();const f=fixture(t,{decode:async data=>{const value=JSON.parse(new TextDecoder().decode(data));return value.slow?old.promise:value;}});
 await f.activate();f.sockets[0].message({slow:true});f.relay.fail();await f.advance(1000);await f.activate();
 assert.equal(f.relay.active,true);f.relay.send({sequence:2});await settle();assert.deepEqual(f.sockets[1].sent,[{sequence:2}]);
 old.resolve({type:'event',event:'state',data:{matchId:'old'}});await settle();assert.deepEqual(f.events,[]);
});

test('clearing a match invalidates its active compression and immediately allows the next match',async t=>{
 const old=deferred(),superseded=[];let first=true;const f=fixture(t,{compress:async text=>{if(first){first=false;return old.promise;}return new TextEncoder().encode(text);}});
 await f.activate();f.relay.send({matchId:'old'},{onSuperseded:()=>superseded.push('old')});f.relay.clearPending();
 f.relay.send({matchId:'new'});await settle();assert.deepEqual(f.sockets[0].sent,[{matchId:'new'}]);assert.deepEqual(superseded,['old']);
 old.resolve(bytes({matchId:'old'}));await settle();assert.deepEqual(f.sockets[0].sent,[{matchId:'new'}]);assert.deepEqual(superseded,['old']);
});

test('hung compression retires the transport so coordinator can use its HTTP fallback',async t=>{
 const f=fixture(t,{compress:()=>new Promise(()=>{})});await f.activate();f.relay.send({sequence:1});await f.advance(1000);
 assert.equal(f.relay.active,false);assert.deepEqual(f.inactive,[1000]);assert.equal(f.relay.performance().lastFailure,'compression-timeout');
});

test('hung decoding retires the transport without waiting for another inbound message',async t=>{
 const f=fixture(t,{decode:async data=>{const value=JSON.parse(new TextDecoder().decode(data));return value.slow?new Promise(()=>{}):value;}});
 await f.activate();f.sockets[0].message({slow:true});await f.advance(1000);
 assert.equal(f.relay.active,false);assert.deepEqual(f.inactive,[1000]);assert.equal(f.relay.performance().lastFailure,'decode-timeout');
});

test('continuously replaced unsent movement cannot keep a stalled browser output alive',async t=>{
 const f=fixture(t);await f.activate();f.sockets[0].bufferedAmount=32769;f.relay.send({sequence:0});
 for(let sequence=1;sequence<=20;sequence++){await f.advance(50);f.relay.send({sequence});}
 assert.equal(f.relay.active,false);assert.deepEqual(f.inactive,[1000]);assert.equal(f.relay.performance().lastFailure,'buffered-output-timeout');
 assert.deepEqual(f.sockets[0].sent,[]);
});

test('reconnect preserves 250/500/1000ms backoff across flapping handshakes until a validated stable ACK',async t=>{
 const f=fixture(t,{onAcknowledgement:data=>data.valid===true});await f.activate();f.relay.fail();
 await f.advance(249);assert.equal(f.sockets.length,1);await f.advance(1);assert.equal(f.sockets.length,2);
 f.sockets[1].onerror();await f.advance(499);assert.equal(f.sockets.length,2);await f.advance(1);assert.equal(f.sockets.length,3);
 f.sockets[2].onerror();await f.advance(999);assert.equal(f.sockets.length,3);await f.advance(1);assert.equal(f.sockets.length,4);
 await f.activate();await f.advance(10000);
 f.sockets.at(-1).message({type:'ack',data:{accepted:true,valid:false}});await settle();assert.equal(f.relay.performance().stableResets,0);
 f.sockets.at(-1).message({type:'ack',data:{accepted:true,valid:true,ignored:'stale-life'}});await settle();assert.equal(f.relay.performance().stableResets,0);
 f.sockets.at(-1).message({type:'ack',data:{accepted:true,valid:true}});await settle();assert.equal(f.relay.performance().stableResets,1);
 f.relay.fail();await f.advance(249);assert.equal(f.sockets.length,4);
 await f.advance(1);assert.equal(f.sockets.length,5);
});

test('a welcome followed by an immediate failure retains accumulated retry credit',async t=>{
 const f=fixture(t);await f.activate();f.relay.fail();await f.advance(250);await f.activate();f.relay.fail();
 await f.advance(499);assert.equal(f.sockets.length,2);await f.advance(1);assert.equal(f.sockets.length,3);
});

test('retry configuration caps repeated failures and close cancels a pending reconnect',async t=>{
 const f=fixture(t,{initialRetryDelayMs:100,maximumRetryDelayMs:200});await f.activate();f.relay.fail();
 await f.advance(100);assert.equal(f.sockets.length,2);f.sockets.at(-1).onerror();
 await f.advance(200);assert.equal(f.sockets.length,3);f.sockets.at(-1).onerror();
 await f.advance(199);assert.equal(f.sockets.length,3);await f.advance(1);assert.equal(f.sockets.length,4);
 f.sockets.at(-1).onerror();f.relay.close();await f.advance(30000);assert.equal(f.sockets.length,4);
});

test('constructor failures also back off instead of retrying every 250ms indefinitely',async t=>{
 let attempts=0;class BrokenSocket{constructor(){attempts++;throw Error('fixture');}}
 const f=fixture(t,{WebSocket:BrokenSocket});assert.equal(attempts,1);
 await f.advance(250);assert.equal(attempts,2);await f.advance(499);assert.equal(attempts,2);
 await f.advance(1);assert.equal(attempts,3);await f.advance(1000);assert.equal(attempts,4);
 assert.equal(f.relay.performance().lastFailure,'socket-construction-failed');
});

test('a blocked output yields 25ms and immediately queued normal work has no packing sleep',async t=>{
 const f=fixture(t);await f.activate();f.sockets[0].bufferedAmount=32769;f.relay.send({sequence:1});
 assert.ok([...f.tasks.values()].some(row=>row.at===25));assert.ok([...f.tasks.values()].every(row=>row.at>0));
 await f.advance(24);assert.equal(f.sockets[0].sent.length,0);f.sockets[0].bufferedAmount=0;
 await f.advance(1);assert.deepEqual(f.sockets[0].sent,[{sequence:1}]);
 f.relay.send({sequence:2},{onSent:()=>f.relay.send({sequence:3})});await settle();
 assert.deepEqual(f.sockets[0].sent.map(row=>row.sequence),[1,2,3]);
});
