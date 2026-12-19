/** Local transport experiment. One scripted RF source and one receiving
 * client in an isolated 1v1 fixture. No renderer, combat or Internet traffic.
 * The seed controls delay per TCP read. Read boundaries and scheduling vary.
 */
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createDevServer} from '../../apps/server/dev-server.mjs';
import {createOnlineClient} from '../../apps/web/online-client.mjs';
import profile from '../../packages/combat-core/rf-profile.json' with {type:'json'};
import {createCombatPlaybackProducer} from '../../packages/online/combat-playback.mjs';
import {createOwnerStatusClock} from '../../packages/online/owner-status-clock.mjs';
import {encodeOwnedState} from '../../packages/online/owned-state.mjs';
import {createBattleDriverFactory} from '../../tests/server/fixtures/owned-controller-relay-driver-v7.mjs';
import {createHttpEventSourceClass} from '../http-event-source-peer.mjs';
import {createNodeOnlineSocketClass} from '../node-online-socket.mjs';
import {createCapacityTcpProxy} from './network-health-proxy-v7.mjs';

const {values}=parseArgs({options:{seconds:{type:'string',default:'12'},rounds:{type:'string',default:'2'}}});
const seconds=Number(values.seconds),rounds=Number(values.rounds);
assert.ok(Number.isInteger(seconds)&&seconds>=2&&seconds<=120,'--seconds must be 2 to 120');
assert.ok(Number.isInteger(rounds)&&rounds>=1&&rounds<=10,'--rounds must be 1 to 10');
const root=fileURLToPath(new URL('../../',import.meta.url));
const scratch=path.join(root,'artifacts/netcode-load/loopback');
const link={players:2,egressBytesPerSecond:625000,oneWayMs:30,jitterMs:15};
const plans=[['strict',50,20],['bounded',50,20],['adaptive',50,20],['strict',33,20],['strict',33,30]];
const roundMs=n=>Number(n.toFixed(2));
function summary(values){
  assert.ok(values.length&&values.every(Number.isFinite));
  const sorted=[...values].sort((a,b)=>a-b);
  return {n:values.length,mean:roundMs(values.reduce((a,b)=>a+b,0)/values.length),
    p95:roundMs(sorted[Math.ceil(values.length*.95)-1]),max:roundMs(sorted.at(-1))};
}
function bytes(proxy){
  const totals={up:0,down:0,receiverDown:0};
  for(const row of proxy.snapshot().flows){
    totals[row.direction]+=row.bytes;
    if(row.direction==='down'&&row.player===1)totals.receiverDown+=row.bytes;
  }
  return totals;
}

async function connect(port,{username,password},errors){
  const base='http://127.0.0.1:'+port;
  let cookie;
  const request=async(url,options={})=>{
    const response=await fetch(base+url,{...options,headers:{Origin:base,...options.headers,...(cookie?{Cookie:cookie}:{})}});
    if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
    return response;
  };
  const login=await request('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
  assert.equal(login.status,200);await login.body.cancel();
  const peer={poses:[],actions:[]};
  const client=createOnlineClient({fetch:request,EventSource:createHttpEventSourceClass({request}),
    WebSocket:createNodeOnlineSocketClass({base,cookie:()=>cookie}),RTCPeerConnection:null,peerMode:'relay',
    onError:error=>errors.push(error.message),onEvent(type,data){
      if(type==='match'){peer.match=data;client.refreshMatch(data,username).catch(error=>errors.push(error.message));}
      if(type==='state'&&data.pvp.phase==='fight')peer.fight=data;
      if(type==='peer-owned-state')peer.poses.push({frame:data.report.frameSeq,x:data.report.actor.x,at:performance.now()});
      if(type==='owner-actions')for(const action of data.actions)peer.actions.push({id:action.id,at:performance.now()});
      if(type==='server-error'||type==='disconnect')errors.push(type);
    }});
  async function heartbeat(){
    const response=await request('/api/heartbeat',{method:'POST'});
    assert.equal(response.status,200);assert.equal((await response.json()).ok,true);
  }
  return Object.assign(peer,{client,heartbeat});
}

async function trial(round,relayPacerMode,relayPacerIntervalMs,hz){
  const jitterSeed=20161219+round;
  const accounts=['motion-a','motion-b'].map(username=>({username,password:randomBytes(16).toString('hex'),role:'player'}));
  const accountRoot=await mkdtemp(path.join(scratch,'trial-'));
  const peers=[],errors=[];
  let skipLobbyMs=0,ctx,proxy;
  async function until(predicate,label){
    const end=performance.now()+5000;
    while(!predicate()){
      assert.deepEqual(errors,[]);assert.ok(performance.now()<end,'Timed out waiting for '+label);await sleep(5);
    }
  }
  try{
    const driverFactory=Object.assign(await createBattleDriverFactory(),{ownership:'local-owner-v1',professions:{RF:true}});
    ctx=await createDevServer({root,accountRoot,credentials:accounts[0],additionalCredentials:accounts.slice(1),driverFactory,
      now:()=>Date.now()+skipLobbyMs,peerMode:'relay',relayPacerMode,relayPacerIntervalMs});
    ctx.server.listen(0,'127.0.0.1');await once(ctx.server,'listening');
    proxy=await createCapacityTcpProxy({...link,upstreamPort:ctx.server.address().port,jitterSeed});
    for(const [i,account] of accounts.entries())peers.push(await connect(proxy.ports[i],account,errors));
    await Promise.all(peers.map(p=>p.client.open()));
    await until(()=>peers.every(p=>p.client.performance().relay?.active),'WebSocket welcomes');
    for(const peer of peers)await peer.client.join('1v1');
    skipLobbyMs=6000;await ctx.online.tick();
    await until(()=>peers.every(p=>p.match),'match');
    for(const peer of peers)await peer.client.ready(peer.match.id);
    await until(()=>peers.every(p=>p.fight),'fight');
    const [source,receiver]=peers,id=accounts[0].username;
    assert.equal(source.fight.ownership.combatPlaybackVersion,1);
    const epoch=source.fight.ownership.actors[id].epoch;
    const sim={profile,state:source.fight.snapshot,actor(key){return this.state.actors.find(a=>a.id===key);}};
    const actor=sim.actor(id),status=createOwnerStatusClock(),playback=createCombatPlaybackProducer({version:1});
    const sent=new Map(),expected=[],drift=[],heartbeats=[];
    const initial=bytes(proxy),start=performance.now();
    for(let i=0;i<hz*seconds;i++){
      const due=start+i*1000/hz;
      if(performance.now()<due)await sleep(due-performance.now());
      // The normal page sends a heartbeat even for a stationary receiver.
      if(i>0&&i%(hz*5)===0)for(const peer of peers){
        heartbeats.push(peer.heartbeat().catch(error=>errors.push(error.message)));
      }
      // Only movement and a once-per-second direction change vary. The
      // normal playback producer records the first controller and each turn.
      const frameSeq=1+i*(60/hz),phase=(i/hz)%2;
      actor.x=-500+240*Math.min(phase,2-phase);actor.facing=phase<1?1:-1;
      const held=[actor.facing===1?'RIGHT':'LEFT'];
      const report=encodeOwnedState(sim,id,{epoch,frameSeq});
      report.actor=status.encode(report.actor,epoch,frameSeq).actor;
      const action=playback.capture(sim,id,{epoch,frameSeq,held,report});
      if(action){expected.push(action.id);report.actions=[action];}
      const at=performance.now();drift.push(Math.max(0,at-due));
      sent.set(frameSeq,{at,x:actor.x});
      assert.equal(source.client.send({held,pressed:[],released:[]},report),frameSeq);
    }
    const lastFrame=1+(hz*seconds-1)*(60/hz);
    await until(()=>{
      const tx=source.client.performance();
      return receiver.poses.at(-1)?.frame===lastFrame&&!tx.socketAcknowledgements&&!tx.pendingFrames&&!tx.pendingActions;
    },'last pose and acknowledgements');
    await Promise.all(heartbeats);
    const traffic=bytes(proxy);
    for(const key of Object.keys(traffic))traffic[key]-=initial[key];
    const tx=source.client.performance(),diag=ctx.transportDiagnostics();
    assert.deepEqual(errors,[]);assert.equal(tx.sentPosts,0);assert.equal(tx.relay.active,true);
    assert.equal(diag.socketOpened,2);assert.equal(diag.sseOpened,2);
    assert.ok(diag.streams.length===2&&diag.streams.every(stream=>stream.compressed));
    const pacer=diag.ownedRelayPacers.find(row=>row.offered>0);
    assert.equal(pacer.intervalMs,relayPacerIntervalMs);assert.equal(pacer.adaptive,relayPacerMode==='adaptive');
    assert.equal(expected.length,seconds);
    assert.deepEqual(receiver.actions.map(a=>a.id),expected);
    for(const [i,pose] of receiver.poses.entries()){
      assert.ok(!i||pose.frame>receiver.poses[i-1].frame);
      assert.equal(pose.x,sent.get(pose.frame).x);
    }
    // Reconstruct the latest visible source timestamp on a fixed 5 ms
    // grid after startup. Coalesced reports leave the previous pose aging.
    const ages=[];let index=0;
    for(let ms=500;ms<seconds*1000;ms+=5){
      const t=start+ms;
      while(receiver.poses[index+1]?.at<=t)index++;
      const pose=receiver.poses[index];assert.ok(pose.at<=t);
      ages.push(t-sent.get(pose.frame).at);
    }
    return {round,jitterSeed,relayPacerMode,relayPacerIntervalMs,hz,seconds,generated:sent.size,delivered:receiver.poses.length,
      lastFrame,sourceAgeMs:summary(ages),deliveryMs:summary(receiver.poses.map(p=>p.at-sent.get(p.frame).at)),
      actionMs:summary(receiver.actions.map(a=>a.at-sent.get(a.id).at)),sourceLatenessMs:summary(drift),
      ackP95Ms:roundMs(tx.socketAckP95Ms),tcpBytes:traffic,pacer};
  }finally{
    for(const peer of peers)peer.client.close();
    ctx?.closeStreams();ctx?.online.close();await proxy?.close();
    if(ctx){ctx.server.closeAllConnections();await new Promise(resolve=>ctx.server.close(resolve));}
    assert.equal(path.dirname(accountRoot),scratch);await rm(accountRoot,{recursive:true,force:true});
  }
}

await mkdir(scratch,{recursive:true});
console.log(JSON.stringify({scope:'Local 1v1 scripted source, WebSocket upload and gzip SSE delivery. TCP payload bytes include framing, ACKs and the final drain. No RTC or WAN.',link,seconds,rounds}));
for(let round=0;round<rounds;round++){
  for(const plan of round%2?[...plans].reverse():plans)console.log(JSON.stringify(await trial(round,...plan)));
}
