import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {chooseTeamSpawns,PvpMatch} from '../../packages/pvp/index.mjs';

export const packet=(held,previous)=>({held,pressed:held.filter(k=>!previous.includes(k)),
  released:previous.filter(k=>!held.includes(k))});

// Earlier duels tapped Z on the way up instead of holding through
// the opposing jump slash. Replay the tap for later pressure tests.
export function tappedJumpSlash(rf,lk,previous,input) {
  const clash=rf.state==='RSI_JUMP_COMBO_Z' && lk.state==='RSI_JUMP_COMBO_Z' &&
    rf.vy>0 && lk.vy<0 && input.held.length===1 && input.held[0]==='Z';
  return packet(clash?[]:input.held,previous);
}

// Preserve the vertical takeoff from the earlier core-refill exchange.
// The current RF pursues the falling target and wins the first touch,
// so two later shelf and Vitality checks would never see their setup.
export function replayVerticalRefill() {
  let pending=false,previous=[],used=false;
  return (rf,foe,events,input)=>{
    if (!used && events.some(e=>e.type==='reawakenCoreRefill' && e.actorId===rf.id)) pending=true;
    const jump=pending && rf.state==='RSI_WAIT' && rf.grounded &&
      foe.state==='RSI_JUMP_DOWN' && foe.worldStop>0 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id &&
      input.held.length===1 && input.held[0]===(rf.facing>0?'RIGHT':'LEFT');
    if (jump) {pending=false;used=true;}
    const next=packet(jump?['UP']:input.held,previous);
    previous=next.held;
    return next;
  };
}

// Restore one earlier tap when GM jumps up under a falling Raven.
// Holding Z here now breaks on the fourth jab and ends the round
// before the later Gale and frozen descent challenges are reached.
export function replayFallingTap() {
  let serial,previous=[];
  return (rf,foe,input)=>{
    if (serial==null && foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' &&
        rf.state==='RSI_JUMP_COMBO_Z' && rf.vy<0 && foe.vy>0 && rf.y-foe.y>200 &&
        Math.abs(rf.x-foe.x)<100 && previous.includes('Z')) serial=rf.stateSerial;
    const held=serial!=null && serial===rf.stateSerial ? input.held.filter(k=>k!=='Z') : input.held;
    const replay=packet(held,previous);
    previous=held;
    return replay;
  };
}

// Advance both controllers from their own team spawns. Save the moment
// before the decision for input challenges and negative controls.
export async function opening(sceneId,seed,professions,side,at,reverse=false,setup) {
  const scene=assets.forScene(sceneId);
  const {map,profiles,presets,commonBuffs,versions}=scene;
  const {native,samplers}=await scene.createRuntime();
  const players=professions.map((professionId,team)=>({
    id:team?'practice-model-1':'player',team:reverse?1-team:team,professionId,loadout:createSparringLoadout(professionId)
  }));
  const spawn=chooseTeamSpawns(map,players);
  const sim=createSimulation({actors:players.map((p,i)=>({...p,...spawn[i]})),seed,map,profiles,presets,
    commonBuffs,versions,...samplers,profile:profiles[professions[0]],preset:{...presets[professions[0]],onlineMatch:true},
    nativeGeometry:native.geometry,nativeCommands:native.commands,nativeSkills:native.skills,
    nativeSkillValues:native.skillValues,nativeManaBreak:native.manaBreak,
    nativeNasod:native.nasod,nativeCritical:native.critical});
  const match=new PvpMatch({players,mode:'1v1',map,versions,seed});
  match.start(sim);
  const policy=(a,skillAvailability=i=>sim.skillAvailability(a.id,i))=>createSparringAI(a.professionId,{seed,skillAvailability,
    combatProfile:b=>sim.profileFor(b)});
  function advance(inputs) {
    if(inputs)sim.step(match.timeScale/60,inputs,{snapshot:false});
    const events=sim.drainEvents();
    for(const e of events)if(e.type==='hit' && e.amount>0)
      match.recordHit({attackerId:e.actorId,targetId:e.targetId,damage:e.amount});
    match.advance(1/60,sim);
    return events.concat(match.drainEvents());
  }
  const attacker=sim.actor(players[side].id),defender=sim.actor(players[1-side].id);
  const attack=policy(attacker),defend=policy(defender);
  let events=[];
  for(let tick=1;tick<at;tick++){
    if(match.state.phase!=='fight'){events=advance();continue;}
    const live={[attacker.id]:attack.input(attacker,defender,events,map),
      [defender.id]:defend.input(defender,attacker,events,map)};
    events=advance(setup?setup(tick,live):live);
  }
  const initial=sim.snapshot(),round=match.snapshot();

  return {map,attacker,defender,sim,match,policy,advance,attack,defend,events,initial,round};
}

// RF's previous roof rush committed to one dash jump before attacking.
// Keep that challenge independent of how early today's RF intercepts X.
// Both fighters still start at team spawns with their normal resources.
export function roofRush(direction,jump,slash) {
  const forward=direction>0?'RIGHT':'LEFT';
  let tick=0,last=[];
  return {input(){
    const t=tick++;
    const held=t===2 || t>slash ? [] : t===jump ? [forward,'UP'] :
      t===slash ? [forward,'Z'] : [forward];
    const next=packet(held,last);
    last=held;
    return next;
  }};
}

// Reproduce the earlier command-only ZZZ branch while setting up a
// later challenge. Save Sonic Blade and Armageddon Blade for later.
// This changes only the attacker's choice, never the simulation or
// the defender's inputs. The live conversions have their own tests.
export function saveLkBlueSkills({sim,policy},lk) {
  return policy(lk,slot=>{
    const skill=sim.skillAvailability(lk.id,slot);
    if (lk.state==='RSI_COMBO_ZZZ' && lk.wayOfSword.state===2 && (slot===3 || slot===7))
      return {...skill,available:false};
    return skill;
  });
}

// Replay the earlier walking jump for tests of later defenses. On the
// raised dash approach the new RF lands on the upper floor, preventing
// the exchange that used to set up those tests. Keep both controllers
// live and change only the four steps and the diagonal takeoff.
export async function walkingJumpOpening(...args) {
  const match=await opening(...args),live=match.attack;
  let replayed=false,steps=[],previous=[];
  match.attack={...live,input(rf,lk,events,map) {
    const current=live.input(rf,lk,events,map);
    if (!replayed && lk.professionId==='LK' && rf.state==='RSI_WAIT' &&
        lk.state==='RSI_DASH' && rf.grounded && lk.grounded && lk.worldStop>0 &&
        lk.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id && rf.facing===lk.facing &&
        lk.y-rf.y>220 && (rf.x-lk.x)*rf.facing>300) {
      const dir=rf.facing>0?'LEFT':'RIGHT';
      steps=[[dir],[dir],[dir],[dir],[dir,'UP']];
      replayed=true;
    }
    const input=packet(steps.shift()??current.held,previous);
    previous=input.held;
    return input;
  }};
  return match;
}
