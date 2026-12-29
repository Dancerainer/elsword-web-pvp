const attack = 'ESI_SI_A_EL_DODGE_AND_SLASH_ATTACK_Z';
const walking = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH']);

// The Z follow-up to Dodge and Slash launches the victim. Its authored
// walk cancel opens at .45 seconds, before the victim reaches the floor.
export function createGmDodgePickup() {
  let launch = null;
  function reset() { launch = null; return null; }

  function keys(self, foe, events, map, frame, previous, exchange) {
    if (self.state !== attack && !launch) return null;
    const mana = foe.manaBreak;
    // On descent, reserve two jab startups at the fastest observed charge rate
    // (six frames each at 2.5 per frame). A newly started hold can still be hit.
    const earlyFallingCharge = launch && foe.vy < 0 && mana?.charge + 30 < mana?.minimumCharge;
    if (!self.grounded || self.lineId == null || exchange || foe.grounded ||
        foe.superArmor || foe.invincible || foe.forceInvincible > 0 ||
        mana?.pendingDown || mana?.active || (mana?.charge > 0 && !earlyFallingCharge) ||
        foe.knockdown?.activated || !/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(foe.state)) return reset();
    if (!launch) {
      const contact = foe.state === 'RSI_DAMAGE_AIR_UP' && foe.lastTouchLineId === self.lineId &&
        events.some(e => e.type === 'hit' && e.actorId === self.id && e.targetId === foe.id &&
          e.origin?.skillId === 28217 && e.amount > 0 && !e.guarded && !e.countered);
      if (!contact) return null;
      const floor = map?.lines?.find(line => line.lineId === self.lineId);
      if (!floor) return null;
      const dx = floor.end[0]-floor.start[0], dz = floor.end[2]-floor.start[2];
      const length = Math.hypot(dx,dz);
      if (!length) return null;
      launch = {floor:self.lineId, frame, ax:dx/length, az:dz/length};
    }
    const dx = foe.x-self.x, dz = foe.z-self.z;
    const along = dx*launch.ax + dz*launch.az;
    if (frame-launch.frame > 65 || self.lineId !== launch.floor || Math.abs(along) > 400 ||
        Math.abs(dx*launch.az-dz*launch.ax) > 65) return reset();
    const sign = Math.sign(along) || self.facing, forward = sign > 0 ? 'RIGHT' : 'LEFT';
    if (self.state === attack) return self.animationTime >= .45 ? [forward] : null;
    if (!walking.has(self.state)) return reset();

    // Estimate target height at the jab's first contact. Continue walking
    // underneath a high launch until the standing swing can reach.
    const startup = .10;
    const heightAtContact = foe.y-self.y + foe.vy*startup - 2000*startup*startup;
    if (self.facing === sign && Math.abs(along) < 170 && heightAtContact > -75 && heightAtContact < 115 &&
        !previous.includes('Z')) {
      reset();
      return ['Z'];
    }
    return [forward];
  }
  return {keys,reset};
}
