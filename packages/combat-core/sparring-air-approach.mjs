import {lineType} from './map-mechanics.mjs';

// A slash changes the jump arc. Finish climbing to a higher occupied floor
// before attacking a grounded fighter there.
export function isClimbingToOpponent(self, opponent) {
  return !self.grounded && opponent.grounded && opponent.lineId != null &&
    self.lastTouchLineId !== opponent.lineId && opponent.y - self.landPosition?.[1] > 80;
}

// Start a normal jump underneath an opponent who has already left the floor.
// The aerial controller decides whether to swing once both paths are visible.
export function airCatchTakeoff(self, opponent, map, previous) {
  if (!self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) ||
      self.canNotJumpTime > 0 || self.inputLock > 0 || self.worldStop > 0 || self.hitStop > 0 ||
      opponent.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(opponent.state) ||
      opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 || opponent.manaBreak?.pendingDown)
    return null;
  const dx = (opponent.x - self.x) * self.facing;
  const height = opponent.y - self.y;
  const interceptGap = dx + (opponent.vx ?? 0) * self.facing * .15;
  if (dx < 15 || dx > 330 || interceptGap < -70 || interceptGap > 245 || height < 20 || height > 395 ||
      opponent.vy < -560 || Math.abs(self.z - opponent.z) > 50) return null;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!floor || ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor))) return null;
  const left = Math.min(floor.start[0], floor.end[0]), right = Math.max(floor.start[0], floor.end[0]);
  const catchX = self.x + Math.max(0,interceptGap) * self.facing;
  if (catchX < left + 20 || catchX > right - 20) return null;
  return previous.includes('UP') ? [] : ['UP'];
}
