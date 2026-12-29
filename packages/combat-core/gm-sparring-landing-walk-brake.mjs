import {normalFloor} from './sparring-lane-navigation.mjs';

const airApproach = new Set(['RSI_JUMP_DOWN','RSI_DASH_JUMP','RSI_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_Z']);
export function createGmLandingWalkBrake() {
  let hold = null;
  return {reset(){hold=null;}, keys(self,opponent,map,frame,held,advantage) {
    const height = opponent.y-self.y;
    if (opponent.professionId !== 'LK' || advantage || !self.grounded || self.state !== 'RSI_JUMP_LANDING' ||
        opponent.grounded || opponent.skillId != null || !airApproach.has(opponent.state) ||
        self.hp <= 0 || opponent.hp <= 0 || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
        self.buffControls?.inputBlock || opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
        self.lineId == null || opponent.lastTouchLineId !== self.lineId || Math.abs(self.z-opponent.z) > 35) {
      hold=null;
      return null;
    }
    if (hold && frame <= hold.until && hold.floor === self.lineId && height > 110) return [];
    hold=null;
    const forward = self.facing;
    const gap = (opponent.x-self.x)*forward;
    if (held.length !== 1 || held[0] !== (forward > 0 ? 'LEFT' : 'RIGHT') ||
        self.animationTime > .04 || self.vx*forward < 400 || opponent.facing !== -forward ||
        opponent.vx*forward > -400 || opponent.vy > -500 || gap < 40 || gap > 85 ||
        height < 270 || height > 360 || self.mp >= 20 || opponent.mp >= 20 ||
        opponent.awakening.orbs > 0 || opponent.awakening.remaining > 0) return null;
    const floor = map?.lines?.find(line=>line.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1]) > 8 || Math.abs(floor.start[2]-floor.end[2]) > 25) return null;
    const edge = forward > 0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
    if ((edge-self.x)*forward < 180) return null;
    // Leave the landing stance intact while the descending opponent is overhead.
    hold={floor:self.lineId,until:frame+14};
    return [];
  }};
}
