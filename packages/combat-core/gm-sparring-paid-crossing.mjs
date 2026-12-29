// A change of direction can turn a normal jump into a slower dash slash.
// Estimate the height at the first active swing while both fighters are airborne.
function meetHigherJump(self,foe,ahead,height) {
  if (ahead< -25 || ahead>150 || self.grounded || foe.grounded || foe.invincible ||
      foe.forceInvincible>0 || Math.abs(foe.vx)>1500 || self.vx*foe.vx>=0) return false;
  const closing=self.vy-foe.vy;
  const projected=height-closing*(4/60);
  if (projected<105 || projected>180) return false;
  if (self.state==='RSI_JUMP_UP' && (foe.state==='RSI_JUMP_UP' || foe.state==='RSI_JUMP_DOWN'))
    return closing>300 && closing<650 && ahead<95 && projected<=150;
  return self.state==='RSI_JUMP_DOWN' && foe.state==='RSI_JUMP_DOWN' &&
    closing>900 && closing<1500 && ahead>65 && self.vx*self.facing>300 && foe.vx*self.facing< -300;
}

// On a paid wake-up, face the jump crossing the adjacent shelf before
// the normal retreat commits to an unprotected dash away.
export function gmPaidCrossing(self,foe,previous,held,advantage,cast) {
  if (!advantage?.paid || advantage.groundFire || self.mp<self.manaBreak.minimumCharge ||
      foe.mp>=60 || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
      self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
      self.canNotAttackTime || self.buffControls?.attackBlock || foe.hitStop || foe.worldStop ||
      foe.manaBreak?.pendingDown || foe.knockdown?.activated || foe.core?.parrying ||
      previous.includes('Z') || held.some(k=>k!=='LEFT' && k!=='RIGHT') ||
      Math.abs(self.z-foe.z)>20) return null;
  const gap=(self.x-foe.x)*self.facing, height=foe.y-self.y;
  if (foe.superArmor || self.professionId!=='GM' ||
      self.manaBreak?.active || self.manaBreak?.pendingDown) return null;
  if (!advantage.protected && meetHigherJump(self,foe,-gap,height)) return ['Z'];
  if (foe.mp>=30 || gap<55 || gap>220) return null;
  const face=self.facing>0?'LEFT':'RIGHT';
  // Raven is still protected. Turn into a jump, leaving the swing to the
  // ordinary air controller after the roll invulnerability expires.
  if (foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' && self.grounded &&
      self.state==='RSI_WALK' && foe.invincible && foe.forceInvincible>.18 && foe.forceInvincible<.33 &&
      gap>130 && gap<220 && height< -175 && height> -230 && foe.vy>1450 && foe.vx*self.facing>380 &&
      !self.canNotJumpTime && !self.buffControls?.jumpBlock && !previous.includes('UP'))
    return [face,'UP'];
  // A knight touching down behind GM on the higher lip can immediately
  // dive off it. Turn and jab as he descends into the lower lane.
  if (advantage.protected || foe.invincible || foe.forceInvincible>0) return null;
  if (foe.professionId==='LK' && self.grounded && self.state==='RSI_JUMP_LANDING' &&
      foe.grounded && foe.state==='RSI_JUMP_LANDING' && foe.lineId!==self.lineId &&
      gap<175 && height>190 && height<255 && foe.vx*self.facing>400)
    return [face,'Z'];
  // A lone jump Z clips a vertical rise but leaves Raven on the lower
  // floor, out of reach of standing Z. Spend surplus MP to cover the fall.
  if (self.mp>=250 && self.vy<0 && foe.professionId==='RF' &&
      self.state==='RSI_JUMP_DOWN' && foe.state==='RSI_JUMP_UP' &&
      gap<145 && height< -175 && height> -230 && foe.vy>130 && foe.vy<500 && Math.abs(foe.vx)<80) {
    const stop=cast(self,'sonic',self.manaBreak.minimumCharge,100);
    if (stop) return [face,...stop];
  }
  return null;
}
