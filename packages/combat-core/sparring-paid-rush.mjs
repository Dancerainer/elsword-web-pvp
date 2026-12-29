import {lineMotionBasis,lineType} from './map-mechanics.mjs';
import {skillInputBlockReason} from './skill-availability.mjs';
import {surfaceBelow} from './sparring-lane-navigation.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

const normalTypes = [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'];
const jumpStates = new Set(['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN']);
const groundMovement = new Set(['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING']);
const rushingSword = 28219;

function normal(line) {
  const enabled = line?.nativeFields?.ENABLE ?? line?.ENABLE;
  return normalTypes.includes(lineType(line)) && ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled);
}

// On wakeup the first dash slash can connect before protection ends.
// Counter on the committed swing, not on a dash that could still turn.
export function paidDashReply(self,foe,map,exchange) {
  // A rising GM can lunge with X while the last roll protection is active.
  // Dash speed alone is lower than the opening lunge. Keep the outward input.
  if (exchange?.paid && exchange.protected && !exchange.groundFire &&
      self.professionId==='LK' && foe.professionId==='GM' && foe.state==='RSI_COMBO_X' &&
      foe.animationTime<=1/120 && foe.forceInvincible>0 && foe.skillId==null &&
      self.state==='RSI_DASH' && self.grounded && foe.grounded &&
      self.lineId!=null && self.lineId===foe.lineId && self.facing===foe.facing &&
      self.vx*self.facing>500 && foe.vx*foe.facing>900 &&
      (self.x-foe.x)*self.facing>0 && Math.abs(self.x-foe.x)<=215 &&
      Math.abs(self.y-foe.y)<35 && Math.abs(self.z-foe.z)<35 &&
      !self.superArmor && !self.invincible && !(self.forceInvincible>0) &&
      foe.hp>0 && !(foe.hitStop>0 || foe.worldStop>0 || self.canNotJumpTime>0 ||
        self.skillId!=null || self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated) &&
      !skillInputBlockReason(self) && retreatArc(map,self,self.facing)?.reach>=450) return 'outwardJump';
  // GM can finish landing one tick after the protected slash begins.
  // The first idle frame still clears a rush starting near the far wall.
  const lateJump=self.professionId==='GM' && foe.professionId==='LK' &&
    self.state==='RSI_WAIT' && self.animationTime<=1/120 && Math.abs(self.x-foe.x)>=330;
  if (!exchange?.paid || !exchange.protected || exchange.groundFire ||
      foe.state!=='RSI_DASH_COMBO_Z' || foe.animationTime>(lateJump?.025:1/120) || foe.skillId!=null ||
      !['GM','LK'].includes(foe.professionId) || !(foe.forceInvincible>0 && foe.forceInvincible<=.24) ||
      foe.superArmor || foe.hitStop>0 || foe.worldStop>0 || foe.hp<=0 ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !map?.lines || self.superArmor || self.invincible || self.forceInvincible>0 ||
      self.skillId!=null || self.manaBreak?.pendingDown || self.manaBreak?.active ||
      self.knockdown?.activated || skillInputBlockReason(self)) return null;
  const toward=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  if (foe.facing!==-toward || foe.vx*toward>=-700 || gap<215 || gap>450 ||
      Math.abs(self.y-foe.y)>35 || Math.abs(self.z-foe.z)>35) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normal(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      [self,foe].some(a=>surfaceBelow(map,a.x,a.y+20,a.z,20)!==floor)) return null;
  if (self.state==='RSI_WAIT') {
    if (self.professionId==='LK' && gap<=410) return 'counter';
    // A direction on this input can enter Walk instead of jumping.
    if (self.canNotJumpTime>0) return null;
    if (self.professionId==='GM' && gap<=410 ||
        self.professionId==='RF' && foe.forceInvincible<=.13 && gap>=350) return 'jump';
  }
  if (self.professionId==='GM' && self.state==='RSI_DASH' && self.facing===-toward &&
      self.vx*toward< -700 && gap<=410) return 'dodge';
  return null;
}

// A missed GM lunge can carry its owner past LK in the air. Keep the
// landing facing and jab as the opponent turns to walk back into reach.
export function paidLungeLanding(self,foe,exchange,elapsed) {
  if (!(elapsed>0 && elapsed<=45) || !exchange?.paid || exchange.protected || exchange.groundFire ||
      self.professionId!=='LK' || foe.professionId!=='GM' || self.state!=='RSI_DASH_JUMP_LANDING' ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.z-foe.z)>=35 || Math.abs(self.y-foe.y)>=35 || self.skillId!=null ||
      self.canNotAttackTime>0 || self.manaBreak?.pendingDown || self.manaBreak?.active ||
      skillInputBlockReason(self) || foe.hp<=0 || foe.skillId!=null || foe.superArmor ||
      foe.invincible || foe.forceInvincible>0 || foe.hitStop>0 || foe.worldStop>0) return null;
  const gap=(foe.x-self.x)*self.facing;
  if (!(gap>0 && gap<=120)) return null;
  if (foe.facing===self.facing && (foe.state==='RSI_WAIT' || foe.state==='ESSI_SWORD_WAIT') &&
      self.animationTime<=1/120) return [];
  if (foe.facing===-self.facing && foe.state==='RSI_WALK') return ['Z'];
  return null;
}

function jumpPlan(self,opponent,map,allowFollowup) {
  const repeats = opponent.sourceElesisSkills?.rushes ?? 0;
  const afterRoll = opponent.state === 'ESI_SI_A_EL_RUSHING_SWORD' &&
    opponent.forceInvincible >= .20 && opponent.animationTime <= .035;
  const repeatedRush = allowFollowup && opponent.state === 'ESI_SI_A_EL_RUSHING_SWORD_2nd' && repeats >= 1 &&
    opponent.animationTime >= .01 && opponent.animationTime <= .05;
  if (opponent.professionId !== 'GM' || opponent.skillId !== rushingSword ||
      !(afterRoll || repeatedRush) || !(opponent.sourceElesisSkills?.mpPaid > 0) ||
      self.state !== 'RSI_DASH' || !self.grounded || !opponent.grounded ||
      self.lineId == null || self.lineId !== opponent.lineId || self.canNotJumpTime > 0) return null;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normal(floor)) return null;
  const [lx,ly,lz] = lineMotionBasis(self,map).direction;
  const dx = opponent.x-self.x, dy = opponent.y-self.y, dz = opponent.z-self.z;
  const along = dx*lx+dy*ly+dz*lz;
  const toward = Math.sign(along), gap = Math.abs(along);
  if (!toward || Math.abs(ly) > .05 || Math.abs(dz*lx-dx*lz) >= 50 ||
      gap < 240 || gap > 480 || self.facing !== -toward || opponent.facing !== -toward) return null;
  const edge = toward > 0 ? floor.start : floor.end;
  const room = ((self.x-edge[0])*lx+(self.y-edge[1])*ly+(self.z-edge[2])*lz)*toward;
  if (room < 400) return null;
  const keepHeading = repeatedRush && room >= 900 && repeats === 1;
  const outwardSpeed = self.vx*self.facing;
  if (!keepHeading && (outwardSpeed < 500 || outwardSpeed > 1050)) return null;
  // Releasing direction after takeoff keeps the vertical arc and brakes the dash.
  return {direction:toward > 0 ? 'LEFT' : 'RIGHT',keepHeading};
}

function dropHeight(line,self,inset = 0) {
  if (!normal(line)) return -Infinity;
  const [x,y,z] = line.start;
  const length = line.end[0]-x;
  const t = (self.x-x)/length;
  if (!(t > 0 && t < 1) || Math.min(t,1-t)*Math.abs(length) < inset ||
      Math.abs(self.z-z-t*(line.end[2]-z)) >= 28) return -Infinity;
  return y+t*(line.end[1]-y);
}

function canDropBack(self,opponent,map) {
  if (!self.grounded || !groundMovement.has(self.state) || !opponent.grounded || opponent.superArmor ||
      opponent.skillId != null || opponent.invincible || opponent.forceInvincible > 0 || opponent.awakening?.orbs > 0 ||
      opponent.mp >= 22 || Math.abs(self.x-opponent.x) > 700 || self.lineId === opponent.lineId) return false;
  const upper = map?.lines?.find(line=>line.lineId===self.lineId);
  const lower = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (!normal(upper) || !normal(lower)) return false;
  const allowed = upper.nativeFields?.CAN_DOWN;
  if ([false,0,'FALSE'].includes(allowed?.symbol ?? allowed?.$symbol ?? allowed)) return false;
  const height = dropHeight(lower,self,16);
  const drop = self.y-height;
  return drop >= 140 && drop <= 300 && !map.lines.some(line=>{
    if (line === upper || line === lower) return false;
    const between = dropHeight(line,self);
    return between > height && between < self.y-20;
  });
}

export function createSparringPaidRushEscape({allowFollowup = false} = {}) {
  let flight, used, returnFloor;
  function reset() { flight = returnFloor = null; used = false; }
  reset();
  function keys(self,opponent,map,frame,previous) {
    if (flight) {
      if (!self.grounded && jumpStates.has(self.state) && frame < flight.until) flight.airborne = true;
      else {
        if (flight.airborne && self.grounded && self.lineId !== flight.takeoffFloor) returnFloor = self.lineId;
        flight = null;
      }
    }
    if (!self.grounded || self.lineId !== returnFloor) returnFloor = null;
    if (skillInputBlockReason(self)) return null;
    if (flight) return flight.keepHeading ? [flight.direction] : [];
    if (used) {
      if (!allowFollowup || returnFloor == null || !canDropBack(self,opponent,map)) return null;
      // WALK consumes a bare DOWN to reach WAIT. Dash recovery can also slide
      // beyond the checked support before the next input is applied.
      if (self.state !== 'RSI_WAIT' || Math.abs(self.vx) > 50 || previous.includes('DOWN')) return [];
      returnFloor = null;
      return ['DOWN'];
    }
    if (previous.includes('UP')) return null;
    const plan = jumpPlan(self,opponent,map,allowFollowup);
    if (!plan) return null;
    // Pursuit must not turn the airborne fighter back through a later swing.
    flight = {...plan,takeoffFloor:self.lineId,airborne:false,until:frame+60};
    used = true;
    return [plan.direction,'UP'];
  }
  return {keys,reset};
}
