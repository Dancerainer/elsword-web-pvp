import {joinedFloor, normalFloor, surfaceBelow} from './sparring-lane-navigation.mjs';

// When the outward dash reaches a downhill seam, continue under the
// parallel shelf. Reverse the jump while there is room to land on it.
export function gmRampRebound(self,foe,map,previous) {
  if (foe.professionId!=='LK' || !foe.grounded || !foe.invincible || foe.superArmor ||
      foe.skillId!=null || !['RSI_DAMAGE_DOWN_FRONT','RSI_DAMAGE_DOWN_BACK'].includes(foe.state) ||
      !self.grounded || self.state!=='RSI_DASH' || self.downForce || self.skillId!=null ||
      self.canNotJumpTime>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      self.buffControls?.inputBlock || self.buffControls?.dashBlock || previous.includes('UP')) return null;
  const dir=Math.sign(self.x-foe.x);
  if (!dir || self.facing!==dir || self.vx*dir<650 || foe.lineId==null) return null;
  const flat=map?.lines?.find(line=>line.lineId===foe.lineId);
  const [back,front]=dir>0?['start','end']:['end','start'];
  if (!normalFloor(flat) || Math.abs(flat.start[1]-flat.end[1])>8 ||
      Math.abs(flat[back][0]-foe.x)>60 || Math.abs(flat.start[2]-flat.end[2])<120) return null;
  const ramp=joinedFloor(map,flat,dir);
  if (!ramp || self.lineId!==flat.lineId && self.lineId!==ramp.lineId ||
      ramp[back][1]-ramp[front][1]<60 || ramp[back][1]-ramp[front][1]>125 ||
      (ramp[front][0]-ramp[back][0])*dir<220) return null;
  const offset=(self.x-ramp[back][0])*dir;
  if (offset< -100 || offset>140 || foe.animationTime>.95) return null;
  const depth=(ramp.end[2]-ramp.start[2])/(ramp.end[0]-ramp.start[0]);
  let shelf;
  for (const step of [16,80,150]) {
    const x=ramp[back][0]+dir*step,z=ramp[back][2]+dir*step*depth;
    const top=surfaceBelow(map,x,ramp[back][1]+350,z,25);
    if (!normalFloor(top) || shelf && top!==shelf || Math.abs(top.start[1]-top.end[1])>8 ||
        top.start[1]-ramp[back][1]<200 || top.start[1]-ramp[back][1]>255 ||
        surfaceBelow(map,x,top.start[1],z,25)!==ramp) return null;
    shelf=top;
  }
  return offset>=115 ? [dir>0?'LEFT':'RIGHT','UP'] : [dir>0?'RIGHT':'LEFT'];
}

// Dropping through the top shelf leaves GM directly below a waking Knight.
// Walk off the open end instead, then coast onto the extended middle shelf.
export function gmWalkOffWalledShelf(self,foe,map) {
  // Track an airborne break back to the shelf. Release the direction on
  // takeoff so momentum lands us above the next pursuit lane.
  const falling=!foe.grounded && foe.state==='RSI_DAMAGE_AIR_DOWN_INVINCIBLE' && foe.vy<0 &&
    foe.y>=self.y && foe.y-self.y<155 && self.grounded;
  const landing=self.grounded && foe.grounded && foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING';
  const topId=falling?foe.lastTouchLineId:foe.lineId;
  if (foe.professionId!=='LK' || !foe.invincible || foe.superArmor ||
      !(falling || landing || foe.grounded && foe.state==='RSI_DAMAGE_DOWN_FRONT') ||
      foe.animationTime>.55 || topId==null ||
      self.skillId!=null || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
      self.buffControls?.inputBlock || self.downForce || Math.abs(foe.z-self.z)>25) return null;
  const away=Math.sign(self.x-foe.x);
  if (!away || away!==foe.facing || self.facing!==away || self.vx*away<400 || self.vx*away>620) return null;
  const top=map?.lines?.find(line=>line.lineId===topId);
  const level=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
    Math.abs(line.start[2]-self.z)<=25 && Math.abs(line.end[2]-self.z)<=25;
  if (!level(top) || (away>0?top.beforeLine:top.nextLine)!==-2 ||
      (away>0?top.nextLine:top.beforeLine)!==-1) return null;
  const edge=away>0?top.end[0]:top.start[0], wall=away>0?top.start[0]:top.end[0];
  const past=(self.x-edge)*away, width=(edge-wall)*away;
  if (width<230 || width>320 || Math.abs(foe.x-wall)>40 || past>=30) return null;
  const middle=surfaceBelow(map,edge,top.start[1],self.z,25);
  if (!level(middle) || top.start[1]-middle.start[1]<220 || top.start[1]-middle.start[1]>260 ||
      surfaceBelow(map,edge+165*away,top.start[1],self.z,25)!==middle) return null;
  if (self.grounded) {
    if (self.lineId!==top.lineId || self.state!=='RSI_WALK' || past>0) return null;
  } else if (self.state!=='RSI_JUMP_DOWN' || self.lastTouchLineId!==middle.lineId ||
             past<0 || self.vy>0 || self.y<top.start[1]-90) return null;
  return [away>0?'RIGHT':'LEFT'];
}

// After a paid break above an overlapping deck, back out from under
// LK's wakeup. Only shadow the outward roll, leaving room to turn
// away again if he activates Iron Body at the end of the roll.
export function gmSpaceBelowRoll(self,foe,map,sign,gap) {
  if (foe.professionId!=='LK' || !foe.grounded || !self.grounded || foe.facing!==sign ||
      self.lineId==null || foe.lineId==null || self.lineId===foe.lineId ||
      !['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(self.state) ||
      foe.skillId!=null || self.skillId!=null || foe.superArmor || self.downForce || foe.downForce ||
      foe.mp<50 || foe.mp>=100 || self.mp<100 || Math.abs(self.z-foe.z)>30) return null;
  const down=foe.state==='RSI_DAMAGE_DOWN_BACK', outward=foe.state==='ESSI_STANDUP_ROLLING_BACK_FRONT';
  if (!down && !outward) return null;
  const lower=map?.lines?.find(line=>line.lineId===self.lineId);
  const upper=map?.lines?.find(line=>line.lineId===foe.lineId);
  if (![lower,upper].every(line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
      Math.abs(line.start[2]-self.z)<=30 && Math.abs(line.end[2]-self.z)<=30)) return null;
  const height=upper.start[1]-lower.start[1];
  const lip=sign>0?upper.start[0]:upper.end[0], end=sign>0?lower.end[0]:lower.start[0];
  const overlap=(end-lip)*sign, room=(end-self.x)*sign;
  if (height<220 || height>265 || overlap<275 || overlap>375 ||
      (self.x-(sign>0?lower.start[0]:lower.end[0]))*sign<900 ||
      room<130 || room>overlap+125 || (foe.x-lip)*sign<260) return null;
  if (down) return gap<440 ? [sign>0?'LEFT':'RIGHT'] : [];
  return gap>=400 && room>=135 ? [sign>0?'RIGHT':'LEFT'] : null;
}
