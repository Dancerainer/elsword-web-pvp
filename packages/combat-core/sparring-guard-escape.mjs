import {clearDropDeck} from './sparring-lane-navigation.mjs';
import {parryStates} from './nasod-guard.mjs';
import {retreatLane} from './sparring-armor-run.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';
import {lineMotionBasis} from './map-mechanics.mjs';

// On a bend, world depth changes as both fighters move along the deck.
// Only cross a committed attack on this exact segment, with a continuous
// path beyond the attacker. A neighboring ledge cannot extend the exit.
function curvedPass(self,foe,map,reach,range) {
  if (!foe.grounded || self.lineId==null || self.lineId!==foe.lineId) return false;
  // Keep the guard through movement and buffs. Respond to commands,
  // Mega Drill Break, Armor Break, Power Break and Drastic Charge.
  if (foe.skillId==null ? !foe.state.includes('COMBO_') :
      ![24203,21204,28203,28206].includes(foe.skillId)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!floor || Math.abs(floor.end[2]-floor.start[2])<=25) return false;
  const {direction,depth}=lineMotionBasis(self,map);
  const dx=foe.x-self.x,dy=foe.y-self.y,dz=foe.z-self.z;
  const forward=(dx*direction[0]+dy*direction[1]+dz*direction[2])*self.facing;
  if (forward<35 || forward>range || Math.abs(dx*depth[0]+dz*depth[2])>20) return false;
  return retreatArc(map,self,self.facing)?.reach>=reach;
}

// A close drill keeps attacking the original lane after Roll crosses it.
// Reserve room for the active roll, then check support through recovery.
function shortDrillExit(self,foe,map,lane,ahead) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' || foe.skillId!==24203 ||
      foe.state!=='RSI_A_RF_MEGADRILL_BREAK' || !foe.grounded || self.lineId!==foe.lineId ||
      ahead>120 || !(lane?.local>=360) || Math.abs(foe.z-self.z)>35 ||
      Math.abs(lane.origin.start[1]-lane.origin.end[1])>8) return false;
  const wall=(self.facing>0?map.bounds?.max:map.bounds?.min)?.[0];
  if (Number.isFinite(wall) && Math.abs(wall-self.x-self.facing*lane.local)<=2) return true;
  const lower=clearDropDeck(map,lane.origin,self.facing,260);
  return !!lower && self.y-lower.start[1]>0 && self.y-lower.start[1]<=260 &&
    Math.abs(lower.start[1]-lower.end[1])<=8;
}

// A jab at the end of an upper deck can be crossed during core guard.
// Keep a full landing lane below for Shadow Step and its follow-up.
function stepOffShelf(self,foe,map,lane,ahead) {
  if (self.professionId!=='RF' || foe.state!=='RSI_COMBO_Z' || !foe.grounded ||
      foe.invincible || foe.forceInvincible>0 || self.lineId!==foe.lineId || ahead>180 ||
      Math.abs(foe.z-self.z)>35 || !(lane?.local>=145 && lane.local<625) ||
      Math.abs(lane.origin.start[1]-lane.origin.end[1])>8) return false;
  const lower=clearDropDeck(map,lane.origin,self.facing,1200-lane.local);
  return !!lower && self.y-lower.start[1]>=195 && self.y-lower.start[1]<=300 &&
    Math.abs(lower.start[1]-lower.end[1])<=8;
}

// Both cancels travel along the current facing. A direction in the
// skill packet cannot turn a guard into a backward escape.
export function guardEscape(self,foe,map,previous,skillAvailability) {
  const raven=self.professionId==='RF';
  if (raven ? !parryStates.has(self.state) || self.core?.phase!=='guard' || !self.core.parrying :
      self.professionId!=='LK' || !self.state.startsWith('ESSI_SI_P_ESK_AUTO_GUARD')) return null;
  const meter=self.manaBreak;
  if (!self.grounded || self.hp<=0 || foe.hp<=0 || self.sourcePendingState || !meter ||
      meter.pendingDown || meter.active || meter.holdIntent?.x>0 ||
      self.knockdown?.activated || self.knockdown?.max>0 && self.knockdown.now>=self.knockdown.max ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
      foe.state.startsWith('RSI_DAMAGE_')) return null;

  // A partly held break has not paid out yet. Against the ongoing drill,
  // a close Auto Guard cancel can cross before the remaining contacts.
  // Preserve a nearly ready break and any already committed payment.
  const charging=meter.charge>0;
  if (charging && (raven || foe.professionId!=='RF' || foe.skillId!==24203 ||
      foe.state!=='RSI_A_RF_MEGADRILL_BREAK' || !(meter.charge<.7*meter.minimumCharge))) return null;

  // Cross a close attacker before the next hit, leaving room beyond
  // them. A wall, gap or another lane invalidates the projected exit.
  // A knight in Destruction Rage can turn and follow a premature
  // Shadow Step. Let the core cover the pause and cross on commitment.
  if (raven && foe.professionId==='LK' && foe.superArmor && foe.skillId==null &&
      !foe.state.includes('COMBO_') && !foe.state.startsWith('RSI_STANDUP_ATTACK')) return null;
  const range=raven?235:180,reach=raven?625:465;
  const ahead=(foe.x-self.x)*self.facing;
  // A rolling knight can end just behind the core. At critical HP,
  // finish the escape along the current facing if the bend is clear.
  const overlap=raven && self.hp<self.hpMax*.08 && foe.professionId==='LK' &&
    foe.state==='ESSI_SI_A_ES_ROLLING_END' && foe.superArmor && foe.grounded &&
    self.lineId!=null && self.lineId===foe.lineId && Math.hypot(ahead,foe.z-self.z)<8 &&
    retreatArc(map,self,self.facing)?.reach>=reach;
  if ((!overlap && ahead<=0) || Math.abs(foe.y-self.y)>(foe.grounded?65:240)) return null;
  const lane=retreatLane(map,self,self.facing);
  const straight=ahead<=range && Math.abs(foe.z-self.z)<=50 && lane?.reach>=reach &&
    (!foe.grounded || [...lane.lines].some(line=>line.lineId===foe.lineId));
  // Abandon charge only with space for the crossing and another dash.
  if (charging && (!straight || lane.reach<reach+390)) return null;
  if (!overlap && !straight && !shortDrillExit(self,foe,map,lane,ahead) && !stepOffShelf(self,foe,map,lane,ahead) &&
      !curvedPass(self,foe,map,reach,range)) return null;

  // Rolling straight through Destruction Rage leaves the knight in
  // landing recovery when the armored opponent can already turn.
  // Against Impact Smash, allow a short margin after the active swing
  // before crossing. Auto Guard does not protect against every follow-up.
  if (!raven && foe.professionId==='LK' &&
      (foe.state==='ESSI_DESTRUCTION_RAGE' || foe.skillId===21203 && foe.animationTime>=.5 && foe.animationTime<.90)) return null;

  const id=raven?24217:21217;
  const slot=self.loadout.findIndex(entry=>entry?.skillId===id);
  if (slot<0) return null;
  // Ask the same gate as a player's input. Hit stop and the small
  // guard's recovery window can move the first usable sample.
  const info=skillAvailability(slot);
  if (!info.available || info.mode!=='cast' || previous.includes(info.key)) return null;
  return [info.key];
}
