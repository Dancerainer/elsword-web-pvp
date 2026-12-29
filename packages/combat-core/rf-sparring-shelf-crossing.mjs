import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const edge=(line,sign)=>(sign>0 ? line.end : line.start)[0];
const wall=(line,sign)=>(sign>0 ? line.nextLine : line.beforeLine)===-2;
const level=(line,z)=>normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<=30;

// A roll along the floor can catch RF even when he is one step above it.
// Take the next step away, leaving space to brake on the destination.
function findShelf(self,foe,map) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const base=map.lines.find(l=>l.lineId===foe.lineId);
  const sign=Math.sign(self.x-foe.x);
  if (!sign || !level(floor,self.z) || !level(base,self.z) ||
      Math.abs(floor.start[1]-self.y)>10 || Math.abs(base.start[1]-foe.y)>10 ||
      Math.abs(self.x-foe.x)>420) return null;
  if (floor===base) {
    if (!wall(floor,-sign) || Math.abs(edge(floor,-sign)-foe.x)>45) return null;
  } else if (self.y-foe.y<215 || self.y-foe.y>265) return null;

  // RF lands about 520 units from the start on a 240-unit step.
  const lip=(edge(floor,sign)-self.x)*sign;
  if (lip<90 || lip>550 || wall(floor,sign)) return null;
  const at=d=>surfaceBelow(map,self.x+sign*d,self.y+350,self.z,35);
  const top=at(520);
  if (!level(top,self.z) || top.start[1]-self.y<220 || top.start[1]-self.y>260 ||
      at(465)!==top || at(580)!==top) return null;
  const room=(edge(top,sign)-self.x)*sign;
  if (room<675 || (room<1150 && !wall(top,sign))) return null;
  return {sign,key:sign>0?'RIGHT':'LEFT',floor,top,origin:self.x};
}

export function createRfShelfCrossing() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,map,tick,previous) {
    if (!map?.lines || !foe.invincible || foe.superArmor || foe.skillId!=null ||
        self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce ||
        self.manaBreak?.pendingDown || self.canNotJumpTime>0 || Math.abs(foe.z-self.z)>30) return reset();
    if (!route) {
      if (!self.grounded || self.state!=='RSI_WAIT' || !(self.animationTime>=.30) ||
          !foe.grounded || foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' ||
          previous.some(k=>k!=='DOWN')) return null;
      route=findShelf(self,foe,map);
      if (!route) return null;
      route.start=route.last=tick;
      return [route.key];
    }
    const {key,sign,floor,top,origin}=route;
    const age=tick-route.start;
    if (tick!==route.last+1 || age>70 || (self.x-foe.x)*sign<=0 ||
        !map.lines.includes(top) || !map.lines.includes(floor)) return reset();
    route.last=tick;
    if (age<=3) {
      if (!self.grounded || self.lineId!==floor.lineId ||
          foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || self.facing!==sign) return reset();
      if (age===1 && self.state==='RSI_WALK') return [];
      if (age===2 && self.state==='RSI_WAIT') return [key];
      if (age===3 && self.state==='RSI_DASH' && !previous.includes('UP')) return [key,'UP'];
      return reset();
    }
    if (!previous.includes(key)) return reset();
    if (!self.grounded) return self.state==='RSI_DASH_JUMP' && self.vx*sign>0 ? [key] : reset();
    if (self.lineId!==top.lineId || self.state!=='RSI_DASH' || self.facing!==sign ||
        (edge(top,sign)-self.x)*sign<=75 || (self.x-origin)*sign>=930) return reset();
    return [key];
  }
  return {keys,reset};
}
