import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';

// After ZZZ, an immediate dash Z can leave both fighters falling during
// GM's long second swing. Carry the slide until dash ZZ will catch LK
// just beyond the lip, where the third swing can cross to the lower deck.
export function gmCarrySlideToLip(self,foe,map,sign,gap) {
  if (self.state!=='RSI_DASH' || self.facing!==sign || !self.grounded ||
      self.skillId!=null || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
      foe.professionId!=='LK' || foe.state!=='RSI_DAMAGE_BIG_FRONT' || foe.facing!==-sign ||
      !foe.grounded || self.lineId==null || foe.lineId!==self.lineId ||
      foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.skillId!=null ||
      foe.knockdown?.activated || foe.downForce || foe.animationTime>.3 ||
      gap<60 || gap>85 || Math.abs(foe.y-self.y)>10 || Math.abs(foe.z-self.z)>25) return false;
  const speed=foe.vx*sign;
  if (speed<300 || speed>800) return false;
  const upper=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(upper) || Math.abs(upper.start[1]-upper.end[1])>8 ||
      Math.abs(upper.start[2]-upper.end[2])>25 ||
      (sign>0 ? upper.nextLine : upper.beforeLine)!==-1) return false;
  const lip=sign>0 ? upper.end[0] : upper.start[0];
  // Ground drag is 2000 units/s². Account for drag before each movement
  // sample. A shorter slide needs the normal grounded string instead.
  const room=(lip-foe.x)*sign;
  const stop=room-speed*speed/4000+speed/120;
  if (room<=80 || stop<48 || stop>87) return false;
  if (stop>72) {
    if (!(foe.knockdown?.now>=.58*foe.knockdown?.max && foe.knockdown.now<=.64*foe.knockdown.max)) return false;
    // A blade hitting at the lip drops LK one tick too early to jab.
    // Allow for drag during the swing, then reserve enough slide to
    // leave about 89 units at impact. LK falls just after dash ZZ.
    if (stop>78.5 && speed<330+Math.sqrt(Math.max(0,89-stop)*4000)) return false;
  }
  return map.lines.some(line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
    Math.abs(line.start[2]-self.z)<=25 && Math.abs(line.end[2]-self.z)<=25 &&
    upper.start[1]-line.start[1]>=220 && upper.start[1]-line.start[1]<=265 &&
    line.start[0]<lip && lip<line.end[0] && ((sign>0 ? line.end[0] : line.start[0])-lip)*sign>=550);
}

// When LK touches down first he can immediately cancel the dash into Z.
// Buffer the next jump before landing to clear his first swing, then
// let the ordinary jump Z logic catch him as he passes underneath.
export function gmHopLandingDash(self,foe,map,sign,gap,previous) {
  if (foe.professionId!=='LK' || foe.state!=='RSI_DASH' || !foe.grounded ||
      foe.animationTime>.015 || foe.facing!==-sign || foe.vx*sign>-1150 ||
      self.state!=='RSI_DASH_JUMP' || self.grounded || self.facing!==sign ||
      self.vx*sign<1200 || self.vy> -1500 || self.vy< -1850 ||
      foe.lineId==null || foe.lineId!==self.lastTouchLineId ||
      self.y-foe.y<65 || self.y-foe.y>110 || Math.abs(self.z-foe.z)>25 ||
      self.mp>=20 || foe.mp>=20 || foe.awakening?.orbs || foe.awakening?.remaining ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      self.canNotAttackTime>0 || self.skillId!=null || foe.skillId!=null ||
      self.inputLock>0 || self.worldStop>0 || self.hitStop>0 ||
      self.canNotJumpTime>0 || previous.includes('UP')) return null;
  const closing=(self.vx-foe.vx)*sign;
  const reach=gap-closing*8/60;
  if (reach<120 || reach>165) return null;
  const floor=map?.lines?.find(line=>line.lineId===foe.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>35 ||
      Math.min(self.x,foe.x)<floor.start[0] || Math.max(self.x,foe.x)>floor.end[0]) return null;
  return ['UP'];
}

// An upward jump over a short overlap can leave GM on the upper deck
// while LK passes underneath. Take the air Z before he crosses her facing.
export function gmMeetLkAboveLip(self,opponent,map,sign,gap,previous) {
  const launch=self.grounded && (self.state==='RSI_WAIT' || self.state==='ESSI_SWORD_WAIT');
  const lineId=launch ? self.lineId : self.lastTouchLineId;
  if (opponent.professionId!=='LK' || self.facing!==sign || self.canNotAttackTime>0 ||
      lineId==null || lineId!==opponent.lastTouchLineId ||
      opponent.state!=='RSI_DASH_JUMP' || opponent.grounded || opponent.downForce ||
      opponent.facing!==-sign || opponent.vx*sign > -1150 || opponent.vx*sign < -1350 ||
      opponent.invincible || opponent.forceInvincible>0 || opponent.superArmor ||
      opponent.skillId!=null || Math.abs(opponent.z-self.z)>25) return null;
  const height=opponent.y-self.y;
  if (launch) {
    if (gap<385 || gap>425 || height<290 || height>360 || Math.abs(opponent.vy)>150 ||
        self.canNotJumpTime>0 || previous.includes('UP')) return null;
  } else if (self.grounded || self.state!=='RSI_JUMP_UP' || self.vy<1250 ||
      self.vx*sign < -100 || self.vx*sign>600 || previous.includes('Z') ||
      opponent.vy>=0 || opponent.vy < -850 || gap<290 || gap>345 || height<170 || height>265) return null;
  const lower=map?.lines?.find(line=>line.lineId===lineId);
  if (!normalFloor(lower) || Math.abs(lower.end[1]-lower.start[1])>8 ||
      Math.abs(lower.end[2]-lower.start[2])>25) return null;
  // The landing Z requires support under both fighters after the
  // interception. Do not drift off the upper lip toward the pursuer.
  const supported=map.lines.some(line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8 &&
    Math.abs(line.start[2]-self.z)<=25 && Math.abs(line.end[2]-self.z)<=25 &&
    line.start[1]-lower.start[1]>=220 && line.start[1]-lower.start[1]<=270 &&
    self.x>=line.start[0] && self.x<=line.end[0] &&
    ((sign>0 ? line.end[0] : line.start[0])-self.x)*sign>=(launch?240:220));
  return supported ? [launch?'UP':'Z'] : null;
}

// LK can activate Iron Body as soon as a dash jump touches down. When the
// recovery roll leads to a jump up the opposite ramp, meet him at its crest.
export function gmPaidRampIntercept(self,opponent,map,sign,gap,previous) {
  if (opponent.professionId !== 'LK' || opponent.grounded || opponent.downForce || opponent.state !== 'RSI_DASH_JUMP' ||
      opponent.facing !== -sign || opponent.vx*sign > -1180 || opponent.vx*sign < -1330 ||
      opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 || opponent.skillId != null ||
      !self.grounded || self.lineId == null || self.skillId != null || self.canNotAttackTime > 0 ||
      self.buffControls?.dashBlock || self.buffControls?.inputBlock || previous.includes('Z') ||
      gap < 490 || gap > 1200 || Math.abs(self.z-opponent.z) > 35) return null;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor)) return null;
  const climbing = (floor.end[1]-floor.start[1])*sign > 8;
  const deck = climbing ? joinedFloor(map,floor,sign) : floor;
  if (!deck || Math.abs(deck.end[1]-deck.start[1])>8 || Math.abs(deck.end[2]-deck.start[2])>25 ||
      deck.end[0]-deck.start[0] < 430) return null;
  const ramp = joinedFloor(map,deck,sign);
  if (!ramp || (ramp.start[1]-ramp.end[1])*sign < 80 || Math.abs(ramp.end[2]-ramp.start[2])>25 ||
      Math.abs(ramp.end[1]-ramp.start[1]) > .35*(ramp.end[0]-ramp.start[0])) return null;
  const forward = sign>0 ? 'RIGHT' : 'LEFT';
  if (climbing) {
    // Turn the retreat into a dash while LK is still rising from the lower lane.
    const launch = joinedFloor(map,ramp,sign);
    if (!launch || ![launch.lineId,ramp.lineId].includes(opponent.lastTouchLineId) || opponent.vy < 1550 ||
        Math.abs(self.y-deck.start[1])>25 || gap<960 ||
        !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return null;
    return self.state==='RSI_WALK' && previous.includes(forward) ? [] : [forward];
  }
  if (self.state !== 'RSI_DASH' || self.facing !== sign || self.vx*sign < 700 ||
      opponent.lastTouchLineId !== ramp.lineId) return null;
  // A fresh reversal, dive or early slash hands control back to normal play.
  if (opponent.vy < -550) return null;
  if (opponent.vy>=0 || gap>555) return [forward];
  const height = opponent.y-self.y;
  if (height<135 || height>185) return null;
  return [forward,'Z'];
}

export function gmCanCatchLkLanding(self,opponent,map,sign,gap,landing,frame) {
  if (opponent.professionId !== 'LK' || !landing || frame - landing.frame > 6 ||
      self.lineId !== landing.line || self.lineId !== opponent.lineId || !self.grounded || !opponent.grounded ||
      self.state !== 'RSI_DASH' || self.vx*sign < 650 || self.facing !== sign ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening.orbs > 0 || opponent.awakening.remaining > 0 ||
      opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 || opponent.skillId != null ||
      Math.abs(self.y-opponent.y) > 40 || Math.abs(self.z-opponent.z) > 35) return false;

  const groundRecovery = opponent.facing === -sign && gap >= 545 && gap <= 625 &&
    ['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(opponent.state);
  // Use the carried dash speed before LK can turn and restart the ground dash.
  const closingStep = (self.vx-opponent.vx)*sign/60;
  const forcedLanding = opponent.state === 'RSI_JUMP_LANDING' && opponent.downForce &&
    opponent.facing === sign && opponent.vx*sign >= 350 && opponent.animationTime <= .02 &&
    self.vx*sign > 1050 && self.animationTime <= .02 && gap >= 450 && gap - Math.max(0,closingStep) <= 545;
  if (!groundRecovery && !forcedLanding) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1]) > 8 || Math.abs(floor.start[2]-floor.end[2]) > 25) return false;
  const edge = sign > 0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  return (edge-opponent.x)*sign >= 150;
}
