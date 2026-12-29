// RF's close standing Z is an effect. A defender already locked out by
// Awakening or by the last hit can start the input clock as it connects.
// Starting on the next sample can leave 99.67 MP at the downward X in
// ZZXX, moving the payment to the following standing Z.
// Predict just one sample. The usual decision must own every later one.
export function prepareRavenJabBreak(self,foe) {
  if (foe.professionId!=='RF' || foe.state!=='RSI_COMBO_Z' || foe.skillId!=null ||
      !foe.grounded || foe.hitStop>0 || foe.worldStop>0 || !(foe.hp>0 && self.hp>0) ||
      Math.round(foe.animationTime*60)!==6) return false;
  const gauge=self.manaBreak;
  if (!gauge || gauge.charge!==0 || gauge.holdIntent?.z>0 || gauge.holdIntent?.x>0 ||
      gauge.active || gauge.pendingDown || gauge.noDetonation || self.buffControls?.manaBreakBlock ||
      self.invincible || self.forceInvincible>0 || self.superArmor || self.knockdown?.activated ||
      self.knockdown?.now>=self.knockdown?.max || self.wayOfSword?.state===-2) return false;
  const frozen=self.worldStop>=2/60;
  const stagger=/^RSI_DAMAGE_((SMALL|BIG)_(FRONT|BACK)|AIR_(DOWN|SMALL))$/.test(self.state);
  if (!stagger && !frozen) return false;
  const gap=(self.x-foe.x)*foe.facing;
  // A frozen knight cannot step out of the forward-moving jab.
  // Only extend the read behind a grounded target on the same surface.
  const back=self.professionId==='LK' && frozen && self.state==='RSI_WAIT' && self.grounded &&
    self.lineId!=null && self.lineId===foe.lineId && self.facing===foe.facing &&
    foe.vx*foe.facing>500 && Math.abs(self.y-foe.y)<=12 && self.mp>=self.mpMax*.60;
  if (!(gap>0 && gap<=(back?215:155)) || Math.abs(self.z-foe.z)>35 ||
      self.y-foe.y< -50 || self.y-foe.y>(self.grounded?50:190)) return false;
  const health=self.hp/self.hpMax;
  // Allow the impending contact to finish the ordinary resource threshold.
  return health<=.25 || self.mp>=Math.max(gauge.minimumCharge,self.mpMax*(health>.55 ? .60 : .45)-6);
}
