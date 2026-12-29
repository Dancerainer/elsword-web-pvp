import {isStandupRolling} from './standup-policy.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

// When the straight retreat ends at a bend, both fighters may still
// stand on the same connected walkway despite the depth difference.
export function ravenWakeupBend(self,foe,map,previous) {
  if (self.professionId!=='RF' || foe.professionId!=='RF' ||
      !self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      self.skillId!=null || foe.skillId!=null || foe.superArmor ||
      !/^RSI_DAMAGE_(DOWN_FRONT|DOWN_BACK|AIR_DOWN_LANDING)$/.test(foe.state) ||
      !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
      self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0) return null;
  const side=Math.sign(self.x-foe.x);
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!side || !floor || (Math.abs(floor.start[2]-floor.end[2])<45 && Math.abs(self.z-foe.z)<75) ||
      Math.abs(self.y-foe.y)>170) return null;
  // Some short bends descend faster than the usual running grade.
  // Both traces must still follow the same reciprocal walkable links.
  const lane=retreatArc(map,self,side,.45);
  const fromFoe=retreatArc(map,foe,side,.45);
  if (!lane || lane.reach<155 || !fromFoe?.lines.has(floor)) return null;
  const gap=fromFoe.reach-lane.reach;
  const bolt=self.y<foe.y && foe.mp>=80 && !(foe.cooldowns?.[24032]>.35) &&
    foe.loadout?.some(slot=>slot?.skillId===24032);
  // On a downhill retreat, leave extra room for an inward roll
  // followed by Charged Bolt. Keep the shorter uphill approach.
  const limit=bolt ? 1400 : 975;
  if (!(gap>0 && gap<limit)) return null;
  const out=side>0?'RIGHT':'LEFT';
  if (self.state==='RSI_DASH' && self.facing!==side) return null;
  if (self.state==='RSI_WALK' && self.facing===side && previous.includes(out) && lane.reach>270)
    return [];
  return [out];
}

// Roll clips can move along a curve without reporting ground velocity.
// Use the observed approach and the connected lane, including its depth.
export function ravenRollExit(self,foe,map,closing,previous) {
  if (self.professionId!=='RF' || foe.professionId!=='RF' ||
      !self.grounded || !foe.grounded || !isStandupRolling(foe) || !foe.invincible ||
      self.skillId!=null || foe.skillId!=null || self.superArmor || foe.superArmor ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      !(closing>1.8) || Math.abs(self.y-foe.y)>170) return null;
  const away=Math.sign(self.x-foe.x);
  const front=foe.state.endsWith('_FRONT');
  if (!away || (front?foe.facing:-foe.facing)!==away) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!floor) return null;

  // A roll ending face-first can go straight into X Crash. Go above
  // the freeze range before the protected cast when the rear lane ends.
  if (front) {
    if (self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || previous.includes('UP') ||
        !(foe.mp>=80) || foe.cooldowns?.[24010]>.3 ||
        !foe.loadout?.some(s=>s?.skillId===24010)) return null;
    const exit=retreatArc(map,self,away);
    if (!exit || exit.reach>320) return null;
    const approach=retreatArc(map,foe,away);
    if (!approach?.lines.has(floor)) return null;
    const gap=approach.reach-exit.reach;
    return gap>0 && gap<=850 ? ['UP'] : null;
  }

  // When the roll ends facing away, use the turn to regain high ground.
  // Only extend the normal grade limit on this continuous uphill escape.
  if (self.buffControls?.dashBlock || !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
      self.y<=foe.y || Math.abs(self.z-foe.z)<=235 ||
      (floor.end[1]-floor.start[1])*away<=0 || self.state==='RSI_DASH' && self.facing!==away) return null;
  const exit=retreatArc(map,self,away,.45);
  if (!exit || exit.reach<300) return null;
  const approach=retreatArc(map,foe,away,.45);
  if (!approach?.lines.has(floor)) return null;
  const gap=approach.reach-exit.reach;
  if (!(gap>0 && gap<=850)) return null;
  const key=away>0?'RIGHT':'LEFT';
  return self.state==='RSI_WALK' && previous.includes(key) ? [] : [key];
}
