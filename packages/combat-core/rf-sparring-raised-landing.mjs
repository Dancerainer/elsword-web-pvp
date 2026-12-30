import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const lift='RSI_COMBO_ZZXX',spike='RSI_JUMP_COMBO_X';
const landed=(events,self,foe,state)=>events.some(e=>e.type==='hit' && e.actorId===self.id &&
  e.targetId===foe.id && e.origin?.state===state && e.amount>0 && !e.guarded && !e.countered);

// A quick 82X can plant GM on the higher floor with RF underneath.
// On the near approach let RF reach the shelf before accelerating down.
// Farther back, wait until GM has fallen below spike carry height so
// both fighters return to the original floor.
function landing(self,foe,map) {
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (!self.grounded || self.lineId==null || foe.lastTouchLineId!==self.lineId ||
      foe.grounded || foe.state!=='RSI_DAMAGE_AIR_UP' || Math.abs(foe.y-self.y)>8 ||
      gap<110 || gap>135 || foe.vx*dir<900 || foe.vx*dir>970 || foe.vy<1750 || foe.vy>1850 ||
      self.vx*dir<485 || self.vx*dir>575 || !map?.lines) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<5 &&
    Math.abs(l.start[2]-self.z)<12 && Math.abs(l.end[2]-self.z)<12;
  if (!flat(floor)) return null;
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y+310,self.z,20);
  const shelf=at(465);
  if (!flat(shelf) || Math.abs(shelf.start[1]-self.y-240)>10 || at(600)!==shelf) return null;
  const edge=shelf[dir>0?'start':'end'][0],distance=(edge-self.x)*dir;
  if (distance<260 || distance>430 || (distance>315 && distance<340) ||
      at(distance-10)!==floor || at(distance+10)!==shelf) return null;
  return {dir,target:foe.id,map,base:floor.lineId,upper:shelf.lineId,
    rise:shelf.start[1],climb:distance<=315};
}

export function createRaisedLanding() {
  let path;
  function reset() { path=null; return null; }
  function keys(self,foe,map,tick,events,previous) {
    if (!path && self.state!==lift) return null;
    if (foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop || foe.hitStop || self.worldStop || foe.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>20) return reset();
    if (!path) {
      if (!landed(events,self,foe,lift)) return null;
      path=landing(self,foe,map);
      if (!path) return null;
      path.start=tick;
      path.last=tick-1;
    }
    const p=path,age=tick-p.start,forward=p.dir>0?'RIGHT':'LEFT';
    const gap=(foe.x-self.x)*p.dir;
    if (p.target!==foe.id || p.map!==map || tick!==p.last+1 || age>60 || gap<15 || gap>155 ||
        self.facing!==p.dir || !/^RSI_DAMAGE_AIR_(UP|FALL|DOWN)$/.test(foe.state)) return reset();
    p.last=tick;
    if (self.state===lift && age<=9 && self.lineId===p.base) {
      if (age===8) return self.canNotJumpTime>0 || previous.includes('UP') ? reset() : ['UP'];
      return age===9 ? ['DOWN'] : [];
    }
    if (self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN') {
      const ready=p.climb ? self.y>=p.rise-20 && self.vy>0 : self.vy<0 && foe.vy<0;
      if (!ready) return [forward];
      if (previous.includes('X') || self.canNotAttackTime>0 || gap>120) return reset();
      p.slash=tick;
      return [forward,'X'];
    }
    if (self.state===spike && p.slash!=null) {
      if (landed(events,self,foe,spike)) p.hit=true;
      if (!p.hit && tick-p.slash>14) return reset();
      return tick-p.slash>=(p.climb?6:4) ? [forward,'DOWN'] : [forward];
    }
    const jab=p.hit && self.state==='RSI_JUMP_LANDING' && self.grounded &&
      self.lineId===(p.climb?p.upper:p.base) && !previous.includes('Z') && !self.canNotAttackTime &&
      foe.state==='RSI_DAMAGE_AIR_DOWN' && foe.y-self.y<200;
    reset();
    return jab ? [forward,'Z'] : null;
  }
  return {keys,reset};
}
