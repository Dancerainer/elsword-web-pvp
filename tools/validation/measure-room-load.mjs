/** Local 2v2 room-worker measurement. Set WEB_PVP_ASSET_ROOT to a prepared runtime.
 * Only actor generation is offline. Production child processes validate the
 * same trace at wall-clock speed and prepare three recipients per report.
 * No network listeners, clients, accounts, downloads or service changes. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {freemem} from 'node:os';
import {resolve} from 'node:path';
import {monitorEventLoopDelay, performance} from 'node:perf_hooks';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {createRoomWorkerFactory} from '../../apps/server/room-worker-factory.mjs';
import {serverSetting} from '../../apps/server/environment.mjs';
import {createLocalOwnershipSync} from '../../apps/web/input-prediction.mjs';
import {loadServerCombatAssets} from '../../packages/combat-assets/server-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {OWNERSHIP_PROTOCOL} from '../../packages/online/owned-state.mjs';
import {createNetworkPeerSimulation} from '../network-room-peer-v5.mjs';
import {canonicalPlaybackReport} from './measure-combat-playback-v12.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const assetRoot=resolve(serverSetting('ASSET_ROOT')??resolve(root,'artifacts'));
const players=['RF','LK','GM','MM'].map((professionId,i)=>({professionId,id:'owner'+i,team:i<2?0:1}));
const capabilities={ownerStatusVersion:1,continuousAuraVersion:2,combatPlaybackVersion:1};
const seed=2016,hz=60,warmupSeconds=2,seconds=5;
const round=n=>Math.round(n*1000)/1000;
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
function distribution(values){
  assert.ok(values.length);
  const sorted=values.toSorted((a,b)=>a-b);
  const p=q=>round(sorted[Math.ceil(sorted.length*q)-1]);
  return {p50:p(.50),p95:p(.95),p99:p(.99),max:p(1)};
}
async function waitFor(condition,timeoutMs,label){
  const until=performance.now()+timeoutMs;
  while(!condition()){
    if(performance.now()>=until)throw Error(label);
    await sleep(25);
  }
}

// Reuse the first fight snapshot, including its actual scene and team spawns.
// Owners move independently and alternate turns, jumps and normal attacks.
// There is no feedback from receiving peers or simulated network impairment.
async function makeTrace(assets,match,initial){
  const frames=Array.from({length:(warmupSeconds+seconds)*hz},()=>[]);
  for(const [index,{id}] of players.entries()){
    const sim=await createNetworkPeerSimulation({assets,createSimulation,match,snapshot:initial.snapshot,localPlayerId:id});
    let now=0;
    const sync=createLocalOwnershipSync({...capabilities,clock:()=>now});
    sync.reconcile(sim,initial,id);
    sim.drainEvents();
    let previous=[],sequence=0;
    for(const [i,frame] of frames.entries()){
      now=i*1000/hz;
      const t=(i+index*13)%120;
      const held=t<28?['RIGHT']:t<31?['Z']:t>=60&&t<88?['LEFT']:t>=88&&t<91?['UP']:[];
      const input={held,pressed:held.filter(k=>!previous.includes(k)),released:previous.filter(k=>!held.includes(k))};
      previous=held;
      sync.beforeStep(sim,id);
      sim.step(1/hz,{[id]:input},{snapshot:false});
      const raw=sync.afterStep(sim,id,sim.drainEvents(),input);
      if(!raw)continue;
      const owner=canonicalPlaybackReport(raw);
      frame.push({id,body:{sequence:sequence++,frames:[{...input,frameSeq:owner.frameSeq}],owner,peerReceipts:[]}});
    }
    sync.clear();
  }
  return frames;
}

function observe(room,type,data){
  if(data.matchId!==room.match.id||type==='room-failed'||type==='server-error')room.failed=true;
  if(type==='state'){
    room.phase=data.pvp.phase;
    if(room.phase==='fight')room.initial??=data;
  }
  if(type!=='owned-state'&&type!=='input')return;
  for(const {id} of players){
    const packet=data.__roomPackets?.[id];
    if(id===data.playerId?packet!==undefined:packet?.token!==room.match.id+'-'+id)room.failed=true;
    if(packet)room.prepared++;
  }
  if(type==='owned-state')room.poses++;
  else {room.actionEvents++;room.actions+=data.actions.length;}
}

async function replay(rooms,frames,measured){
  const rpc=[],lateness=[],errors=[],tasks=[];
  let admitted=0,actions=0,bytes=0;
  const histogram=monitorEventLoopDelay({resolution:20});
  histogram.enable();
  const cpu=process.cpuUsage(),wall=Date.now(),start=performance.now();
  for(const [i,frame] of frames.entries()){
    const due=start+i*1000/hz;
    await sleep(Math.max(0,due-performance.now()));
    lateness.push(Math.max(0,performance.now()-due));
    for(const room of rooms){
      const sample=room.driver.diagnostics();
      // Exclude the one-second window overlapping warmup.
      if(measured&&sample.sampledAtWallMs>=wall+1000)room.samples.set(sample.sampledAtWallMs,sample);
      for(const {id,body} of frame){
        const batch={matchId:room.match.id,...body};
        const size=Buffer.byteLength(JSON.stringify(batch));
        bytes+=size;
        const sent=performance.now();
        tasks.push(room.driver.submitInput(id,batch,size).then(reply=>{
          rpc.push(performance.now()-sent);
          assert.equal(reply.accepted,true);
          assert.equal(reply.ignored,undefined);
          assert.equal(reply.frameSeq,body.owner.frameSeq);
          assert.deepEqual(reply.consumedActionIds,body.owner.actions.map(action=>action.id));
          assert.deepEqual(reply.consumedHitIds,body.owner.hits.map(hit=>hit.id));
          admitted++;
          actions+=reply.consumedActionIds.length;
        }).catch(error=>errors.push(error)));
      }
    }
  }
  await sleep(Math.max(0,start+frames.length*1000/hz-performance.now()));
  await Promise.all(tasks);
  const elapsed=performance.now()-start,usage=process.cpuUsage(cpu);
  histogram.disable();
  if(errors.length)throw Error(errors.length+' rejected or mismatched owner replies: '+errors[0].message);
  assert.equal(admitted,tasks.length);
  assert.equal(rooms.reduce((n,r)=>n+r.poses,0),admitted);
  const prepared=rooms.reduce((n,r)=>n+r.prepared,0);
  assert.equal(prepared,(admitted+rooms.reduce((n,r)=>n+r.actionEvents,0))*(players.length-1));
  assert.equal(rooms.reduce((n,r)=>n+r.actions,0),actions);
  assert.ok(actions>0);
  for(const room of rooms){
    assert.ok(!room.failed&&room.phase==='fight'&&room.driver.diagnostics().pendingInputs===0&&room.driver.diagnostics().pendingBytes===0);
    room.poses=room.actions=room.actionEvents=room.prepared=0;
  }
  return {elapsedMs:round(elapsed),submitted:tasks.length,admitted,actions,prepared,inputBytes:bytes,
    rpcMs:distribution(rpc),schedulerLatenessMs:distribution(lateness),
    coordinatorRssMiB:round(process.memoryUsage.rss()/2**20),coordinatorCpuPercent:round((usage.user+usage.system)/10/elapsed),
    coordinatorLoopP95Ms:round(histogram.percentile(95)/1e6)};
}

function summarizeWorkers(rooms){
  const workers=rooms.map(room=>{
    const samples=[...room.samples.values()];
    assert.ok(samples.length>=2,'missing full worker measurement windows');
    const peak=key=>Math.max(...samples.map(row=>row[key]));
    return {samples:samples.length,cpuPercent:round(mean(samples.map(s=>s.cpuPercent))),
      peakSampledRssMiB:round(peak('rssBytes')/2**20),worstLoopP95Ms:round(peak('eventLoopDelayP95Ms')),
      peakPendingInputs:room.driver.diagnostics().maxPendingInputs};
  });
  const sum=key=>round(workers.reduce((n,r)=>n+r[key],0));
  return {workerCpuPercent:sum('cpuPercent'),sumWorkerPeakSampledRssMiB:sum('peakSampledRssMiB'),
    worstWorkerLoopP95Ms:Math.max(...workers.map(row=>row.worstLoopP95Ms)),workers};
}

function exited(pid){
  try{process.kill(pid,0);return false;} // Existence check only.
  catch(error){if(error.code==='ESRCH')return true;throw error;}
}

async function scenario(count,assets){
  // The coordinator normally publishes these fields for matchmaking. Here
  // matches are already fixed. Every child loads its own real battle driver.
  const metadataFactory=Object.assign(()=>assert.fail('expected a child process'),
    {versions:assets.versions,ownership:OWNERSHIP_PROTOCOL,professions:assets.professions});
  const factory=await createRoomWorkerFactory({root,assetRoot,metadataFactory});
  factory.relayBindings=match=>players.map(({id})=>({playerId:id,generation:1,
    token:match.id+'-'+id,splitDeltas:true,deltaVersion:3}));
  const rooms=[],pids=new Set();
  try{
    // Limit the simultaneous asset-loading burst and keep an OS memory margin.
    // This is a startup guard, not a process RSS limit. The parent already
    // holds the assets. Allow 1.375 GiB per worker plus a 1 GiB reserve.
    await memoryMargin(1+1.375*count);
    const started=performance.now();
    for(let first=0;first<count;first+=2){
      if(first>0)await memoryMargin(1+1.375*(count-first));
      await Promise.all(Array.from({length:Math.min(2,count-first)},async (_,i)=>{
        const match={id:'load-'+(first+i),mode:'2v2',players,seed,sceneId:assets.versions.sceneId,
          versions:assets.versions,loadingTimeoutSeconds:180,...capabilities};
        const room={match,poses:0,actions:0,actionEvents:0,prepared:0,samples:new Map()};
        room.driver=await factory({match,emit:(type,data)=>observe(room,type,data),finish:()=>{room.failed=true;}});
        rooms.push(room);
        pids.add(room.driver.diagnostics().pid);
      }));
    }
    const startupMs=round(performance.now()-started);
    assert.equal(pids.size,count);
    await Promise.all(rooms.flatMap(r=>players.map(p=>r.driver.ready(p.id))));
    await waitFor(()=>rooms.every(r=>r.phase==='fight'),15000,'fight gate timed out');
    const first=rooms[0];
    trace??=await makeTrace(assets,first.match,first.initial);
    const {id,body}=trace.flat()[0];
    for(const room of rooms){
      const other=rooms.find(r=>r!==room);
      const wrong={...body,matchId:other?.match.id??'no-such-room'};
      await assert.rejects(room.driver.submitInput(id,wrong,Buffer.byteLength(JSON.stringify(wrong))),/player-not-in-match/);
    }
    await replay(rooms,trace.slice(0,warmupSeconds*hz),false);
    const measurement=await replay(rooms,trace.slice(warmupSeconds*hz),true);
    assert.equal(factory.workerDiagnostics().recentFailures.length,0);
    return {rooms:count,startupMs,...measurement,...summarizeWorkers(rooms),isolationChecked:true};
  }finally{
    for(const room of rooms)room.driver.stop();
    factory.close();
    assert.equal(factory.workerDiagnostics().active,0);
    await waitFor(()=>[...pids].every(exited),5000,'room worker did not exit');
  }
}

async function memoryMargin(gib){
  const enough=()=>freemem()>=gib*2**30;
  if(enough())return;
  console.error('Waiting up to 30 s for '+gib+' GiB free memory');
  await waitFor(enough,30000,'insufficient free memory for the requested worker count');
}

let trace;
await memoryMargin(5);
const assets=await loadServerCombatAssets({root,assetRoot});
assert.equal(Object.values(assets.professions).filter(Boolean).length,12,'a full prepared runtime is required');
const results=[];
for(const count of [1,2,4]){
  const result=await scenario(count,assets);
  result.cleanupChecked=true; // scenario returns only after the OS exit checks in its finally block.
  results.push(result);
  console.error(JSON.stringify(result));
}
console.log(JSON.stringify({node:process.version,platform:process.platform,seed,players,hz,warmupSeconds,seconds,
  scene:assets.versions.sceneId,program:assets.versions.program,resources:assets.versions.resourceSha256,
  nativeProgram:assets.versions.nativeProgram,traceSha256:createHash('sha256').update(JSON.stringify(trace)).digest('hex'),
  scope:'Local worker RPC with relay packet preparation. Excludes HTTP, sockets, network transit, rendering and peer feedback.',
  units:'CPU percent per logical core. Loop delay histograms include a 20 ms sampling interval. Worker RSS sums per-process sampled peaks. Coordinator RSS includes the runtime and offline trace. Peak input count includes warmup.',
  results},null,2));
