import {knightArmorRemaining} from './sparring-armor-standoff.mjs';
import {lineType} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const value=v=>v?.symbol ?? v?.$symbol ?? v;
const flat=(line,z)=>Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<=25;
const disabled=v=>[0,false,'FALSE'].includes(value(v));

// After vaulting the pursuer, only drop if a live relative spring covers
// the fall and the rebound has a wide catch shelf on the far side.
export function rearSpring(map,deck,x,z,sign) {
  if (!normalFloor(deck) || !flat(deck,z) || disabled(deck.nativeFields?.CAN_DOWN ?? deck.CAN_DOWN)) return null;
  const y=deck.start[1], end=sign>0?'end':'start', back=sign>0?'start':'end';
  const spring=map.lines.find(line=>{
    const raw=line.nativeFields;
    return [4,'LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(line)) &&
      !disabled(raw?.ENABLE ?? line.ENABLE) && flat(line,z) &&
      [0,'LDO_NONE','LINEMAP_DIRECTION_OPTION.LDO_NONE'].includes(value(raw?.LINEMAP_DIRECTION_OPTION)) &&
      raw.JUMP_SPEED_Y>=3700 && raw.JUMP_SPEED_Y<=4000 && raw.JUMP_SPEED_X>=1400 && raw.JUMP_SPEED_X<=1600 &&
      y-line.start[1]>=1000 && y-line.start[1]<=1120 &&
      (x-line[back][0])*sign>100 && (line[end][0]-x)*sign>=1100;
  });
  if (!spring) return null;
  const shelf=map.lines.find(l=>normalFloor(l) && flat(l,z) &&
    Math.abs(l[back][0]-spring[end][0])<=10 && (l[end][0]-l[back][0])*sign>=740 &&
    (l[back][0]-x)*sign<=1750 && (l[end][0]-x)*sign>=2200 &&
    y-l.start[1]>=200 && y-l.start[1]<=280);
  if (!shelf) return null;
  // A short hazard between the start and the predicted landing is enough
  // to invalidate a drop. Check the entire corridor, including depth.
  if (map.lines.some(l=>l!==deck && l!==spring && !disabled(l.nativeFields?.ENABLE ?? l.ENABLE) &&
      Math.max(l.start[0]*sign,l.end[0]*sign)>=x*sign && Math.min(l.start[0]*sign,l.end[0]*sign)<=x*sign+1050 &&
      Math.max(l.start[1],l.end[1])>=spring.start[1] && Math.min(l.start[1],l.end[1])<=y &&
      Math.max(l.start[2],l.end[2])>=z-35 && Math.min(l.start[2],l.end[2])<=z+35)) return null;
  return spring;
}

// Estimate the landing interval for a walking jump. During Shadow Step
// the takeoff point still moves by the rest of the forward slide.
export function canClimbPastChase(self,map,remaining=0) {
  const at=d=>surfaceBelow(map,self.x+self.facing*(remaining+d),self.y+380,self.z);
  const top=at(350);
  return normalFloor(top) && flat(top,self.z) && top.start[1]-self.y>=240 && top.start[1]-self.y<=325 &&
    at(280)===top && at(430)===top;
}

export function createRfRearEscape() {
  let run,last;
  function reset(){run=null;return null;}
  function keys(self,foe,map,frame,previous,stepCooling) {
    if (frame!==last+1) reset();
    last=frame;
    const time=knightArmorRemaining(foe);
    if (!map?.lines || !foe.superArmor || foe.professionId!=='LK' || !(time>0) ||
        self.skillId!=null || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.hp<=0 || foe.hp<=0) return reset();
    if (!run) {
      const away=self.facing,gap=(self.x-foe.x)*away;
      if (!stepCooling || self.state!=='RSI_WALK' || !self.grounded || self.canNotJumpTime>0 ||
          previous.includes('UP') || self.invincible || self.forceInvincible>0 ||
          foe.state!=='RSI_DASH_COMBO_Z' || foe.facing!==away || foe.animationTime>.05 ||
          self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.z-foe.z)>25 ||
          gap<215 || gap>400 || Math.abs(self.y-foe.y)>20) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(deck) || !flat(deck,self.z)) return null;
      const room=dir=>(deck[dir>0?'end':'start'][0]-self.x)*dir;
      const cross=time>1.6 && room(-away)>2000 &&
        surfaceBelow(map,self.x-away*460,self.y+420,self.z)===deck &&
        rearSpring(map,deck,self.x-away*490,self.z,-away);
      if (!cross && room(away)<630 && !canClimbPastChase(self,map)) return null;
      const sign=cross?-away:away;
      run={map,deck,sign,cross,start:frame,phase:'jump'};
      return [key(sign),'UP'];
    }
    const {sign,deck,cross}=run,dir=key(sign);
    if (run.map!==map || frame-run.start>105 || !normalFloor(deck) || !map.lines.includes(deck)) return reset();
    if (run.phase==='jump') {
      if (cross && self.state==='RSI_JUMP_DOWN' && self.y-deck.start[1]<110) return [];
      if (['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return [dir];
      if (!cross || !self.grounded || self.lineId!==deck.lineId || (self.x-foe.x)*sign<380) return reset();
      run.phase='restart';
    }
    if (run.phase==='restart') {
      const gap=(self.x-foe.x)*sign;
      if (!self.grounded || self.lineId!==deck.lineId || gap<360 || frame-run.start>70) return reset();
      // Leave the landing cancel and ground double tap to the regular retreat.
      if (self.state!=='RSI_DASH' || self.vx*sign<600 || self.animationTime<.01) return null;
      if (foe.state!=='RSI_DASH_JUMP' || foe.vx*sign<500 || gap>560 ||
          rearSpring(map,deck,self.x,self.z,sign)!==cross || previous.includes('DOWN')) return reset();
      run.phase='drop';
      return [dir,'DOWN'];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.lastTouchLineId!==cross.lineId ||
        !map.lines.includes(cross) || disabled(cross.nativeFields?.ENABLE ?? cross.ENABLE) ||
        self.y<cross.start[1]+200) return reset();
    if (previous.includes('DOWN')) return [dir,'UP'];
    if (run.phase==='drop' && self.vy<-650 && deck.start[1]-self.y>75) {
      run.phase='dive';
      return [dir,'DOWN'];
    }
    return [dir];
  }
  return {keys,reset};
}
