import test from 'node:test';
import assert from 'node:assert/strict';
import {createPvpPractice} from '../../apps/web/pvp-practice.mjs';
import {PvpMatch} from '../../packages/pvp/index.mjs';

test('offline practice drains events exactly once and exposes one detached, post-drain snapshot per step',t=>{
  // Minimal host for a lifecycle test. No map movement or collision runs.
  const map={lines:[{lineId:1}],spawns:[true,true,false,false].map((teamFlag,index)=>({
    index,kind:'SetTeamStartPos',teamFlag,lineId:1,position:[index,0,0],facingRight:teamFlag,
  }))};
  const pending=[{type:'host-start'}];
  const practice=createPvpPractice({map,localId:'local',loadout:[],createSimulation:({players})=>({
    versions:{referenceVersion:'test',presetVersion:'test',programVersion:'test'},
    state:{actors:players.map(p=>({...p,hp:100,mpMax:300})),effects:[]},
    drainEvents:()=>pending.splice(0),step:()=>pending.push({type:'host-step'}),
  })});
  const intro=practice.state,snapshot=t.mock.method(PvpMatch.prototype,'snapshot');
  const start=practice.step(intro.introDuration,{});
  assert.equal(snapshot.mock.callCount(),1);
  assert.equal(start.pvp.phase,'fight');
  assert.deepEqual(start.events.map(e=>e.type),['host-start',...intro.events.map(e=>e.type),'fight-start','sound']);
  assert.deepEqual(start.pvp.events,[]);assert.deepEqual(start.pvp,practice.state);
  start.pvp.events.push({type:'discard'});start.pvp.players[0].name='discard';
  const before=snapshot.mock.callCount(),next=practice.step(1/60,{});
  assert.equal(snapshot.mock.callCount(),before+1);
  assert.deepEqual(next.events,[{type:'host-step'}]);
  assert.equal(next.pvp.players[0].name,'local');assert.deepEqual(next.pvp.events,[]);
  assert.deepEqual(next.pvp,practice.state);
});
