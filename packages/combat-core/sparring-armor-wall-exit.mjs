// A retreat has reached the edge of its deck without a vertical transfer.
// Do not wait for the short-range roll or crossing input. Jump from rest
// once the armored dash commits so its first sword swing can pass below.
export function armorWallExit(self,opponent,space,previous) {
  // On a long flat deck, a stationary Knight can go straight into a
  // dash jump and a forced landing. Move before that run-up. On a
  // slope the same jump can put GM in the approaching sword instead.
  if (self.professionId==='GM' && opponent.professionId==='LK' && opponent.superArmor &&
      self.lineId===opponent.lineId && space.room<120 && space.gap>900 &&
      Math.abs(space.line.end[1]-space.line.start[1])<=8 && Math.abs(self.z-opponent.z)<40 &&
      self.grounded && opponent.grounded && self.skillId==null && opponent.skillId==null &&
      self.state==='RSI_WAIT' && (opponent.state==='RSI_WAIT' || opponent.state==='ESSI_SWORD_WAIT') &&
      Math.abs(self.vx)<5 && Math.abs(opponent.vx)<5 && !self.superArmor && !self.invincible &&
      !opponent.invincible && !(self.forceInvincible>0 || opponent.forceInvincible>0) &&
      !(self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotJumpTime>0) &&
      !self.buffControls?.inputBlock && !self.buffControls?.dashBlock && !previous.includes('UP')) return ['UP'];
  if ((self.professionId!=='GM' && self.professionId!=='RF') ||
      opponent.professionId!=='LK' || !opponent.superArmor ||
      !self.grounded || !opponent.grounded || self.skillId!=null || opponent.skillId!=null ||
      (self.state!=='RSI_WAIT' && self.state!=='ESSI_SWORD_WAIT') || opponent.state!=='RSI_DASH' ||
      self.superArmor || self.invincible || self.forceInvincible>0 || opponent.invincible ||
      opponent.forceInvincible>0 || opponent.hitStop>0 || opponent.worldStop>0 ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.buffControls?.dashBlock || self.canNotJumpTime>0 || previous.includes('UP') ||
      Math.abs(self.vx)>=30 || Math.abs(self.z-opponent.z)>=45 || Math.abs(self.y-opponent.y)>145 ||
      space.room>=130 || space.gap<=320 || space.gap>660) return null;
  // Leave at least 33 ticks of approach at the visible dash speed.
  // A late jump exposes the ascent to Z and delays the ground crossing.
  if (space.gap<Math.abs(opponent.vx)*.55) return null;
  // Raven can keep stepping down a ramp. Also keep a grounded punish
  // available for a finish or a fresh Awakening as the old one expires.
  if (self.professionId==='RF' && (Math.abs(space.line.end[1]-space.line.start[1])>8 ||
      opponent.hp<=opponent.hpMax*.1 || self.awakening?.orbs>0 && self.awakening.remaining<=3)) return null;
  const outward=space.away==='LEFT' ? -1 : 1;
  return opponent.facing===outward && opponent.vx*outward>660 ? ['UP'] : null;
}
