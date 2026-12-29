import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';

// At the end of the floor, holding forward through takeoff sends Raven
// into the wall. Let the knight pass underneath while the dash slows.
function crossAtWall(self,foe,floor,map) {
  const dir=self.facing;
  if (self.state!=='RSI_DASH' || self.vx*dir<650 || foe.state!=='RSI_DASH_COMBO_Z' ||
      !foe.superArmor || foe.facing!==dir || foe.vx*dir<850 ||
      (self.x-foe.x)*dir<330 || (self.x-foe.x)*dir>430) return false;
  const room=((dir>0?floor.end:floor.start)[0]-self.x)*dir;
  if (room<170 || room>265 || (dir>0?floor.nextLine:floor.beforeLine)!==-1) return false;
  // The jump peaks about 330 units above this floor. Do not get
  // stranded on an intervening platform during the turn.
  return [0,80,160].every(d=>surfaceBelow(map,self.x+d*dir,self.y+360,self.z,30)===floor);
}

// With no Shadow Step or screen stop, evade Impact Smash from the
// landing. Accelerate before rising so its stun misses behind Raven.
function hopFromSmash(self,foe,floor,map) {
  const dir=self.facing;
  if (self.state!=='RSI_JUMP_LANDING' || self.vx*dir<350 || foe.skillId!==21203 ||
      foe.facing!==dir || (self.x-foe.x)*dir<310 || (self.x-foe.x)*dir>400 ||
      self.mp>=80 || ((dir>0?floor.end:floor.start)[0]-self.x)*dir<900) return false;
  const shelf=surfaceBelow(map,self.x+dir*260,self.y+360,self.z,30);
  return normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<12 &&
    Math.abs(shelf.end[1]-shelf.start[1])<5 && (dir>0?shelf.nextLine:shelf.beforeLine)===-1 &&
    [520,760].every(d=>surfaceBelow(map,self.x+dir*d,self.y+360,self.z,30)===floor);
}

export function createRfWallEvasion() {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,tick,previous) {
    if (foe.professionId!=='LK' || self.skillId!=null || self.hitStop>0 || self.inputLock>0 ||
        self.worldStop>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || !self.grounded && self.downForce) return reset();
    if (!route) {
      if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
          !map?.lines || self.canNotJumpTime>0 || previous.includes('UP') || self.invincible ||
          self.superArmor || foe.animationTime>1/120 || Math.abs(self.z-foe.z)>30 ||
          !(self.cooldowns?.[24217]>0)) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>6 ||
          Math.abs(floor.start[2]-floor.end[2])>15) return null;
      const cross=crossAtWall(self,foe,floor,map);
      if (!cross && (previous.includes(key(self.facing)) || !hopFromSmash(self,foe,floor,map))) return null;
      route={cross,dir:self.facing,start:tick,last:tick,floor};
      return cross?['UP']:[key(route.dir)];
    }
    const age=tick-route.start,aim=key(route.dir);
    if (age>32 || tick!==route.last+1) return reset();
    route.last=tick;
    if (route.cross) {
      if (self.state!=='RSI_DASH_JUMP' || self.vx*route.dir<=0 || !foe.superArmor ||
          foe.state!=='RSI_DASH_COMBO_Z') return reset();
      return [];
    }
    if (foe.skillId!==21203) return reset();
    // Two running samples lift the descent above the trailing hit.
    // An immediate jump can clear the first swing but land into the stun.
    if (age<=5) {
      if (!self.grounded || self.lineId!==route.floor.lineId) return reset();
      if (age===5) return self.state==='RSI_DASH' ? [aim,'UP'] : reset();
      return age===1 ? [] : [aim];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vy<0 && self.y-route.floor.start[1]<260) return reset();
    return [aim];
  }
  return {keys,reset};
}
