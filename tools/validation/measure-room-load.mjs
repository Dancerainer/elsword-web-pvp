/** Controlled 2v2 benchmark, no sockets or accounts. Node 24 on Windows/Linux.
 * WEB_PVP_ASSET_ROOT=/path/to/assets node tools/validation/measure-room-load.mjs
 *   --mode=both --rooms=1,2,4 --runs=3
 * A fresh coordinator per mode reopens the requested rooms for each run.
 * Offline actor generation runs in separate processes that exit before timing. */
import assert from 'node:assert/strict';
import {fork,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {freemem} from 'node:os';
import {resolve} from 'node:path';
import {monitorEventLoopDelay,performance} from 'node:perf_hooks';
import {createInterface} from 'node:readline';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createBattleDriverFactory} from '../../apps/server/battle-driver.mjs';
import {createRoomWorkerFactory} from '../../apps/server/room-worker-factory.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const assetRoot=resolve(process.env.WEB_PVP_ASSET_ROOT??process.env.RF_ASSET_ROOT??resolve(root,'artifacts'));
const initialMatch=versions=>({id:'load-0',mode:'2v2',players,seed,sceneId:versions.sceneId,
  versions,loadingTimeoutSeconds:180,...capabilities});
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const mib=bytes=>round(bytes/2**20);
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

// Recreate the original production opening once, independent of the candidate.
// Tick synchronously so client simulation cannot block live rooms or trigger a
// source timeout. Use the same scene-level versions as the historical fixture.
async function opening(){
  const factory=await createBattleDriverFactory({root,assetRoot,roomCatalog:false});
  assert.equal(Object.values(factory?.professions??{}).filter(Boolean).length,12,'a full prepared runtime is required');
  const match=initialMatch(factory.mapVersions(factory.versions.sceneId));
  let initial;
  const driver=await factory({match,emit(type,data){
    if(type==='state'&&data.pvp.phase==='fight')initial??=data;
  },finish:()=>assert.fail('unexpected end during intro')});
  try{
    for(const player of players)driver.ready(player.id);
    for(let n=0;n<150&&!initial;n++)driver.tick(.1);
    assert.ok(initial,'missing initial fight snapshot');
    return {match,initial};
  }finally{driver.stop();}
}

async function makeTrace({match,initial}){
  const {loadServerCombatAssets}=await import('../../packages/combat-assets/server-assets.mjs');
  const {createSimulation}=await import('../../packages/combat-core/index.mjs');
  const {createNetworkPeerSimulation}=await import('../network-room-peer-v5.mjs');
  const {createLocalOwnershipSync}=await import('../../apps/web/input-prediction.mjs');
  const {canonicalPlaybackReport}=await import('./measure-combat-playback-v12.mjs');
  const assets=await loadServerCombatAssets({root,assetRoot});
  assert.deepEqual(assets.versions,match.versions,'runtime changed during trace preparation');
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
  if(data.matchId!==room.match.id||type==='room-failed'||type==='server-error'||type==='battle-source-timeout')room.failed=true;
  if(type==='state'){
    room.phase=data.pvp.phase;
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

// Poll all room PIDs in one pass. Production metrics are independently phased
// and begin after initialization, so their individual peaks cannot be added
// to infer concurrent memory demand. No polling on the critical RPC path.
function memoryReader(){
  if(process.platform==='linux')return {
    read:pids=>pids.map(pid=>{
      const status=readFileSync('/proc/'+pid+'/status','utf8');
      return Number(/^VmRSS:\s+(\d+) kB/m.exec(status)?.[1])*1024;
    }),
    close(){}
  };
  assert.equal(process.platform,'win32','RSS sampling requires Linux or Windows');
  // One persistent hidden process, numeric PID input only, no process scans.
  const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',`
    $ErrorActionPreference='Stop'
    while($null -ne ($line=[Console]::ReadLine())){
      $bytes=foreach($n in $line.Split(',')){
        $p=[System.Diagnostics.Process]::GetProcessById([int]$n)
        try{$p.WorkingSet64}finally{$p.Dispose()}
      }
      [Console]::WriteLine(($bytes -join ','))
    }`],{stdio:['pipe','pipe','inherit'],windowsHide:true});
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  const exit=once(child,'close');
  return {
    async read(pids){
      child.stdin.write(pids.join(',')+'\n');
      const {value,done}=await lines.next();
      assert.ok(!done,'Windows RSS sampler exited');
      return value.split(',').map(Number);
    },
    async close(){
      child.stdin.end();
      const [code]=await exit;
      assert.equal(code,0,'Windows RSS sampler failed');
    }
  };
}

function startMeter(factory,reader){
  const rows=[];
  let phase='startup',error;
  const polling=(async()=>{
    while(phase){
      const tag=phase,ids=factory.workerDiagnostics().workers.map(w=>w.pid);
      if(ids.length){
        const bytes=await reader.read([process.pid,...ids]);
        assert.ok(bytes.length===ids.length+1&&bytes.every(n=>Number.isFinite(n)&&n>0),'missing PID memory reading');
        const [coordinator,...workers]=bytes,rooms=workers.reduce((a,b)=>a+b,0);
        rows.push({tag,rooms,coordinator,total:rooms+coordinator});
      }
      await sleep(100);
    }
  })().catch(e=>{error=e;});
  return {
    phase(name){phase=name;},
    async stop(){phase=null;await polling;if(error)throw error;},
    summary(){
      const sample=tag=>{
        const group=rows.filter(row=>row.tag===tag);
        assert.ok(group.length,'missing '+tag+' memory samples');
        const values=key=>distribution(group.map(row=>row[key]/2**20));
        const rooms=values('rooms'),total=values('total');
        return {samples:group.length,workerMedianMiB:rooms.p50,workerPeakMiB:rooms.max,
          coordinatorMedianMiB:values('coordinator').p50,totalMedianMiB:total.p50,totalPeakMiB:total.max};
      };
      return {startup:sample('startup'),fight:sample('fight'),peakIncludingWarmupMiB:mib(Math.max(...rows.map(r=>r.total)))};
    },
  };
}

async function scenario(count,metadataFactory,mode,trace,reader){
  // Guard launch headroom; these are not runtime limits. Avoid charging a
  // catalog run for the legacy worker's much larger allocation.
  const margin=remaining=>memoryMargin(1+remaining*(mode==='catalog'?0.5:1.375));
  await margin(count);
  const factory=await createRoomWorkerFactory({root,assetRoot,metadataFactory});
  factory.relayBindings=match=>players.map(({id})=>({playerId:id,generation:1,
    token:match.id+'-'+id,splitDeltas:true,deltaVersion:3}));
  const rooms=[],pids=new Set(),meter=startMeter(factory,reader);
  try{
    const started=performance.now();
    for(let first=0;first<count;first+=2){
      if(first>0)await margin(count-first);
      await Promise.all(Array.from({length:Math.min(2,count-first)},async (_,i)=>{
        const match={...initialMatch(metadataFactory.mapVersions(metadataFactory.versions.sceneId)),id:'load-'+(first+i)};
        const room={match,poses:0,actions:0,actionEvents:0,prepared:0,samples:new Map()};
        room.driver=await factory({match,emit:(type,data)=>observe(room,type,data),finish:()=>{room.failed=true;}});
        rooms.push(room);
        const {pid,roomMode}=room.driver.diagnostics();
        pids.add(pid);
        // A pre-catalog checkout reports no mode and can only serve as full.
        assert.equal(roomMode??'full',mode,'worker used an unexpected room path');
      }));
    }
    const startupMs=round(performance.now()-started);
    meter.phase('intro');
    assert.equal(pids.size,count);
    await Promise.all(rooms.flatMap(r=>players.map(p=>r.driver.ready(p.id))));
    await waitFor(()=>rooms.every(r=>r.phase==='fight'),15000,'fight gate timed out');
    const {id,body}=trace.flat()[0];
    for(const room of rooms){
      const other=rooms.find(r=>r!==room);
      const wrong={...body,matchId:other?.match.id??'no-such-room'};
      await assert.rejects(room.driver.submitInput(id,wrong,Buffer.byteLength(JSON.stringify(wrong))),/player-not-in-match/);
    }
    await replay(rooms,trace.slice(0,warmupSeconds*hz),false);
    meter.phase('fight');
    const measurement=await replay(rooms,trace.slice(warmupSeconds*hz),true);
    assert.equal(factory.workerDiagnostics().recentFailures.length,0);
    return {rooms:count,startupMs,...measurement,...summarizeWorkers(rooms),concurrentRss:meter.summary(),isolationChecked:true};
  }finally{
    // Finish any OS query before a room exits.
    try{await meter.stop();}finally{
      for(const room of rooms)room.driver.stop();
      factory.close();
      assert.equal(factory.workerDiagnostics().active,0);
      await waitFor(()=>[...pids].every(exited),5000,'room worker did not exit');
    }
  }
}

async function memoryMargin(gib){
  const enough=()=>freemem()>=gib*2**30;
  if(enough())return;
  console.error('Waiting up to 30 s for '+gib+' GiB free memory');
  await waitFor(enough,30000,'insufficient free memory for the requested worker count');
}

async function measure({mode,counts,runs,versions,trace,traceSha256}){
  assert.equal(sha(trace),traceSha256);
  const t=performance.now();
  const metadata=await createBattleDriverFactory({root,assetRoot,roomCatalog:mode==='catalog'});
  const coordinatorStartupMs=round(performance.now()-t);
  assert.equal(typeof metadata.roomBootstrap==='function',mode==='catalog','metadata factory path mismatch');
  assert.deepEqual(metadata.mapVersions(versions.sceneId),versions,'coordinator and fixture runtime differ');
  const coordinatorInitPeakMiB=mib(process.resourceUsage().maxRSS*1024);
  const reader=memoryReader(),results=[];
  try{
    await reader.read([process.pid]); // Start the OS sampler outside timed room creation.
    for(let run=1;run<=runs;run++)for(const count of counts){
      const result=await scenario(count,metadata,mode,trace,reader);
      const row={mode,run,...result,cleanupChecked:true,coordinatorAfterCloseMiB:mib(process.memoryUsage.rss())};
      results.push(row);
      console.error(JSON.stringify(row));
    }
  }finally{await reader.close();}
  return {mode,coordinatorStartupMs,coordinatorInitPeakMiB,results};
}

// Send the fixed trace through local IPC, never to a listening server. Waiting
// for process close also releases each preparation stage before the next.
async function isolated(task,payload){
  await memoryMargin(3);
  const child=fork(fileURLToPath(import.meta.url),['--child',task],{
    execArgv:[],serialization:'advanced',stdio:['ignore','ignore','inherit','ipc'],windowsHide:true});
  let value;
  child.once('message',result=>{value=result;});
  const exit=once(child,'close');
  child.send(payload);
  const [code]=await exit;
  assert.ok(code===0&&value,task+' failed');
  return value;
}

async function main(){
  const {values}=parseArgs({options:{
    mode:{type:'string',default:'catalog'},rooms:{type:'string',default:'1,2,4'},runs:{type:'string',default:'1'}
  }});
  assert.ok(['catalog','full','both'].includes(values.mode),'--mode=catalog|full|both');
  const counts=values.rooms.split(',').map(Number),runs=Number(values.runs);
  assert.ok(counts.every(n=>[1,2,4].includes(n))&&new Set(counts).size===counts.length,'--rooms=1,2,4 or a subset');
  assert.ok(Number.isSafeInteger(runs)&&runs>0,'--runs must be a positive integer');
  const start=await isolated('opening',{}),versions=start.match.versions;
  const trace=await isolated('trace',start),traceSha256=sha(trace);
  const measurements=[];
  for(const mode of values.mode==='both'?['full','catalog']:[values.mode]){
    measurements.push(await isolated('measure',{mode,counts,runs,versions,trace,traceSha256}));
  }
  console.log(JSON.stringify({node:process.version,platform:process.platform,seed,players,hz,warmupSeconds,seconds,
    scene:versions.sceneId,program:versions.program,resources:versions.resourceSha256,nativeProgram:versions.nativeProgram,traceSha256,
    scope:'Local worker RPC including relay preparation. No HTTP, sockets, rendering, peer feedback or network impairment.',
    units:'CPU percent per logical core. Loop histograms sample every 20 ms. Worker peaks use independent one-second samples. Concurrent RSS uses one OS pass about every 100 ms and can count shared pages twice. Coordinator includes the trace, not the offline simulation.',
    coordinators:measurements.map(({results,...metadata})=>metadata),results:measurements.flatMap(m=>m.results)},null,2));
}

if(process.argv[2]==='--child'&&process.send){
  const tasks={opening,trace:makeTrace,measure};
  const [payload]=await once(process,'message');
  const result=await tasks[process.argv[3]](payload);
  process.send(result,()=>process.disconnect());
}else await main();
