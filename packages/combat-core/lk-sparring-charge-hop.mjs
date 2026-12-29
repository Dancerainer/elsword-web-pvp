import {joinedFloor, normalFloor} from './sparring-lane-navigation.mjs';

const chargeStart = 'ESI_A_SGM_DRASTIC_CHARGE_START';
const chargeLoop = 'ESI_A_SGM_DRASTIC_CHARGE_LOOP';
const chargeEnd = 'ESI_A_SGM_DRASTIC_CHARGE_END';
const chargeStates = new Set([chargeStart,chargeLoop,chargeEnd]);
const followStates = new Set(['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH','RSI_DASH_END',
  'RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT']);

function approachLane(self, opponent, map) {
  const direction = self.facing;
  const gap = (opponent.x-self.x)*direction;
  if (self.grounded || self.state !== 'RSI_DASH_JUMP' || self.downForce || self.superArmor ||
      self.vy > -1000 || self.vx*direction < 900 || gap < 365 || gap > 515 ||
      opponent.state !== chargeStart || opponent.animationTime > .06 ||
      !opponent.grounded || opponent.facing !== -direction || opponent.vx*direction > -500) return null;

  const ramp = map?.lines?.find(line => line.lineId === self.lastTouchLineId);
  const deck = map?.lines?.find(line => line.lineId === opponent.lineId);
  if (!normalFloor(ramp) || !normalFloor(deck) || joinedFloor(map,ramp,direction) !== deck ||
      Math.abs(deck.end[0]-deck.start[0]) < 440 || Math.abs(deck.end[1]-deck.start[1]) > 8 ||
      Math.abs(deck.end[2]-deck.start[2]) > 25) return null;

  const width = ramp.end[0]-ramp.start[0];
  const rise = (ramp.end[1]-ramp.start[1])*direction;
  if (rise < 45 || rise > .35*Math.abs(width) || Math.abs(ramp.end[2]-ramp.start[2]) > 25) return null;
  const entry = (self.x-ramp.start[0])/width;
  const height = self.y-(ramp.start[1]+entry*(ramp.end[1]-ramp.start[1]));
  if (entry < 0 || entry > 1 || height < 6 || height > 90) return null;

  return {direction,ramp:ramp.lineId,deck:deck.lineId,key:direction > 0 ? 'RIGHT' : 'LEFT'};
}

export function createLkChargeHop() {
  let lane = null;
  return {
    reset() { lane = null; },
    keys(self, opponent, map, frame, previous) {
      // Iron Body lets LK keep his jump through the first contact. Avoid
      // trading dash Z into the remaining hits on a clear, level lane.
      if (!lane && opponent.professionId==='GM' && opponent.state===chargeStart &&
          self.state==='RSI_DASH' && self.superArmor && self.grounded && opponent.grounded &&
          self.lineId!=null && self.lineId===opponent.lineId && self.facing===-opponent.facing &&
          (opponent.x-self.x)*self.facing>0 && Math.hypot(opponent.x-self.x,opponent.z-self.z)<=165 &&
          !(self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotJumpTime>0) &&
          !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock && !previous.includes('UP')) {
        const floor=map?.lines?.find(line=>line.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8) {
          const edge=self.facing>0?floor.end:floor.start;
          if (Math.hypot(edge[0]-self.x,edge[2]-self.z)>300) return ['UP'];
        }
      }
      if (opponent.professionId !== 'GM' || Math.abs(opponent.z-self.z) > 35 ||
          self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock ||
          !chargeStates.has(opponent.state)) {
        lane = null;
        return null;
      }

      if (lane === null) {
        const approach = approachLane(self,opponent,map);
        if (approach === null) return null;
        lane = {...approach,started:frame,following:false};
      }

      const {direction,ramp,deck,key,started} = lane;
      const gap = (opponent.x-self.x)*direction;
      const support = self.lineId ?? self.lastTouchLineId;
      const follow = direction>0?'LEFT':'RIGHT';
      if (lane.following) {
        if (frame <= started+32 && gap < (self.grounded ? -155 : 0) &&
            opponent.facing === -direction && opponent.vx*direction < -200 && followStates.has(self.state))
          return [follow];
        lane = null;
        return null;
      }
      if (frame > started+24 || (support !== ramp && support !== deck) || self.facing !== direction || gap < -220 ||
          self.state !== (self.grounded ? 'RSI_DASH' : 'RSI_DASH_JUMP')) {
        lane = null;
        return null;
      }
      // After clearing the moving hitbox, face the charge's rear and fast-fall.
      // The shorter arc keeps LK close enough to contest the next approach.
      if (gap < -160 && !self.grounded && self.y-opponent.y >= 180 &&
          opponent.facing === -direction && opponent.vx*direction < -500 && !previous.includes('DOWN')) {
        lane.following = true;
        return [follow,'DOWN'];
      }
      // Ground contact is resolved before the dash-jump input. Press Up on
      // the first actionable grounded sample so the landing cannot eat it.
      if (self.grounded && self.canNotJumpTime <= 0 && !previous.includes('UP')) return [key,'UP'];
      return [key];
    },
  };
}
