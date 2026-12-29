import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const level=line=>line && normalFloor(line) && Math.abs(line.start[1]-line.end[1])<8;
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);

// Look for an open run along the upper lane and a landing above the
// spill. A floor directly beneath the other player may be on a bend.
function crossing(self,foe,map) {
  if (!self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime>0 ||
      foe.state!=='RSI_DAMAGE_AIR_FALL' || foe.grounded || foe.vy>=0 ||
      !foe.awakening?.orbs || foe.awakening.remaining>0 || self.facing!==foe.facing ||
      self.vx*self.facing<750 || self.y-foe.y<35 || self.y-foe.y>65 ||
      Math.abs(self.z-foe.z)<90) return null;
  const dir=self.facing,edge=dir>0?'start':'end',far=dir>0?'end':'start';
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const low=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (!level(floor) || !level(low) || Math.abs(self.y-low.start[1]-240)>12 ||
      gap(floor[edge],low[far])>8 || gap(low[far],[foe.x,0,foe.z])>35) return null;
  const lip=floor[edge],run=(self.x-lip[0])*dir;
  if (run<100 || run>145 || Math.abs(floor.start[2]-floor.end[2])<180) return null;
  const top=map.lines.find(l=>level(l) && Math.abs(l.start[1]-self.y-240)<12 &&
    gap(l[far],lip)<8 && gap(l.start,l.end)>380);
  if (!top) return null;
  // The fast cut needs a continuous floor for the first landing.
  let lane=floor;
  for (let i=0;i<12 && (lane[far][0]-self.x)*dir<530;i++) {
    lane=joinedFloor(map,lane,dir);
    if (!lane || Math.abs(lane[edge][1]-self.y)>60) return null;
  }
  if ((lane[far][0]-self.x)*dir<530) return null;
  return {dir,lip,top,low};
}

export function createGmBendRetreat() {
  let flight;
  function reset(){flight=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (!flight && self.state!=='RSI_DASH') return null;
    if (!exchange?.paid || exchange.groundFire || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        foe.professionId!=='RF' || foe.skillId!=null || foe.superArmor ||
        self.skillId!=null || self.hitStop || self.worldStop || self.inputLock || self.superArmor ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.downBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.knockdown?.activated || held.some(k=>!['LEFT','RIGHT','UP','DOWN','Z'].includes(k))) return reset();
    if (!flight) {
      const path=crossing(self,foe,map);
      if (!path || !previous.includes(path.dir>0?'RIGHT':'LEFT')) return null;
      flight={...path,start:tick,last:tick-1,id:foe.id,map};
    }
    const p=flight,n=tick-p.start;
    if (foe.id!==p.id || map!==p.map || p.last+1!==tick || n>110 ||
        !(foe.state==='RSI_DAMAGE_AIR_FALL' || foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' ||
          isStandupRolling(foe) && foe.invincible) ||
        foe.grounded && foe.lineId!==p.low.lineId) return reset();
    p.last=tick;
    const back=p.dir>0?'RIGHT':'LEFT',across=p.dir>0?'LEFT':'RIGHT';
    const room=(self.x-p.lip[0])*p.dir;
    if (!p.turn && room>=510 && self.y>p.lip[1]+285) p.turn=tick;
    if (!p.turn && n>27) return reset();
    const phase=p.turn?tick-p.turn:n;
    // Two direction taps, a short jump and an immediate jump after
    // two down samples. Reverse above the bend for the second hop.
    if (!p.turn || phase<=8) {
      const key=p.turn?across:back;
      if (phase===1) return [];
      if (phase===3 || phase===8) return [key,'UP'];
      if (phase===6 || phase===7) return ['DOWN'];
      return [key];
    }
    if (!self.grounded) {
      if (p.landed || phase>46) return reset();
      return room>205?[across]:[];
    }
    if (self.lineId!==p.top.lineId) return reset();
    p.landed=true;
    if (self.state==='RSI_DASH_JUMP_LANDING') return [];
    if (!['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
    // Show a short walk on the upper shelf, reverse to the inside
    // edge, and return to live pursuit as soon as the floor ends.
    if (-room>=47) p.reverse=true;
    return [p.reverse?back:across];
  }
  return {keys,reset};
}

// A long bend can hide a shelf above the connecting ramp. Check the
// actual links and depth so the first hop lands before the drop.
function returnLane(self,foe,map) {
  const dir=-self.facing, near=dir>0?'start':'end',far=dir>0?'end':'start';
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!level(floor) || (floor[far][0]-self.x)*dir<180 || (floor[near][0]-self.x)*dir< -110) return null;
  const ramp=joinedFloor(map,floor,dir);
  if (!ramp || (ramp[near][1]-ramp[far][1])<80 || joinedFloor(map,ramp,dir)?.lineId!==foe.lineId)
    return null;
  const shelf=map.lines.find(l=>level(l) && Math.abs(l.start[1]-self.y-240)<12 &&
    gap(l[near],ramp[near])<10 && gap(l[far],ramp[far])<10);
  if (shelf && (shelf[near][0]-self.x)*dir<240)
    return {dir,shelf,base:floor,low:foe.lineId};
  return null;
}

export function createGmBendReturn() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,map,tick,previous,held,advantage) {
    if (!route && (!advantage?.paid || held.length || self.state!=='RSI_WALK' ||
        !self.grounded || self.vx*self.facing<740 || !map?.lines ||
        foe.professionId!=='RF' || foe.state!=='RSI_WALK' || !foe.grounded ||
        !foe.invincible || foe.facing!==self.facing || !foe.awakening?.remaining ||
        foe.mp>=foe.manaBreak.minimumCharge || Math.abs(self.z-foe.z)<620 ||
        !previous.includes(self.facing>0?'LEFT':'RIGHT'))) return null;
    if (!route) {
      const lane=returnLane(self,foe,map);
      if (!lane) return null;
      route={...lane,map,id:foe.id,last:tick-1,start:tick};
    }
    const p=route,n=tick-p.start,dir=p.dir,forward=dir>0?'RIGHT':'LEFT';
    const range=(foe.x-self.x)*dir;
    if (p.map!==map || p.id!==foe.id || p.last+1!==tick || n>46 || self.hp<=0 || foe.hp<=0 ||
        self.inputLock || self.hitStop || self.worldStop || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.state.startsWith('RSI_DAMAGE_') || foe.skillId!=null || foe.superArmor ||
        foe.vx*dir> -300 || range<25 || range>870 ||
        !(foe.state==='RSI_WALK' && foe.lineId===p.low ||
          foe.state==='RSI_JUMP_UP' && foe.vy>0)) return reset();
    p.last=tick;
    // Finish the turn, then buffer the second jump during the fast fall.
    if (n===0) return [];
    if (n===1) return [forward];
    if (self.facing!==dir) return reset();
    if (n===2) return self.state==='RSI_DASH'?[forward,'UP']:reset();
    if (p.catchJump) {
      if (self.state!=='RSI_DASH_JUMP' || foe.invincible || foe.forceInvincible>0 ||
          foe.state!=='RSI_JUMP_UP' || self.y-foe.y>150) return reset();
      if (range>105) return [forward];
      reset();
      if (!self.canNotAttackTime && !self.buffControls?.attackBlock && Math.abs(self.z-foe.z)<125 &&
          !previous.includes('Z')) return ['Z'];
      return null;
    }
    if (!self.grounded) {
      if (p.landed || self.state!=='RSI_DASH_JUMP' || n>27) return reset();
      if (!p.rebound && self.y-p.base.start[1]>100) {
        if (self.vy>=0) return ['DOWN'];
        p.rebound=true;
        return [forward,'UP'];
      }
      const room=(self.x-p.shelf[dir>0?'start':'end'][0])*dir;
      return p.rebound && room>20 && self.y>=p.shelf.start[1]+15?['DOWN']:[forward];
    }
    if (self.lineId!==p.shelf.lineId || foe.invincible || foe.forceInvincible>0) return reset();
    p.landed=true;
    if (foe.state==='RSI_JUMP_UP' && range<=165 && self.y-foe.y<105 &&
        self.state==='RSI_DASH' && !self.canNotJumpTime) {
      p.catchJump=true;
      return [forward,'UP'];
    }
    if ((p.shelf[dir>0?'end':'start'][0]-self.x)*dir<18) return reset();
    return [forward];
  }
  return {keys,reset};
}
