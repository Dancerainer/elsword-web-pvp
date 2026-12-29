import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';

// The deck may bend through several short links before the climb. Check
// every link up to Raven, including the side depth and grade on each one.
function rollLane(self,foe,map) {
  const sign=self.facing;
  const gap=(foe.x-self.x)*sign;
  if (gap<480 || gap>620 || foe.facing!==-sign || self.vx*sign<0 ||
      Math.abs(foe.y-self.y)>140 || Math.abs(foe.z-self.z)>35) return false;
  let floor=map?.lines?.find(line=>line.lineId===self.lineId);
  for (let i=0;i<6 && normalFloor(floor);i++) {
    const [x,y,z]=floor.start,[end,height,depth]=floor.end;
    if (end<=x || Math.abs(depth-z)>25 || Math.abs(height-y)>.38*(end-x)) return false;
    if (floor.lineId===foe.lineId) return foe.x>=x && foe.x<=end;
    floor=joinedFloor(map,floor,sign);
  }
  return false;
}

export function swordRavenCastEscape(self,foe,map,events,cast) {
  if (foe.professionId!=='RF' || !(self.professionId==='GM' && foe.skillId===24032 ||
      self.professionId==='LK' && foe.skillId===24010) ||
      foe.animationTime>1/120 || !self.grounded || !foe.grounded || self.lineId==null ||
      foe.lineId==null || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
      self.inputLock>0 || self.buffControls?.inputBlock || self.invincible || self.forceInvincible>0 ||
      self.superArmor || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      !events.some(e=>e.type==='skillStarted' && e.actorId===foe.id && e.skillId===foe.skillId)) return null;
  const minimum=self.manaBreak.minimumCharge;
  if (self.professionId==='LK') {
    // The first X Crash hit can still connect. A forward Roll carries LK
    // out of the later bursts. Keep the full break for the next pickup.
    return rollLane(self,foe,map) ? cast(self,'roll',minimum,15) : null;
  }
  // Charged Bolt reaches both sides of Raven. Dodge and Slash can cover
  // the successive bursts when started before the screen stop.
  const gap=Math.abs(foe.x-self.x);
  if (self.lineId!==foe.lineId || gap>470 || Math.abs(foe.y-self.y)>35 || Math.abs(foe.z-self.z)>35) return null;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>25) return null;
  const room=self.facing>0 ? floor.end[0]-self.x : self.x-floor.start[0];
  if (room<450) return null;
  return cast(self,'dodge',self.mp>=minimum ? minimum : 0,20);
}
