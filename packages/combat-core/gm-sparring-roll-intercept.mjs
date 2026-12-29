import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const span=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<6;

// The dash jump crosses a seam on a receding lane. The top platform
// needs room for both the landing and a short reversal before the lip.
function rise(self,foe,map) {
  if (self.state!=='RSI_DASH' || !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !foe.grounded || !foe.invincible || foe.state!=='RSI_DAMAGE_DOWN_FRONT' || foe.animationTime>.4 ||
      foe.facing!==self.facing || self.vx*self.facing<755 || self.canNotJumpTime>0 ||
      !(foe.awakening?.orbs>0) || foe.awakening.remaining>0) return null;
  const dir=self.facing,[front,rear]=dir>0?['end','start']:['start','end'];
  const low=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(low) || (self.x-foe.x)*dir<=0 || Math.abs(self.z-foe.z)<125 ||
      span(low[rear],[foe.x,foe.y,foe.z])>36) return null;
  const lip=low[front],room=span(lip,[self.x,self.y,self.z]);
  if (room<440 || room>465 || span(low.start,low.end)<660 || span(low.start,low.end)>785) return null;
  const top=map.lines.find(l=>flat(l) && l.start[1]-self.y>=230 && l.start[1]-self.y<=250 &&
    span(l[rear],lip)<8 && span(l.start,l.end)>=380 && span(l.start,l.end)<=490);
  if (!top) return null;
  const length=span(low.start,low.end);
  for(const distance of [60,180,320]) {
    const x=lip[0]+(lip[0]-low[rear][0])*distance/length,z=lip[2]+(lip[2]-low[rear][2])*distance/length;
    if (surfaceBelow(map,x,self.y+360,z,20)!==top) return null;
  }
  return {dir,low,top};
}

export function createGmRollIntercept() {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (!route && self.state!=='RSI_DASH') return null;
    if (!map?.lines || !exchange?.paid || exchange.groundFire || self.hp<=0 || foe.hp<=0 ||
        foe.professionId!=='RF' || foe.skillId!=null || foe.superArmor || self.superArmor ||
        self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!route) {
      const path=exchange.protected && !previous.includes('UP') && rise(self,foe,map);
      if (!path) return null;
      route={...path,map,start:tick,last:tick-1,target:foe.id};
    }
    const {dir,top,low}=route,age=tick-route.start;
    const away=dir>0?'RIGHT':'LEFT',toward=dir>0?'LEFT':'RIGHT';
    if (route.map!==map || tick!==route.last+1 || route.target!==foe.id || age>125) return reset();
    route.last=tick;
    if (!route.landed) {
      // Brake for two samples and buffer jump before touching down.
      if (!age) return [away,'UP'];
      if (!self.grounded && self.state==='RSI_DASH_JUMP' && self.facing===dir) {
        if (age===3 || age===4) return ['DOWN'];
        if (age===5) return [away,'UP'];
        return self.vy< -800 && age>10?[]:[away];
      }
      if (!self.grounded || self.lineId!==top.lineId) return reset();
      route.landed=true;
    }
    if (!self.grounded || self.lineId!==top.lineId || (self.x-foe.x)*dir<=0 ||
        (foe.lineId??foe.lastTouchLineId)!==low.lineId && (foe.grounded || foe.lastTouchLineId!==top.lineId)) return reset();
    if (!route.turn) {
      if (!foe.grounded || !foe.invincible) return reset();
      if (foe.state==='RSI_DAMAGE_DOWN_FRONT') return [];
      if (!isStandupRolling(foe) || foe.facing!==dir) return reset();
      const time=foe.animationTime;
      if (time<.88) return time<.05 || time>.49 ? [] : [time<.27?toward:away];
      route.turn=tick;
    }
    const returning=tick-route.turn;
    if (returning>21) return reset();
    if (returning===1) return [];
    // The blade reaches the rising target after the wake protection
    // ends. Withdraw the attack if Raven jumps away or stays below.
    if (!foe.grounded) {
      if (foe.state!=='RSI_JUMP_UP' || foe.vx*dir<300 || foe.vy<650) return reset();
      if (foe.y-self.y>=30) {
        const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
        reset();
        return self.state==='RSI_DASH' && self.facing===-dir && self.canNotAttackTime<=0 &&
          !self.buffControls?.attackBlock && !previous.includes('X') && foe.y-self.y<75 &&
          gap>=55 && gap<=240 ? ['X'] : null;
      }
    } else if (returning>7) return reset();
    return [toward];
  }
  return {keys,reset};
}
