import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const waiting=state=>state==='RSI_WAIT' || state==='ESSI_SWORD_WAIT';
const edge=(line,sign)=>(sign>0?line.end:line.start)[0];
const aligned=(line,z)=>normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.start[2]-z)<=30 && Math.abs(line.end[2]-z)<=30;
const level=(line,z)=>aligned(line,z) && Math.abs(line.start[1]-line.end[1])<=8;

// A nearly defeated Raven can roll down a ramp and awaken while LK is
// still on the crest. Follow the protected fall from above. A dash jump
// would pass the foot of the ramp and land too close for the next rush.
function followRamp(self,foe,map,floor,direction) {
  if (!self.superArmor || foe.animationTime<.6 || foe.animationTime>.88 ||
      foe.hp>foe.hpMax*.04 || foe.mp>=30 || self.downForce) return null;
  const fromCrest=level(floor,self.z);
  const ramp=fromCrest ? joinedFloor(map,floor,direction) : floor;
  if (!aligned(ramp,self.z)) return null;
  const bottom=joinedFloor(map,ramp,direction);
  if (!level(bottom,self.z)) return null;
  const drop=(ramp.start[1]-ramp.end[1])*direction;
  const foot=edge(ramp,direction), run=(foot-self.x)*direction;
  if (drop<90 || drop>180 || run<360 || run>565 ||
      (edge(bottom,direction)-foot)*direction<425) return null;
  if (fromCrest) {
    const lip=(edge(floor,direction)-self.x)*direction;
    if (lip<0 || lip>90 || run<420 || ramp.lineId!==foe.lineId ||
        (foot-foe.x)*direction<75 || (foot-foe.x)*direction>250 ||
        self.facing!==direction || foe.facing!==direction || foe.state!=='RSI_DAMAGE_DOWN_BACK') return null;
  } else {
    // A slide can carry RF onto the flat before LK is ready to turn.
    // Only turn into the descent if there is still a full jump of space.
    if (foe.lineId!==bottom.lineId || (foe.x-foot)*direction<0 || (foe.x-foot)*direction>150 ||
        self.facing!==-direction || foe.facing!==-direction || foe.state!=='RSI_DAMAGE_DOWN_FRONT') return null;
  }
  // Stay on the joined lane. A suspended platform above the ramp can
  // intercept the descent and leave LK unable to reach the roll.
  if (surfaceBelow(map,foot-125*direction,self.y+360,self.z,35)!==ramp ||
      surfaceBelow(map,foot+75*direction,bottom.start[1]+280,self.z,35)!==bottom) return null;
  return {direction,foot};
}

function plan(self,foe,map) {
  if (!self.grounded || !foe.grounded || !waiting(self.state) || !foe.invincible ||
      self.lineId==null || foe.lineId==null || self.canNotJumpTime>0) return null;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!aligned(floor,self.z)) return null;
  const toward=Math.sign(foe.x-self.x), gap=Math.abs(foe.x-self.x);
  const room=(self.x-edge(floor,-toward))*toward;
  if (!toward || gap>620 || room<0) return null;
  const follow=followRamp(self,foe,map,floor,toward);
  if (follow) return follow;
  if (!level(floor,self.z)) return null;
  let direction=toward, reach=500;
  if (foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING') {
    // A funded Raven below the lip can jump straight into LK. Back up
    // one more step while the fall recovery still protects the lower deck.
    if (self.superArmor || gap>275 || room<215 || room>350 || foe.animationTime<.35 ||
        self.y-foe.y<195 || self.y-foe.y>275 || !(foe.mp>=foe.manaBreak?.minimumCharge)) return null;
    direction=-toward;
  } else {
    if (!/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) || !self.superArmor ||
        room>145 || Math.abs(self.y-foe.y)>25 || foe.animationTime<.6) return null;
    if (foe.lineId!==self.lineId) {
      // A roll starting just up the ramp can pin LK against the edge.
      // Cross above it under armor, with continuous ground up to the crest.
      const ramp=joinedFloor(map,floor,toward);
      if (!aligned(ramp,self.z) || ramp.lineId!==foe.lineId ||
          !(foe.mp>=foe.manaBreak?.minimumCharge) || self.hp/self.hpMax<=foe.hp/foe.hpMax) return null;
      const crest=joinedFloor(map,ramp,toward);
      const rise=(ramp.end[1]-ramp.start[1])*toward;
      const width=ramp.end[0]-ramp.start[0];
      if (!level(crest,self.z) || rise<80 || rise>200 || rise>width*.4 ||
          (edge(ramp,toward)-self.x)*toward<700 || (edge(crest,toward)-self.x)*toward<1100 ||
          surfaceBelow(map,self.x+reach*toward,self.y+360,self.z,35)!==ramp) return null;
      return {direction,reach};
    }
    // Only cross a prone opponent on the same floor for a low-resource
    // finish. Otherwise leave the grounded pursuit and roll punishes intact.
    if (foe.mp>=30 || foe.hp>=foe.hpMax*.14 || joinedFloor(map,floor,-toward) ||
        (edge(floor,toward)-self.x)*toward<reach+150) return null;
  }
  const x=self.x+direction*reach;
  const upper=surfaceBelow(map,x,self.y+360,self.z,35);
  if (!level(upper,self.z) || upper.start[1]-self.y<190 || upper.start[1]-self.y>270 ||
      (edge(upper,direction)-x)*direction<150 || (x-edge(upper,-direction))*direction<80 ||
      surfaceBelow(map,x+direction*115,self.y+360,self.z,35)!==upper) return null;
  return {direction,reach};
}

export function createLkRfSpacing() {
  let jump;
  function reset() { jump=null; return null; }
  function keys(self,foe,map,frame,previous,advantage) {
    if (foe.professionId!=='RF' || !advantage?.paid || !advantage.protected || advantage.groundFire ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null || foe.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || Math.abs(self.z-foe.z)>35) return reset();
    if (!jump) {
      if (previous.length) return null;
      const route=plan(self,foe,map);
      if (!route) return null;
      jump={...route,start:frame,last:frame,x:self.x,floor:self.lineId,key:route.direction>0?'RIGHT':'LEFT'};
      return [jump.key];
    }
    const {direction,key,start,floor,reach,x}=jump, age=frame-start;
    if (jump.last+1!==frame || age>50) return reset();
    jump.last=frame;
    if (jump.foot!=null) {
      if (!self.superArmor || !foe.invincible || self.downForce || foe.superArmor) return reset();
      if (age===1) {
        if (self.lineId!==floor || self.state!=='RSI_WALK' || self.facing!==direction ||
            self.canNotJumpTime>0 || !previous.includes(key)) return reset();
        return [key,'UP'];
      }
      if (self.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      // Coast into the lower lane. Keep the release latched as vx falls.
      const left=(jump.foot-self.x)*direction;
      if (left<=Math.abs(self.vx)*.15) jump.braking=true;
      return jump.braking ? [] : [key];
    }
    if (age<=3) {
      if (!self.grounded || self.lineId!==floor || self.facing!==direction || self.canNotJumpTime>0) return reset();
      if (age===1 && self.state==='RSI_WALK') return [];
      if (age===2 && waiting(self.state)) return [key];
      if (age===3 && self.state==='RSI_DASH' && !previous.includes('UP')) return [key,'UP'];
      return reset();
    }
    if (self.grounded || self.state!=='RSI_DASH_JUMP' || self.vx*direction<=0) return reset();
    // Release early enough for the remaining momentum to clear the lip.
    return (self.x-x)*direction<reach-10 ? [key] : [];
  }
  return {keys,reset};
}
