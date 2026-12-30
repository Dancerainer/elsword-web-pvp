import {normalFloor,joinedFloor} from './sparring-lane-navigation.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

const running=p=>['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING'].includes(p.state);
const forward=dir=>dir>0?'RIGHT':'LEFT';
const length=l=>Math.hypot(l.end[0]-l.start[0],l.end[2]-l.start[2]);

// Find a level intermediate step where the two depth lanes converge.
// Both jumps need room on the far side and the same horizontal tangent.
// The last jump must land on the connected path back to the opponent.
function viaStep(self,foe,map) {
  for (const dir of [-1,1]) {
    const upper=retreatArc(map,foe,dir),lower=retreatArc(map,self,dir,.48);
    if (!upper || !lower || upper.reach>1200) continue;
    const top=[...upper.lines].at(-1),rim=dir>0?'end':'start',entry=dir>0?'start':'end';
    const [x,y,z]=top[rim];
    if ((x-self.x)*dir<320 || (x-self.x)*dir>900 || length(top)<320 ||
        Math.abs(top.start[1]-top.end[1])>10 || joinedFloor(map,top,dir)) continue;
    const base=[...lower.lines].find(l=>l[rim][0]===x && l[rim][2]===z);
    if (!base || length(base)<480 || Math.abs(base.start[1]-base.end[1])>12) continue;
    const mid=map.lines.find(l=>normalFloor(l) && l[entry][0]===x && l[entry][2]===z &&
      y-l[entry][1]>=215 && y-l[entry][1]<=265 && l[entry][1]-base[rim][1]>=300 &&
      l[entry][1]-base[rim][1]<=345 && Math.abs(l.start[1]-l.end[1])<10 &&
      length(l)>=315 && length(l)<=495);
    if (!mid) continue;
    const slope=l=>(l.end[2]-l.start[2])/(l.end[0]-l.start[0]);
    const tangent=slope(base);
    if (Math.abs(tangent)>.99 && Math.abs(tangent)<1.35 &&
        Math.abs(slope(mid)-tangent)<.04 && Math.abs(slope(top)-tangent)<.04)
      return {dir,x,mid,base,upper:upper.lines,lower:lower.lines};
  }
  return null;
}

export function createLakeAscent() {
  let watch,plan;
  function reset(){watch=plan=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop || self.worldStop || self.inputLock || foe.hitStop || foe.worldStop ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.invincible || foe.superArmor ||
        !foe.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) ||
        (!plan && held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k)))) return reset();
    if (!watch || tick!==watch.last+1 || watch.target!==foe.id || watch.line!==foe.lineId ||
        Math.abs(foe.x-watch.x)>32) {
      reset();
      if (foe.y-self.y<160 || Math.abs(foe.x-self.x)>255 || Math.abs(foe.z-self.z)<150) return null;
      watch={start:tick,x:foe.x,line:foe.lineId,target:foe.id};
    }
    watch.last=tick;
    if (!plan) {
      if (tick-watch.start<45 || !self.grounded || !running(self)) return null;
      if (foe.y-self.y<470 || Math.abs(foe.x-self.x)>225 || Math.abs(foe.z-self.z)<150) return reset();
      const path=viaStep(self,foe,map);
      if (!path) return reset();
      plan={...path,start:tick};
    }
    const p=plan;
    if (tick-p.start>165) return reset();
    if (!self.grounded) {
      if (p.jump==null || tick-p.jump>43 ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state)) return reset();
      return [forward(p.back?-p.dir:p.dir)];
    }
    if (!running(self)) return reset();
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    // Once on the upper lane, hand control back within reach. A
    // summon from the intermediate step leaves the approach exposed.
    if (p.upper.has(floor)) {
      const reach=(self.x-foe.x)*p.dir;
      if (reach<60 || self.facing!==-p.dir || self.state!=='RSI_DASH') return reset();
      if (reach<=235 && Math.abs(foe.z-self.z)<70 && Math.abs(foe.y-self.y)<40 &&
          !self.canNotAttackTime && !self.buffControls?.attackBlock && !previous.includes('Z')) {
        reset();
        return ['Z'];
      }
      return [forward(-p.dir)];
    }
    if (floor===p.mid) {
      if (!p.back) {p.back=true;p.jump=null;}
    } else if (p.back || !p.lower.has(floor)) return reset();
    const dir=p.back?-p.dir:p.dir,key=forward(dir),gap=(p.x-self.x)*dir;
    if (p.jump!=null) return reset();
    if (self.state!=='RSI_DASH' || self.facing!==dir || self.vx*dir<=0) return previous.includes(key)?[]:[key];
    if (p.back || (floor===p.base && gap<=170)) {
      if (gap<25 || gap>195 || self.canNotJumpTime>0 || previous.includes('UP')) return reset();
      p.jump=tick;
      return [key,'UP'];
    }
    return [key];
  }
  return {keys,reset};
}
