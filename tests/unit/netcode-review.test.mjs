import test from 'node:test';
import assert from 'node:assert/strict';
import {createIceServerRefresh} from '../../apps/web/rtc-ice-refresh.mjs';
import {networkRouteRows} from '../../apps/web/network-route-view.mjs';
import {createLocalOwnershipSync} from '../../apps/web/input-prediction.mjs';
import {createRemoteActionConsumer} from '../../apps/web/owned-actions.mjs';
import {createOnlineClient} from '../../apps/web/online-client.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import profile from '../../packages/combat-core/rf-profile.json' with {type:'json'};

const stun=[{urls:['stun:stun.example.invalid']}];
test('all production playback construction paths use 400ms and accept an explicit rollback',()=>{
 for(const create of [createLocalOwnershipSync,createRemoteActionConsumer]){
  const get=value=>value.actionDiagnostics??value.diagnostics;
  assert.equal(get(create()).playback.maxAdditionalAgeMs,400);
  assert.equal(get(create({playbackMaxAdditionalAgeMs:250})).playback.maxAdditionalAgeMs,250);
 }
 const sync=createLocalOwnershipSync({reportEvery:2});assert.equal(sync.actionDiagnostics.reportCadence.reportEvery,2);
 const client=createOnlineClient({uploadCheckpointIntervalMs:50});assert.equal(client.performance().uploadCheckpointIntervalMs,50);client.close();
});

test('v1 ordinary owner generation honors reportEvery=2 and resets cadence diagnostics on clear',()=>{
 const sim=createSimulation({profile,networkOwnerId:'local',preset:{passives:[],guildPassives:[]},seed:2016,
  map:{sceneId:'cadence-fixture',lines:[{lineId:0,start:[-1000,0,0],end:[1000,0,0],type:'LINE_TYPE.LT_NORMAL'}]},
  actors:[{id:'local',team:0,position:[0,0,0],lineId:0},{id:'remote',team:1,position:[800,0,0],lineId:0}]});
 for(const actor of sim.state.actors){actor.inputLock=0;sim.enter(actor,'RSI_WAIT','cadence-fixture');}sim.drainEvents();
 const sync=createLocalOwnershipSync({reportEvery:2,combatPlaybackVersion:1}),reports=[];
 for(let i=1;i<=7;i++){const report=sync.afterStep(sim,'local',[],{held:[]});if(report)reports.push(report.frameSeq);}
 assert.deepEqual(reports,[1,3,5,7]);assert.equal(sync.actionDiagnostics.reportCadence.skippedByCadence,3);
 sync.clear();assert.equal(sync.actionDiagnostics.reportCadence.skippedByCadence,0);
});

test('ICE refresh coalesces peers, waits until due and returns defensive policy copies',async()=>{
 let now=0,calls=0,complete;
 const provider=createIceServerRefresh({iceServers:stun,refreshAfterMs:1000,clock:()=>now,
  load:()=>{calls++;return new Promise(resolve=>complete=resolve);}});
 const first=await provider.get();first[0].urls[0]='mutated';assert.deepEqual(await provider.get(),stun);
 now=1000;const a=provider.get(),b=provider.get();await Promise.resolve();assert.equal(calls,1);
 complete({rtcIceServers:[...stun,{urls:['turn:turn.example.invalid'],username:'new',credential:'temporary'}],rtcIceRefreshAfterMs:1000});
 assert.deepEqual(await a,await b);assert.equal((await provider.get())[1].username,'new');
 assert.equal(provider.performance().refreshes,1);assert.equal(provider.performance().pending,false);
});

test('failed or malformed ICE refresh preserves the last policy and retries after a bounded delay',async()=>{
 let now=1000,calls=0;
 const provider=createIceServerRefresh({iceServers:stun,refreshAfterMs:1000,clock:()=>now,load:async()=>{calls++;return {rtcIceServers:[{urls:'https://invalid'}]};}});
 now=2000;assert.deepEqual(await provider.get(),stun);assert.equal(calls,1);
 now=6999;await provider.get();assert.equal(calls,1);now=7000;await provider.get();assert.equal(calls,2);
 assert.equal(provider.performance().failures,2);
});

test('unconfigured TURN never makes a refresh request',async()=>{
 const provider=createIceServerRefresh({iceServers:stun,load:()=>{throw Error('must not call');},clock:()=>1e12});
 assert.deepEqual(await provider.get(),stun);assert.equal(provider.performance().refreshes,0);
});

test('a synchronously throwing refresh does not leave a settled request installed forever',async()=>{
 let now=0,calls=0;
 const provider=createIceServerRefresh({iceServers:stun,refreshAfterMs:1000,clock:()=>now,load:()=>{calls++;throw Error('fixture');}});
 now=1000;await provider.get();assert.equal(provider.performance().pending,false);
 now=6000;await provider.get();assert.equal(calls,2);
});

test('route view recognizes TURN without direct=true and distinguishes server ACK from peer RTT',()=>{
 const rows=networkRouteRows([
  {dataUsable:true,direct:false,route:'relay',roundTripTimeMs:41.7},
  {dataUsable:true,direct:true,route:'direct',roundTripTimeMs:20},
  {dataUsable:true,route:'direct',pathArrival:{relayPreferred:true}},
  {dataUsable:true,route:'unknown'},
  {dataUsable:false,route:'relay'},
 ],{socketAckP50Ms:90});
 assert.deepEqual(rows.map(row=>[row.kind,row.latencyLabel,row.latencyMs]),[
  ['turn','RTT',42],['direct','RTT',20],['relay','ACK',90],['unknown','RTT',null],['relay','ACK',90]]);
 assert.deepEqual(rows.map(row=>row.label),['TURN','P2P','Server relay','Checking RTC route','Server relay']);
 assert.equal(networkRouteRows([])[0].kind,'relay');
 assert.equal(networkRouteRows([],{socketAckP50Ms:NaN})[0].latencyMs,null);
});

const settle=async()=>{for(let i=0;i<24;i++)await Promise.resolve();};
function peerFixture(){
 const peers=[];
 class Peer{
  constructor(config){this.config=structuredClone(config);this.connectionState='connected';peers.push(this);}
  createDataChannel(){return {readyState:'connecting',bufferedAmount:0,close(){}};}
  async createOffer(){return {type:'offer',sdp:'fixture'};}
  async setLocalDescription(value){this.localDescription={toJSON:()=>value};}
  close(){this.connectionState='closed';}
 }
 return {Peer,peers};
}
test('new peers share fresh TURN credentials, and a later room obtains renewed credentials',async t=>{
 const {Peer,peers}=peerFixture();let now=0,loads=0;
 const client=createOnlineClient({RTCPeerConnection:Peer,WebSocket:null,iceServers:stun,iceRefreshAfterMs:1000,clock:()=>now,
  fetch:async url=>({ok:true,json:async()=>url==='/api/online/ice'?{rtcIceServers:[...stun,
   {urls:['turn:turn.example.invalid'],username:`fresh-${++loads}`,credential:'fixture'}],rtcIceRefreshAfterMs:1000}:{}})});
 t.after(()=>client.close());
 const match=id=>({id,players:[{id:'a'},{id:'b'},{id:'c'},{id:'d'}]});
 await client.setMatch(match('one'),'a');await settle();
 assert.equal(loads,1);assert.equal(peers.length,3);assert.ok(peers.every(peer=>peer.config.iceServers[1].username==='fresh-1'));
 now=1000;await client.setMatch(match('two'),'a');await settle();
 assert.equal(loads,2);assert.equal(peers.length,6);assert.ok(peers.slice(3).every(peer=>peer.config.iceServers[1].username==='fresh-2'));
});

test('late ICE refresh cannot install peers into a cleared room',async t=>{
 const {Peer,peers}=peerFixture();let resolve;
 const response=new Promise(yes=>resolve=yes);
 const client=createOnlineClient({RTCPeerConnection:Peer,WebSocket:null,iceRefreshAfterMs:1000,
  fetch:async()=>({ok:true,json:()=>response})});t.after(()=>client.close());
 await client.setMatch({id:'retired',players:[{id:'a'},{id:'b'}]},'a');await settle();
 client.clearMatch();resolve({rtcIceServers:stun,rtcIceRefreshAfterMs:1000});await settle();
 assert.equal(peers.length,0);assert.deepEqual(client.connectivity(),[]);
});
