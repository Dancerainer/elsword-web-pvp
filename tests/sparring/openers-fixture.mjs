import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
export async function fixture(sceneId,lineId) {
  const {profiles,presets,map,commonBuffs,versions,createRuntime}=assets.forScene(sceneId);
  const {native,samplers}=await createRuntime();
  const [,y,z]=map.lines.find(line=>line.lineId===lineId).start;
  return function arena(job,gap,end=300,side=1,mp=0,foe='RF') {
    const seed=2016;
    const actor=(id,team,professionId,x)=>({id,team,professionId,lineId,position:[x*side,y,z],facing:team?-side:side,loadout:createSparringLoadout(professionId)});
    const actors=[actor('ai',0,job,end-gap),actor('foe',1,foe,end)];
    const sim=createSimulation({actors,seed,map,commonBuffs,versions,profiles,presets,...samplers,
     profile:profiles[job],preset:{...presets[job],onlineMatch:true},nativeGeometry:native.geometry,
     nativeCommands:native.commands,nativeSkills:native.skills,nativeSkillValues:native.skillValues,
     nativeNasod:native.nasod,nativeCritical:native.critical,nativeManaBreak:native.manaBreak});
    const [me,target]=sim.state.actors;
    me.mp=mp;target.mp=0;
    sim.drainEvents();
    return {me,target,sim,map};
  };
}
export const arena=await fixture('elder-wally-castle-center-stage4',0);
export const garpai=await fixture('sander-garpai-rock-pvp',2);
export function packet(held,prev=[]){return {held,pressed:held.filter(k=>!prev.includes(k)),released:prev.filter(k=>!held.includes(k))}}
