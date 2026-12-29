import {isStandupRolling} from './standup-policy.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A short dash jump from the crest can pass over air Z. When one
// unguarded pulse can finish LK, keep both feet on the uphill segment.
// Only cover a committed descent from the connected upper floor.
export function finishCrestDive(self,foe,map) {
  if (foe.professionId!=='LK' || foe.state!=='RSI_DASH_JUMP' || foe.grounded ||
      !(foe.hp>0 && foe.hp<=Math.min(2500,foe.hpMax*.01)) || foe.mp>=foe.manaBreak?.minimumCharge ||
      foe.skillId!=null || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.hitStop>0 || foe.worldStop>0 ||
      self.state!=='RSI_WALK' || !self.grounded || self.hp<=0 || self.skillId!=null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.buffControls?.skillBlock || !(self.awakening?.remaining>1) || !map?.lines) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
  if (gap<270 || gap>370 || height<230 || height>300 || Math.abs(foe.z-self.z)>20 ||
      self.vx*dir<=300 || foe.facing!==-dir || foe.vx*dir> -1050 || foe.vy> -700 || foe.vy< -1400) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[2]-floor.start[2])>20 ||
      (floor.end[1]-floor.start[1])*dir<=0) return false;
  const upper=joinedFloor(map,floor,dir);
  return normalFloor(upper) && upper.lineId===foe.lastTouchLineId &&
    Math.abs(upper.end[1]-upper.start[1])<=8 && Math.abs(upper.end[2]-upper.start[2])<=20;
}

// After a paid break, a committed approach can cross the whole reach
// of Drill during startup. Spend beyond half the debit only with a full
// catch budget, a large lead and another break still in reserve.
export function paidRampCatch(self,foe,map,exchange,height) {
  if (!exchange?.paid || exchange.protected || exchange.groundFire ||
      exchange.budget<Math.min(100,exchange.paid/2) || !map?.lines ||
      self.state!=='RSI_WALK' || !self.grounded || self.mp<self.mpMax*.75 ||
      self.mp-foe.mp<self.manaBreak.minimumCharge || self.hitStop>0 || self.inputLock>0 ||
      self.worldStop>0 || self.skillId!=null || self.canNotAttackTime>0 ||
      foe.professionId!=='LK' || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.skillId!=null || foe.hitStop>0 || foe.worldStop>0 || Math.abs(foe.z-self.z)>20) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return null;
  const dir=self.facing,front=dir>0?'end':'start',gap=(foe.x-self.x)*dir;
  if (foe.grounded && foe.state==='RSI_DASH' && foe.vx*dir< -650 && foe.facing===-dir &&
      gap>=405 && gap<=435 && height< -60 && height> -105) {
    const slope=joinedFloor(map,floor,dir);
    if (slope && slope.lineId===foe.lineId && self.y-slope[front][1]>110 &&
        Math.abs(slope.start[2]-slope.end[2])<20) return 'bolt';
  }
  // On a drop through an overhead deck, project the crossover before
  // the knight can land behind Raven. Keep both feet over the lower lane.
  if (foe.state==='RSI_JUMP_DOWN' && !foe.grounded && foe.facing===dir && foe.vx*dir>400 &&
      foe.vy< -700 && foe.vy> -1080 && gap>=-25 && gap<35 && height>325 && height<395 &&
      foe.lastTouchLineId===floor.lineId && foe.lineId!==floor.lineId &&
      (floor[front][0]-self.x)*dir>265 && surfaceBelow(map,foe.x,foe.y,foe.z,20)===floor) {
    const shelf=map.lines.find(l=>l.lineId===foe.lineId);
    if (normalFloor(shelf) && shelf.start[1]>foe.y && Math.abs(shelf.end[1]-shelf.start[1])<8)
      return 'crash';
  }
  return null;
}

// Below the shelf, let a Knight who can still armor or awaken commit
// to the climb. Leave a walking turn before the ramp, then show a short
// return so his drop carries past Raven instead of pinning him at the lip.
export function createRampBait() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,advantage,dir,gap,height,hasCrash) {
    if (!advantage?.paid || advantage.groundFire || !map?.lines || !self.grounded ||
        !['RSI_WAIT','RSI_WALK'].includes(self.state) || self.inputLock>0 || self.worldStop>0 ||
        self.hitStop>0 || self.buffControls?.inputBlock || self.skillId!=null ||
        foe.professionId!=='LK' || foe.superArmor || foe.skillId!=null ||
        foe.mp<50 || foe.mp>=150 || (foe.mp>=foe.manaBreak?.minimumCharge &&
          (self.mp<self.mpMax*.75 || self.mp-foe.mp<self.manaBreak.minimumCharge || !hasCrash())) || !foe.awakening?.orbs ||
        foe.awakening.remaining>0 || Math.abs(self.z-foe.z)>20 || gap<310 ||
        height<220 || height>485 || (!isStandupRolling(foe) &&
        !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP'].includes(foe.state))) return reset();
    if (!run) {
      if (!advantage.protected || !isStandupRolling(foe) || !foe.grounded ||
          self.state!=='RSI_WAIT' || self.stateTime<.21 || self.facing!==dir ||
          height>255 || gap<565 || gap>705) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>6) return null;
      const ramp=joinedFloor(map,floor,-dir);
      const edge=dir>0?'start':'end',lip=floor[edge][0];
      const roof=surfaceBelow(map,self.x,self.y+530,self.z,20);
      if (!normalFloor(ramp) || ramp[edge][1]-self.y<130 || !normalFloor(roof) ||
          Math.abs(roof.start[1]-self.y-480)>15 || Math.abs(roof[edge][0]-lip)>15 ||
          (self.x-lip)*dir<230 || (self.x-lip)*dir>300) return null;
      run={map,dir,line:self.lineId,lip,phase:'out'};
    }
    if (map!==run.map || self.lineId!==run.line || dir!==run.dir) return reset();
    const room=(self.x-run.lip)*dir,away=dir>0?'LEFT':'RIGHT',toward=dir>0?'RIGHT':'LEFT';
    if (run.phase==='out' && room<=65) run.phase='brake';
    if (run.phase==='brake') {
      if (foe.state!=='RSI_DASH' || foe.vx*dir>=0) return reset();
      if (self.state!=='RSI_WAIT' || self.stateTime<.06) return [];
      run.phase='in';
    }
    if (run.phase==='in' && room>=135) run.phase='return';
    if (run.phase==='return' && room<=65) return reset();
    return [run.phase==='in'?toward:away];
  }
  return {keys,reset};
}

// Driving through a short crest sends LK across the slope before
// the next jab. Let the free launch draw his second Mana Break first.
export function drivesPastCrest(self,foe,map,dir) {
  if (!self.grounded || self.lineId==null || self.facing!==dir || foe.professionId!=='LK' ||
      !(foe.mp>=foe.manaBreak?.minimumCharge) || !map?.lines) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor)) return false;
  const front=dir>0?'end':'start',back=dir>0?'start':'end';
  if (floor[back][1]-floor[front][1]>110 && self.y-floor[front][1]>35)
    return normalFloor(joinedFloor(map,floor,dir));
  if (Math.abs(floor.start[1]-floor.end[1])>8) return false;
  const slope=joinedFloor(map,floor,dir);
  return normalFloor(slope) && (floor[front][0]-self.x)*dir<480 &&
    floor[front][1]-slope[front][1]>110;
}

// After a bolt catches a cross-up on a slope, walk just far enough
// to face the victim. Let the launch turn over before starting Z.
// A jump here can give both fighters the same landing frame.
export function slopeBoltPickup(self,foe,map,previous) {
  if (!self.grounded || !['RSI_WAIT','RSI_WALK'].includes(self.state) ||
      self.lineId==null || self.lineId!==foe.lastTouchLineId || Math.abs(self.z-foe.z)>20 ||
      foe.vy>740 || foe.vy< -500 || Math.abs(foe.vx)>200) return null;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor)) return null;
  const dir=foe.x>self.x?1:-1,gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
  if (dir*(floor.start[1]-floor.end[1])<100 || Math.abs(floor.start[2]-floor.end[2])>20 ||
      gap<105 || gap>185 || height<110 || height>220 || foe.vx*dir>35) return null;
  if (self.facing!==dir || gap>135) return [dir>0?'RIGHT':'LEFT'];
  if (foe.vy> -150 || previous.includes('Z')) return [];
  return ['Z'];
}

// A rising 68Z can leave the knight on the upper deck before the
// landing jab becomes active. Let Raven clear the lip before the slash.
export function risingShelfBlade(self,foe,map,previous) {
  if (self.grounded || self.state!=='RSI_JUMP_UP' || self.vy<800 || foe.vy<100 || foe.vy>850 ||
      foe.state!=='RSI_DAMAGE_AIR_UP' || foe.lastTouchLineId==null ||
      self.facing*foe.vx<100 || Math.abs(foe.z-self.z)>20 || previous.includes('Z')) return null;
  const gap=(foe.x-self.x)*self.facing;
  if (gap<55 || gap>115 || foe.y-self.y<90 || foe.y-self.y>215) return null;
  const shelf=map?.lines?.find(line=>line.lineId===foe.lastTouchLineId);
  if (!normalFloor(shelf) || Math.abs(shelf.start[1]-shelf.end[1])>8 ||
      Math.abs(shelf.start[2]-shelf.end[2])>20) return null;
  const rise=shelf.start[1]-self.y;
  const edge=shelf[self.facing>0?'start':'end'][0],width=(self.x-edge)*self.facing;
  if (width< -20 || width>95 || rise>115 || rise< -60 ||
      surfaceBelow(map,foe.x,foe.y,foe.z,20)!==shelf) return null;
  const base=surfaceBelow(map,edge-self.facing*10,shelf.start[1],self.z,20);
  if (!normalFloor(base) || Math.abs(base.start[1]-base.end[1])>8 ||
      Math.abs(shelf.start[1]-base.start[1]-240)>10 ||
      Math.abs(base[self.facing>0?'end':'start'][0]-edge)>100) return null;
  return rise> -35 ? [] : ['Z'];
}

// On a short raised floor at the arena boundary, a full drive can
// fill Destruction with LK already grounded. Save the spend for a dive
// that leaves him in the air, where Rage cannot interrupt the pickup.
export function raisedKnightWall(self,foe,map) {
  if (!self.grounded || self.lineId==null || foe.professionId!=='LK' ||
      foe.wayOfSword?.state!==-1 || foe.hp>foe.hpMax*.36 || !(foe.mp>=2*foe.manaBreak?.minimumCharge) ||
      self.awakening.remaining<=0 || (foe.x-self.x)*self.facing<0 ||
      Math.abs(self.z-foe.z)>20 || self.mp<self.mpMax*.75) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>20 || floor.end[0]-floor.start[0]>500) return false;
  const edge=self.facing>0?floor.end:floor.start;
  const bound=self.facing>0?map.bounds?.max:map.bounds?.min;
  return Math.abs(edge[0]-bound?.[0])<1 && edge[1]-map.bounds.min[1]>200 &&
    Math.abs(edge[0]-foe.x)<310;
}
