// LK and RF are both falling during an airborne drill. The next pulse
// relaunches LK just before charge starts. One empty sample moves payment
// toward the first jab after recovery. The caller owns the held Z input.
export function retapLkDrill(self, foe) {
  const m = self.manaBreak, kd = self.knockdown;
  if (self.professionId !== 'LK' || foe.professionId !== 'RF' ||
      self.state !== 'RSI_DAMAGE_AIR_SMALL' || foe.state !== 'RSI_A_RF_MEGADRILL_BREAK' ||
      foe.skillId !== 24203 || self.grounded || foe.grounded ||
      self.lastTouchLineId == null || self.lastTouchLineId !== foe.lastTouchLineId ||
      self.hitStop > 0 || self.worldStop > 0 || foe.hitStop > 0 || foe.worldStop > 0 ||
      self.invincible || self.forceInvincible > 0 || self.superArmor ||
      !m || m.charge !== 0 || m.active || m.pendingDown || m.noDetonation ||
      m.holdIntent?.x > 0 || self.buffControls?.manaBreakBlock ||
      Math.round((m.holdIntent?.z ?? 0) * 60) !== 14 ||
      self.hp < self.hpMax * .65 || self.mp < Math.max(m.minimumCharge + 35, self.mpMax * .6) ||
      !kd || kd.activated || kd.now >= kd.max * .15) return false;
  const gap = (self.x - foe.x) * foe.facing, height = self.y - foe.y;
  return foe.animationTime >= .62 && foe.animationTime <= .68 &&
    self.vy >= -300 && self.vy <= -100 && foe.vy >= -550 && foe.vy <= -380 &&
    gap >= 55 && gap <= 110 && height >= 10 && height <= 45 &&
    Math.abs(self.z - foe.z) <= 25;
}
