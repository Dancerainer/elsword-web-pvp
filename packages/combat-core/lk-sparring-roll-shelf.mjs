import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

function flat(line,z) {
  return normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
    Math.abs(line.start[2]-z)<30 && Math.abs(line.end[2]-z)<30;
}

// Cornered on a long lower deck, clear the roll with 668, then jump
// again on the short intermediate shelf before the dash reaches its lip.
function crossing(self,foe,map) {
  const sign=Math.sign(foe.x-self.x);
  if (!sign || foe.facing!==-sign || !foe.state.endsWith('_FRONT') ||
      self.lineId==null || self.lineId!==foe.lineId || Math.abs(foe.z-self.z)>30 ||
      Math.abs(self.y-foe.y)>70 || Math.abs(foe.x-self.x)>680 || Math.abs(foe.x-self.x)<400) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!flat(floor,self.z)) return null;
  const wall=sign>0?floor.start:floor.end, far=sign>0?floor.end:floor.start;
  if (Math.abs(wall[0]-self.x)>160 || (far[0]-self.x)*sign<2620) return null;
  const support=(dx,h)=>surfaceBelow(map,self.x+sign*dx,self.y+h,self.z,30);
  const shelf=support(510,360);
  if (!flat(shelf,self.z) || shelf.start[1]-self.y<220 || shelf.start[1]-self.y>260 ||
      support(455,360)!==shelf || support(610,360)!==shelf || support(1110,360)!==floor) return null;
  return {floor:floor.lineId,shelf:shelf.lineId,y:self.y,sign,key:sign>0?'RIGHT':'LEFT'};
}

function blocked(self,foe) {
  return self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null ||
    self.buffControls?.dashBlock || self.buffControls?.inputBlock || self.hp<=0 || foe.hp<=0 ||
    self.state.startsWith('RSI_DAMAGE_') || self.manaBreak?.active || self.manaBreak?.pendingDown;
}

export function createLkRollShelf() {
  let route;
  function reset(){route=null;return null;}
  function start(self,foe,map,frame,previous) {
    if (self.professionId!=='LK' || foe.professionId!=='RF' || !foe.invincible ||
        !self.grounded || !foe.grounded || !isStandupRolling(foe) || !(foe.mp>=80) ||
        self.state!=='RSI_WAIT' || self.superArmor || self.canNotJumpTime>0 ||
        previous.length || blocked(self,foe)) return null;
    const path=crossing(self,foe,map);
    if (!path) return null;
    route={...path,origin:self.x,frame,last:frame};
    return [route.key];
  }
  function follow(self,foe,frame,previous) {
    if (!route) return null;
    const r=route, age=frame-r.frame;
    if (blocked(self,foe) || frame!==r.last+1 || age>172) return reset();
    r.last=frame;
    const out=r.key;
    if (age<4) {
      if (!self.grounded || self.lineId!==r.floor || !isStandupRolling(foe)) return reset();
      if (age===1) return [];
      if (age===2) return [out];
      if (self.state!=='RSI_DASH' || self.facing!==r.sign || self.canNotJumpTime>0) return reset();
      return [out,'UP'];
    }
    if (!r.second) {
      if (age>=36) return reset();
      if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [out] : reset();
      if (self.lineId!==r.shelf || self.state!=='RSI_DASH' || self.canNotJumpTime>0) return reset();
      r.second=frame;
      return [out,'UP'];
    }
    const since=frame-r.second;
    if (!r.landed && !self.grounded) {
      if (self.state!=='RSI_DASH_JUMP' || since>=60) return reset();
      return since<12 ? [out] : [];
    }
    if (self.grounded && self.lineId!==r.floor) return reset();
    r.landed=true;
    const gap=(self.x-foe.x)*r.sign;
    if (!(gap>0) || self.facing!==r.sign || self.canNotJumpTime>0) return reset();
    // A DOWN edge must be followed by UP even if we clear the safe
    // distance on that sample. Never dive through the lower deck.
    if (self.state==='RSI_DASH_JUMP' && previous.includes('DOWN')) return [out,'UP'];
    if ((self.x-r.origin)*r.sign>=2200) return reset();
    if (gap>=1150) {
      // Reversing during the dive carries the rebound back into Charged Bolt.
      // Keep the outward key only until the low jump starts rising again.
      const diving=self.state==='RSI_DASH_JUMP' && (self.vy<0 || self.y<=r.y);
      const pursuit=foe.grounded && foe.lineId===r.floor && foe.facing===r.sign &&
        foe.mp>=80 && !(foe.cooldowns?.[24032]>0) && foe.loadout?.some(s=>s?.skillId===24032);
      return diving && pursuit ? [out] : reset();
    }
    if (self.state==='RSI_DASH_JUMP') {
      if (self.vy>0 && self.y-r.y>70 && !previous.includes('UP')) return [out,'DOWN'];
      return [out];
    }
    if (self.state==='RSI_DASH' && gap>=820) return [out,'UP'];
    if (self.state==='RSI_WALK' && previous.includes(out)) return [];
    return ['RSI_DASH','RSI_DASH_JUMP_LANDING','RSI_WALK','RSI_WAIT'].includes(self.state) ? [out] : reset();
  }
  return {start,follow,reset};
}
