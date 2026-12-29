import {knightArmorRemaining} from './sparring-armor-standoff.mjs';
import {normalFloor} from './sparring-lane-navigation.mjs';

// Called when Mortal Blow would spend the break reserve and Raven can
// Shadow Step. Walk an armored knight into jab range to draw the step.
// A moving target can still cross the lingering fire, so yield on motion.
export function baitRavenStep(self,foe,map,previous) {
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  const settling=foe.state==='RSI_WALK' && foe.animationTime<=1/60;
  if (!self.superArmor || knightArmorRemaining(self)<.8 ||
      foe.professionId!=='RF' || (foe.state!=='RSI_WAIT' && !settling) || Math.abs(foe.vx)>30 ||
      !foe.grounded || !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.skillId!=null ||
      self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || foe.worldStop>0 || foe.hitStop>0 ||
      self.canNotAttackTime>0 || self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
      self.skillId!=null || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      Math.abs(self.y-foe.y)>20 || Math.abs(self.z-foe.z)>30 || gap<225 || gap>405) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return null;
  const key=dir>0?'RIGHT':'LEFT';
  if (self.state==='RSI_DASH') return gap<=300 && !previous.includes('Z') ? [key,'Z'] : [key];
  if (foe.facing===-dir && (self.state==='RSI_WALK' || self.state==='RSI_JUMP_LANDING')) return [key];
  return null;
}
