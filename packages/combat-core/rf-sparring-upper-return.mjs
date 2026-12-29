import {normalFloor,surfaceBelow,joinedFloor} from './sparring-lane-navigation.mjs';

const lift='RSI_COMBO_ZZXX';
const slash='RSI_JUMP_COMBO_Z';
const hit=(events,a,b,state)=>events.some(e=>e.type==='hit' && e.actorId===a.id &&
  e.targetId===b.id && e.origin?.state===state && !e.guarded && !e.countered && e.amount>0);

function route(self,foe,map) {
  const dir=self.facing,roomTo=(x,y)=>(x-y)*dir;
  const gap=roomTo(foe.x,self.x),rise=foe.y-self.y;
  if (!self.grounded || foe.grounded || foe.state!=='RSI_DAMAGE_AIR_UP' ||
      self.lineId==null || gap<140 || gap>195 ||
      rise< -5 || rise>35 || foe.vx*dir<860 || foe.vx*dir>970 || foe.vy<1700 || foe.vy>1770 ||
      self.vx*dir<480 || self.vx*dir>580 || !map?.lines) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<5 &&
    Math.abs(l.start[2]-self.z)<10 && Math.abs(l.end[2]-self.z)<10;
  if (!flat(floor) || joinedFloor(map,floor,dir))return null;
  const lip=floor[dir>0?'end':'start'][0],room=roomTo(lip,self.x);
  if (room<25 || room>110) return null;
  const at=(distance,y)=>surfaceBelow(map,lip+dir*distance,y,self.z,20);
  const lower=at(40,self.y),upper=at(240,self.y+275);
  // The launch outlasts the footing. A normal jump from the step
  // below can graze the victim but cannot put RF on the landing deck.
  if (!flat(lower) || lower.lineId!==foe.lastTouchLineId || !flat(upper) || Math.abs(self.y-lower.start[1]-240)>5 ||
      Math.abs(upper.start[1]-self.y-240)>5 || at(5,self.y)!==lower || at(100,self.y)!==lower ||
      at(135,self.y+275)!==upper || at(405,self.y+275)!==upper) return null;
  return {dir,lower:lower.lineId,upper:upper.lineId,y:upper.start[1],target:foe.id,map};
}

// Fall straight down, dash twice on landing and turn out of the dash
// jump while it still has enough vertical speed to clear two steps.
// Slash on the rise. Only accelerate the descent above the new floor.
export function createUpperReturn() {
  let path;
  const reset=()=>{path=null;return null;};
  function keys(self,foe,map,tick,events,previous) {
    if (!path && self.state!==lift)return null;
    if (self.hp<=0 || foe.hp<=0 || self.hitStop || self.worldStop || self.inputLock ||
        self.skillId!=null || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock || foe.professionId!=='LK' ||
        foe.skillId!=null || foe.grounded || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        foe.knockdown?.activated || foe.manaBreak?.pendingDown || foe.manaBreak?.active ||
        foe.worldStop || foe.hitStop || Math.abs(self.z-foe.z)>20) return reset();
    if (!path) {
      if (!hit(events,self,foe,lift))return null;
      path=route(self,foe,map);
      if (!path)return null;
      path.start=tick;
      path.last=tick-1;
    }
    const p=path,age=tick-p.start,gap=(foe.x-self.x)*p.dir;
    const forward=p.dir>0?'RIGHT':'LEFT',back=p.dir>0?'LEFT':'RIGHT';
    if (age>58 || tick!==p.last+1 || map!==p.map || foe.id!==p.target || gap<0 || gap>275 ||
        !/^RSI_DAMAGE_AIR_(UP|FALL|SMALL)$/.test(foe.state))return reset();
    p.last=tick;
    if (p.landing==null) {
      if (age>21)return reset();
      if (self.state===lift)return [];
      if (self.state==='RSI_JUMP_DOWN' && !self.grounded) {
        p.drop??=tick;
        return tick-p.drop<8?['DOWN']:[];
      }
      if (!self.grounded || self.lineId!==p.lower || self.state!=='RSI_JUMP_LANDING' ||
          gap<195 || gap>260 || self.canNotJumpTime>0 || previous.includes(forward))return reset();
      p.landing=tick;
    }
    const elapsed=tick-p.landing;
    if (elapsed<4) {
      if (!self.grounded || self.lineId!==p.lower)return reset();
      if (elapsed===3)return self.state==='RSI_DASH'?[forward,'UP']:reset();
      return elapsed===1?[]:[forward];
    }
    if (self.grounded) {
      const jab=p.hit && self.lineId===p.upper && self.state==='RSI_JUMP_LANDING' &&
        gap<=145 && foe.y-self.y<=200 && !self.canNotAttackTime && !previous.includes('Z');
      reset();
      return jab?['Z']:null;
    }
    if (self.state==='RSI_DASH_JUMP' && elapsed<=8 && self.vy>0)
      return elapsed===8?[back]:[forward];
    if (self.state==='RSI_JUMP_UP' && elapsed<=14 && self.vy>0) {
      if (elapsed<12)return [forward];
      if (elapsed<14)return [];
      return gap<=165 && !self.canNotAttackTime && !previous.includes('Z')?['Z']:reset();
    }
    if (self.state!==slash)return reset();
    if (hit(events,self,foe,slash))p.hit=true;
    if (!p.hit && elapsed>24)return reset();
    return p.hit && self.y>=p.y?['DOWN']:[];
  }
  return {keys,reset};
}
