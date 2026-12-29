import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {canThreatenMortalBlow} from './sparring-disengage.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

const flat=(l,z)=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<8 &&
  Math.max(Math.abs(z-l.start[2]),Math.abs(z-l.end[2]))<25;
const key=dir=>dir>0?'RIGHT':'LEFT';

// A short outer shelf has no escape behind Raven. Check both the higher
// crossing and the connected lane below it before leaving the ground.
function exitPlan(self,foe,map) {
  if (self.state!=='RSI_WAIT' || !self.grounded || Math.abs(self.vx)>5 || self.canNotJumpTime>0 ||
      self.lineId==null || !foe.grounded || foe.lineId!==self.lineId || Math.abs(self.y-foe.y)>8 ||
      Math.abs(self.z-foe.z)>25 || foe.state!=='ESSI_DESTRUCTION_RAGE' || Math.abs(foe.vx)>30 ||
      foe.animationTime<.88 || foe.destructionRageRemaining<2 || self.facing===foe.facing) return null;
  const dir=foe.facing, gap=(foe.x-self.x)*dir;
  // A closer knight can freeze the takeoff and reach the apex with X.
  if (gap<335) return null;
  const base=map.lines.find(l=>l.lineId===self.lineId);
  const [near,far]=dir>0?['start','end']:['end','start'];
  if (!flat(base,self.z) || base.beforeLine!==-1 || base.nextLine!==-1 ||
      surfaceBelow(map,self.x,self.y+20,self.z,25)!==base) return null;
  const back=(self.x-base[near][0])*dir;
  if (back<85 || back>130 || (base[far][0]-foe.x)*dir<0) return null;
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y+365,self.z,25);
  const top=at(380);
  if (!flat(top,self.z) || top.start[1]-self.y<225 || top.start[1]-self.y>250 ||
      at(345)!==top || at(675)!==top || at(0)!==base ||
      Math.abs(top[near][0]-base[far][0])>65 || (top[far][0]-self.x)*dir>865) return null;
  // The second dash jump lands about 900 units past the first touchdown.
  const landing=at(1280);
  if (!normalFloor(landing) || top.start[1]-landing.start[1]<285 ||
      top.start[1]-landing.start[1]>510) return null;
  const arc=retreatArc(map,{x:self.x+dir*1280,z:self.z,lineId:landing.lineId},dir);
  if (!arc || arc.reach<1200 || !arc.lines.has(at(1370))) return null;
  // A screen stop can force an earlier landing below the high shelf.
  const low=surfaceBelow(map,self.x+dir*630,self.y+35,self.z,25);
  if (!normalFloor(low) || self.y-low.start[1]<150 || self.y-low.start[1]>260) return null;
  const fallback=retreatArc(map,{x:self.x+dir*630,z:self.z,lineId:low.lineId},dir);
  if (!fallback?.lines.has(landing)) return null;
  return {dir,top,map,lane:fallback.lines};
}

// Take off vertically. Re-tap toward the higher shelf once Raven is
// above the incoming blade, then jump from the running landing.
export function createRfRageExit(){
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick,previous,held,shadow){
    // Resume the run once Shadow Step has actually cleared the stop.
    if (route?.step) {
      if (route.map!==map || tick-route.start>155 || !foe.superArmor || self.hp<=0) return reset();
      if (self.state==='RSI_SI_A_RF_SHADOW_STEP' || self.worldStop>0) return null;
      if (self.state!=='RSI_JUMP_DOWN' || self.facing!==route.dir) return reset();
      route.leap=true;
      route.step=false;
      route.last=tick-1;
      route.fall=tick;
    }
    if (!map?.lines || foe.professionId!=='LK' || !foe.superArmor || !(foe.destructionRageRemaining>0) ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.superArmor ||
        self.invincible || self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE_') ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!route){
      if (held.length || previous.length || foe.skillId!=null || !canThreatenMortalBlow(foe)) return null;
      const path=exitPlan(self,foe,map);
      if (!path || !shadow?.()) return null;
      route={...path,start:tick,last:tick};
      return ['UP'];
    }
    const r=route,go=key(r.dir);
    if (r.map!==map || tick!==r.last+1 || tick-r.start>265) return reset();
    r.last=tick;
    // Keep the defensive option on the far shelf while yielding movement.
    if (r.cover) {
      if (tick-r.cover>45 || self.facing!==r.dir || (self.x-foe.x)*r.dir<300 ||
          (self.lineId??self.lastTouchLineId)!==r.coverLine) return reset();
      if (foe.skillId!==21034) return null;
      const move=self.state==='RSI_JUMP_UP' && self.vy>0 && foe.facing===r.dir && shadow?.();
      reset();
      return move && !previous.includes(move)?[move]:null;
    }
    if (!r.leap && !self.grounded && self.state==='RSI_JUMP_UP' &&
        (foe.skillId===21034 || foe.state==='RSI_HYPER_MODE') && self.y<r.top.start[1] &&
        self.facing===r.dir && foe.facing===-r.dir && (foe.x-self.x)*r.dir>0) {
      const move=shadow?.();
      if (!move || previous.includes(move)) return reset();
      r.step=true;
      return [go,move];
    }
    if (foe.skillId!=null) return reset();
    if (!r.leap) {
      if (self.grounded) {
        if (self.lineId!==r.top.lineId || self.state!=='RSI_DASH' || self.canNotJumpTime>0 ||
            (self.x-foe.x)*r.dir<125 || previous.includes('UP')) return reset();
        r.leap=true;
        return [go,'UP'];
      }
      if (!['RSI_JUMP_UP','RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state) ||
          tick-r.start>45) return reset();
      if (!r.released && self.state==='RSI_JUMP_UP' && self.y>=r.top.start[1]+45 &&
          self.vy>450 && previous.includes(go)) {
        r.released=true;
        return [];
      }
      return [go];
    }
    if ((self.x-foe.x)*r.dir<115) return reset();
    if (r.fall!=null && tick-r.fall<3 && self.state==='RSI_JUMP_DOWN') return tick-r.fall===1?[]:[go];
    if (!self.grounded) return self.state==='RSI_DASH_JUMP'?[go]:reset();
    if (self.state!=='RSI_DASH' || ![...r.lane].some(l=>l.lineId===self.lineId)) return reset();
    const arc=retreatArc(map,self,r.dir);
    // On the downhill run, jump over the last incline after spending the step.
    if (r.fall && !r.jumped && self.canNotJumpTime<=0 && !previous.includes('UP') && arc?.reach>940) {
      const [line]=arc.lines;
      if ((line.end[1]-line.start[1])*r.dir<-100) {
        r.jumped=true;
        return [go,'UP'];
      }
    }
    if (arc?.reach>260) return [go];
    if (!r.fall && arc && canThreatenMortalBlow(foe)) {
      r.cover=tick;
      r.coverLine=self.lineId;
      return null;
    }
    return reset();
  }
  return {keys,reset};
}
