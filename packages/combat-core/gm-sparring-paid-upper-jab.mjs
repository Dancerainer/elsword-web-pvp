import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {normalFloor} from './sparring-lane-navigation.mjs';

const jab = 'RSI_COMBO_Z';
const ready = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK']);
const tick = 1/60;

export function gmPaidUpperJab(self,foe,map,spacing,previous,combatProfile) {
  if (!spacing?.includes('DOWN') || !combatProfile || foe.professionId!=='RF' ||
      !self.grounded || !ready.has(self.state) || self.lineId == null || self.lineId!==foe.lastTouchLineId ||
      self.skillId != null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      self.canNotAttackTime>0 || self.buffControls?.inputBlock || previous.includes('Z') ||
      foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.skillId != null || foe.superArmor ||
      foe.invincible || foe.forceInvincible>0 || Math.abs(self.z-foe.z)>30) return null;
  const offset = foe.x-self.x;
  const toward = Math.sign(offset);
  const gap = Math.abs(offset);
  const height = foe.y-self.y;
  if (gap<80 || gap>205 || height<-52 || height>40 || foe.facing!==-toward ||
      foe.vx*toward>-750 || foe.vy<850 || Math.abs(self.vx)>215) return null;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>25) return null;
  const edge = toward>0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  if ((edge-self.x)*toward<80) return null;

  const stance = combatProfile(self)?.states?.[jab];
  const raven = combatProfile(foe);
  const opening = stance?.raw?.ATTACK_TIME0?.['1'];
  const gravity = (raven?.physics?.G_ACCEL??0)*(1+(raven?.referenceSemantics?.dashJumpAdditionalGravityMultiplier??0));
  if (!Number.isFinite(opening) || !Number.isFinite(gravity) || gravity<=0 || stance.raw.TRANSITION!==0) return null;
  const speed = actionAnimationSpeed(self,stance,jab);
  if (!Number.isFinite(speed) || speed<=0) return null;
  const turn = self.facing!==toward;
  const startup = (Math.floor((opening-(stance.raw.ANIM_START_TIME??0))/(tick*speed))+1+Number(turn))*tick;
  const projectedGap = (offset+foe.vx*startup)*toward;
  const projectedHeight = height+foe.vy*startup-gravity*startup**2/2;
  // A grounded turn readies the blade before Raven finishes rising into the
  // occupied shelf. A downward escape would open the lower crossing lane.
  if (projectedGap<15 || projectedGap>145 || projectedHeight<-40 || projectedHeight>108) return null;
  return turn ? [toward>0?'RIGHT':'LEFT'] : ['Z'];
}
