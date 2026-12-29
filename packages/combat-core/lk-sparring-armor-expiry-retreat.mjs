import {normalFloor} from './sparring-lane-navigation.mjs';

const retreatStates = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END']);
const waitingStates = new Set(['RSI_WAIT','ESSI_SWORD_WAIT']);
const flatDeck = line => normalFloor(line) && line.start[0] < line.end[0] &&
  Math.abs(line.start[1] - line.end[1]) < 8 && Math.abs(line.start[2] - line.end[2]) < 20;

export function createLkArmorExpiryRetreat() {
  let retreat = null;
  return {reset() { retreat = null; }, keys(self, opponent, map, frame, held) {
    if (self.professionId !== 'LK' || opponent.professionId !== 'GM' || !map?.lines) return null;
    const dx = opponent.x - self.x;
    if (retreat) {
      if (self.grounded && self.lineId === retreat.floor && !self.hitStop && !self.worldStop &&
          !self.inputLock && !self.buffControls?.inputBlock && self.skillId == null && retreatStates.has(self.state) &&
          frame <= retreat.until && dx * retreat.direction < 0 &&
          (retreat.edge - self.x) * retreat.direction > 180) return [retreat.key];
      retreat = null;
      return null;
    }

    const forward = self.facing;
    const forwardKey = forward > 0 ? 'RIGHT' : 'LEFT';
    const remaining = self.destructionRageRemaining;
    const height = opponent.y - self.y;
    const gap = dx * forward;
    if (!self.grounded || self.state !== 'RSI_DASH' || !self.superArmor || self.invincible ||
        !held.includes(forwardKey) || !held.includes('UP') || self.canNotJumpTime > 0 || self.skillId != null ||
        self.buffControls?.inputBlock || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
        !(remaining > 0 && remaining <= .17) ||
        self.buffs.some(buff => buff.behaviors.some(behavior => behavior.kind === 'superArmor')) ||
        !opponent.grounded || opponent.lineId === self.lineId || opponent.skillId != null ||
        !waitingStates.has(opponent.state) || height < 190 || height > 265 || Math.abs(self.z - opponent.z) > 35 ||
        gap < 220 || gap > 330 || self.vx * forward < 650) return null;

    const lower = map.lines.find(line => line.lineId === self.lineId);
    const upper = map.lines.find(line => line.lineId === opponent.lineId);
    if (!flatDeck(lower) || !flatDeck(upper)) return null;
    const forwardEdge = lower[forward > 0 ? 'end' : 'start'][0];
    const retreatEdge = lower[forward > 0 ? 'start' : 'end'][0];
    const towardRoom = (forwardEdge - self.x) * forward;
    const retreatRoom = (self.x - retreatEdge) * forward;
    // At this height the dash jump enters the upper deck's attack lane as Destruction Rage expires.
    const projectedEntry = self.x + self.vx * .16;
    if (towardRoom >= 455 || retreatRoom < 815 || projectedEntry < upper.start[0] + 60 ||
        projectedEntry > upper.end[0] - 60) return null;

    retreat = {floor:self.lineId, key:forward > 0 ? 'LEFT' : 'RIGHT', direction:-forward,
      edge:retreatEdge, until:frame + 30};
    return [retreat.key];
  }};
}
