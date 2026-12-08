import {createSimulation} from '../../packages/combat-core/index.mjs';
import profile from '../../packages/combat-core/rf-profile.json' with {type:'json'};

export const publicMap = {
  sceneId:'public-courtyard',
  lines:[{lineId:0,start:[-750,0,0],end:[750,0,0],type:'LINE_TYPE.LT_NORMAL'}],
  spawns:[{position:[-80,0,0],lineId:0},{position:[80,0,0],lineId:0}],
};
const keys=new Set(['LEFT','RIGHT','UP','Z']);
export function createMatch(map,practice){
  const starts=map.spawns.filter(s=>!s.kind||s.kind==='SetTeamStartPos');
  if(starts.length<2)throw Error('Map requires two team starts');
  const opposite=starts.find(s=>s.teamFlag!==starts[0].teamFlag);
  const positions=[starts[0],opposite??starts[1]];
  const actors=positions.map(({position,lineId},i)=>({
    id:'p'+(i+1),team:i,x:position[0],y:position[1],z:position[2],lineId,
    facing:positions[1-i].position[0]>position[0]?1:-1,
  }));
  // The public arena declares its own contact shape and first-hit rules.
  // The RF profile and combat executor still schedule attacks and apply damage.
  const sim=createSimulation({profile,map,actors,seed:2016,
    effectSampler:(_effect,actor)=>[{kind:'sphere',center:[actor.x+actor.facing*85,actor.y+75,actor.z],radius:90}]});
  let phase=practice?'playing':'waiting',winner=null;
  const inputs={p1:{held:[],pressed:[]},p2:{held:[],pressed:[]}};
  return {
    join(){if(phase!=='waiting')return false;phase='playing';return true;},
    input(id,held,pressed){
      if(!Array.isArray(held)||!Array.isArray(pressed)||held.length>8||pressed.length>8||
        ![...held,...pressed].every(key=>keys.has(key)))throw Error('Invalid controls');
      if(phase!=='playing')return;
      inputs[id].held=[...new Set(held)];
      inputs[id].pressed=[...new Set([...inputs[id].pressed,...pressed])];
    },
    tick(){
      if(phase!=='playing')return;
      sim.step(1/60,inputs,{snapshot:false});
      inputs.p1.pressed=[];inputs.p2.pressed=[];
      for(const actor of sim.state.actors){
        if(actor.hp<actor.hpMax){winner=actor.id==='p1'?'p2':'p1';phase='finished';break;}
      }
      sim.drainEvents();
    },
    view(){return {phase,winner,scene:map.sceneId,actors:sim.state.actors.map(a=>({
      id:a.id,x:a.x,y:a.y,z:a.z,facing:a.facing,state:a.state,animation:profile.states[a.state]?.raw?.ANIM_NAME,
      hp:a.hp,hpMax:a.hpMax,animationTime:a.animationTime,
    }))};}
  };
}
