import {retreatArc} from './sparring-armor-standoff.mjs';
import {isStandupRolling} from './standup-policy.mjs';

// The end of a roll can cross the corner and still leave Raven
// enough protection to cast. Jump before the first ordinary input.
export function gmRavenRollJump(self,foe,map,previous) {
  if (self.professionId!=='GM' || foe.professionId!=='RF' ||
      !self.grounded || !foe.grounded || !isStandupRolling(foe) || !foe.invincible ||
      self.skillId!=null || foe.skillId!=null || self.superArmor || foe.superArmor ||
      self.canNotJumpTime>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      self.buffControls?.inputBlock || previous.includes('UP') ||
      !(foe.awakening?.orbs>0 || foe.mp>=50) || Math.abs(self.y-foe.y)>110 ||
      !(foe.animationTime>=.31 && foe.animationTime<=.56)) return null;
  const away=Math.sign(self.x-foe.x);
  const front=foe.state.endsWith('_FRONT');
  if (!away || (front?foe.facing:-foe.facing)!==away) return null;
  const exit=retreatArc(map,self,away), approach=retreatArc(map,foe,away);
  if (!exit || !approach?.lines.has(map.lines.find(l=>l.lineId===self.lineId))) return null;
  const gap=approach.reach-exit.reach;
  if (!(gap>=80 && gap<=(front?700:350))) return null;
  if (front && exit.reach<200 && foe.y-self.y>=20 &&
      retreatArc(map,self,-away)?.reach>800 && !self.buffControls?.dashBlock) {
    const key=away>0?'LEFT':'RIGHT';
    if (self.state==='RSI_DASH' && self.facing===-away) return [key,'UP'];
    if (self.state==='RSI_WALK' && self.facing===-away) return previous.includes(key)?[]:[key];
    if (['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && gap>=400) return [key];
  }
  return Math.abs(self.vx)<=1 && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
    foe.animationTime<=.4 ? ['UP'] : null;
}
