/** Current web protocol fixtures. No target-client behavior or network timing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compactOwnedSocketRoom,createOwnedRoomEncoder,roomStateOutput} from '../../apps/server/owned-socket-room.mjs';
import {createLocalOwnerBattleDriver} from '../../apps/server/local-owner-driver.mjs';
import {PvpMatch} from '../../packages/pvp/index.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {encodeOwnedState} from '../../packages/online/owned-state.mjs';
import profile from '../../packages/combat-core/rf-profile.json' with {type:'json'};

const bytes=value=>Buffer.byteLength(JSON.stringify(value));
function snapshot(){
  return {
    matchId:'room:\n"\\\u{1f525}',
    snapshot:{actors:[
      {id:'a',hp:45,pvpDead:false,pvpWhiteFlash:true,privateField:'per-life template'},
      {id:'b',hp:80,pvpPresentation:null,onlineBuffs:[{id:4,text:'"quoted"'}]},
    ]},
    ownership:{mode:'local-owner-v1',actors:{a:{epoch:3},b:{epoch:2}}},
    owners:{a:{epoch:3}},
    events:[],
  };
}

test('one room broadcast distinguishes every life mask and advances independent ledgers on cache hits',()=>{
  const data=snapshot(),encode=createOwnedRoomEncoder(data);
  const smallA={id:'a',pvpDead:false,pvpWhiteFlash:true};
  const smallB={id:'b',pvpPresentation:null,onlineBuffs:[{id:4,text:'"quoted"'}]};
  for(const hasA of [true,false])for(const hasB of [true,false]){
    for(let n=0;n<3;n++){
      const epochs=new Map([['a',hasA?3:2],['b',hasB?2:1]]);
      const expected={...data,
        snapshot:{actors:[hasA?smallA:data.snapshot.actors[0],hasB?smallB:data.snapshot.actors[1]]},
        owners:{},snapshotDelta:true};
      const projected=compactOwnedSocketRoom(data,new Map(epochs));
      assert.deepEqual(projected,{data:expected,critical:!hasA||!hasB});
      assert.deepEqual(encode(epochs),{json:JSON.stringify(expected),critical:!hasA||!hasB});
      assert.deepEqual([...epochs],[['a',3],['b',2]]);
    }
  }
  // A later broadcast must observe the new values, even if the driver reuses data.
  data.snapshot.actors[0].pvpWhiteFlash=false;
  data.events.push({type:'death'});
  const packet=createOwnedRoomEncoder(data)(new Map([['a',3],['b',2]]));
  assert.ok(packet.critical);
  assert.equal(JSON.parse(packet.json).snapshot.actors[0].pvpWhiteFlash,false);
});

test('the authoritative path keeps the original snapshot and has no ledger side effects',()=>{
  const data={...snapshot(),ownership:{mode:'server-authoritative'}};
  const encode=createOwnedRoomEncoder(data);
  const seen=new Map();
  assert.deepEqual(encode(seen),{json:JSON.stringify(data),critical:false});
  assert.equal(seen.size,0);
  data.events.push({type:'fight-start'});
  assert.deepEqual(createOwnedRoomEncoder(data)(seen),{json:JSON.stringify(data),critical:true});
});

test('room IPC charges exact state, escaped packets and reconnect actions at the output cap',()=>{
  const base=snapshot(),actions={a:{epoch:3,frameSeq:7,actions:[{id:1,text:'\u{1f4a8}\n"'}]}};
  const packets={a:{token:'\n\\"',json:JSON.stringify(base)}};
  const envelope=data=>({kind:'event',type:'state',data:{...data,__roomPackets:packets},seed:{...data,recentActions:actions}});
  const cap=16*1024*1024;
  const start=bytes(envelope({...base,pad:''}));
  for(const length of [0,Math.floor((cap-start)/2),Math.floor((cap-start)/2)+1]){
    const data={...base,pad:'x'.repeat(length)};
    const result=roomStateOutput(data,packets,actions,bytes(data));
    assert.equal(result.bytes,start+2*length);
    assert.equal(result.bytes,bytes(envelope(data)));
    assert.deepEqual(result.message,envelope(data));
  }
  // Drivers which do not provide a measured state must use the full calculation.
  assert.equal(roomStateOutput(base,packets,actions).bytes,undefined);
  const collision={...base,recentActions:{}};
  assert.equal(roomStateOutput(collision,packets,actions,bytes(collision)).bytes,undefined);
});

test('ordinary inputs do not clone the PvP room and broadcasts retain detached snapshots and exact counts',t=>{
  const players=['a','b'].map((id,team)=>({id,team,loadout:Array(8).fill(null)}));
  const map={sceneId:'packet-fixture',lines:[{lineId:0,start:[-5000,0,0],end:[5000,0,0],type:'LINE_TYPE.LT_NORMAL'}],
    starts:players.map((p,i)=>({index:i,kind:'SetTeamStartPos',teamFlag:!p.team,position:[i*1000,0,0],lineId:0,facingRight:true}))};
  const simulation=createSimulation({profile,map,actors:players.map((p,i)=>({...p,position:[i*1000,0,0]})),seed:16,
    versions:{referenceVersion:'fixture',presetVersion:'fixture',programVersion:'fixture'}});
  const pvp=new PvpMatch({players,map,seed:16,mode:'1v1',versions:simulation.versions});
  const original=pvp.snapshot.bind(pvp);
  let copies=0,broadcasts=0,broadcastBytes=0;
  pvp.snapshot=()=>{copies++;return original();};
  const driver=createLocalOwnerBattleDriver({match:{id:'packet-fixture',players,mode:'1v1'},simulation,pvp,manual:true,clock:()=>0,
    emit(type,data,count){
      if(type!=='state')return;
      assert.equal(count,bytes(data));broadcasts++;broadcastBytes+=count;
      data.pvp.phase='result';data.snapshot.actors[0].hp=0;
    },finish(){throw Error('unexpected result');}});
  t.after(()=>driver.stop());
  for(const p of players)driver.ready(p.id);
  driver.tick(10);
  const owner=encodeOwnedState(simulation,'a',{epoch:1,frameSeq:3});
  const n=copies;
  const reply=driver.submitInput('a',{sequence:1,frames:[{held:[],frameSeq:3}],owner});
  assert.equal(reply.accepted,true);
  assert.equal(copies,n);
  driver.tick(.1);
  const value=driver.snapshot();
  assert.equal(value.stats.broadcastBytes,broadcastBytes);
  assert.equal(value.stats.broadcasts,broadcasts);
  assert.equal(value.pvp.phase,'fight');
  assert.ok(value.snapshot.actors[0].hp>0);
});
