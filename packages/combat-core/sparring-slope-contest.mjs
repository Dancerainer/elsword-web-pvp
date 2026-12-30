import {protection,retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow,clearDropDeck} from './sparring-lane-navigation.mjs';

const direction=dir=>dir>0?'RIGHT':'LEFT';
const ready=p=>['RSI_WAIT','ESSI_SWORD_WAIT','RSI_DASH','RSI_WALK','RSI_DASH_END'].includes(p.state);
const unsafeTrade=p=>!p.superArmor || p.invincible || p.forceInvincible>0 || p.skillId!=null ||
  p.worldStop || p.hitStop || p.inputLock || p.hp<=0 || p.manaBreak?.pendingDown || p.knockdown?.activated;

// A short ramp and its two flats can be a single running lane. Check
// each actual link. Never rush across a second deck or a bend into depth.
function choose(self,foe,map) {
  if (!(ready(foe) || foe.state==='RSI_COMBO_Z') || !foe.grounded || !self.grounded || self.lineId==null ||
      self.canNotAttackTime>0 || Math.abs(self.z-foe.z)>20 ||
      Math.abs(self.y-foe.y)>48 || !map?.lines) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  const close=self.lineId===foe.lineId && gap<135 && foe.y-self.y>5;
  if (gap<(close?45:120) || gap>395 || (self.lineId===foe.lineId && !close)) return null;
  const run=retreatArc(map,self,dir),back=retreatArc(map,self,-dir);
  const deck=map.lines.find(l=>l.lineId===foe.lineId);
  if (!back || back.reach>(close?225:115) || !run?.lines.has(deck) || run.reach<gap+80 ||
      ![...run.lines].every(l=>Math.abs(l.end[2]-l.start[2])<18)) return null;
  const own=protection(self),other=protection(foe);
  if (other<.5 || own<=0) return null;
  // Trade a single dash slash when there is time to recover and
  // enough MP to break the opponent's follow-up after armor expires.
  if (!close && ready(foe) && own>=1.5 && self.hp/self.hpMax>=.38 &&
      (own>=other*.75 || self.mp-foe.mp>=self.manaBreak?.minimumCharge && own>=other*.6) &&
      self.hp/self.hpMax+.13>=foe.hp/foe.hpMax && self.mp>=self.manaBreak?.minimumCharge &&
      !self.buffControls?.attackBlock) return {dir};
  if (other<own+.25 || close && own>=1.5 && own>=other*.6) return null;
  const end=[...back.lines].at(-1);
  const lower=clearDropDeck(map,end,-dir,330,24);
  if (!normalFloor(lower) || Math.abs(lower.end[1]-lower.start[1])>18 ||
      self.y-lower.start[1]<175 || self.y-lower.start[1]>285) return null;
  return {dir:-dir,lower};
}

// On a curved lane, fighters can be several hundred units apart in
// depth even though one continuous run leads underneath the higher deck.
// Move along that run until a normal opener can judge the remaining rise.
function approachBend(self,foe,map) {
  if (!map?.lines || !self.grounded || !(ready(foe) || foe.state==='RSI_JUMP_LANDING' ||
      Math.abs(foe.vx)<260 && ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(foe.state)) ||
      self.hp<self.hpMax*.35 || self.mp<self.manaBreak?.minimumCharge ||
      protection(self)<1 || protection(self)<protection(foe)+.2) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  if (gap<460 || gap>1050 || Math.abs(foe.z-self.z)<75 ||
      foe.y-self.y<190 || foe.y-self.y>640) return null;
  const top=surfaceBelow(map,foe.x,foe.y+30,foe.z,24);
  if (!normalFloor(top) || top.start[1]-self.y<195 || top.start[1]-self.y>280) return null;
  const base=surfaceBelow(map,foe.x,self.y+55,foe.z,24);
  const arc=retreatArc(map,self,dir);
  if (!normalFloor(base) || Math.abs(base.start[1]-self.y)>20 ||
      !arc?.lines.has(base) || arc.reach<gap+130) return null;
  return {dir,arc};
}

// A steep curve can finish directly below the inner end of a side
// platform. Match both depth and horizontal direction before the turn.
function outsideStep(self,foe,map) {
  if (!self.grounded || self.lineId==null || !map?.lines || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || self.skillId!=null || self.downForce || self.invincible ||
      Math.abs(self.vx)>5 || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
      !foe.grounded || !foe.invincible || !foe.state.startsWith('RSI_DAMAGE_DOWN_') ||
      self.hp<=0 || foe.hp<=0 || Math.abs(foe.y-self.y)>45) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if (gap<315 || gap>850 || Math.abs(self.z-foe.z)<160) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || !retreatArc(map,self,-dir)?.lines.has(map.lines.find(l=>l.lineId===foe.lineId)) ||
      retreatArc(map,self,dir)?.reach>45) return null;
  const rim=dir>0?'end':'start',entry=dir>0?'start':'end',a=floor[rim],b=floor[entry];
  const grade=(a[2]-b[2])/(a[0]-b[0]);
  if (Math.abs(grade)<.55 || Math.abs(grade)>2) return null;
  const step=map.lines.find(l=>normalFloor(l) && l[entry][0]===a[0] && l[entry][2]===a[2] &&
    l[entry][1]-a[1]>=215 && l[entry][1]-a[1]<=255 && Math.abs(l[entry][1]-l[rim][1])<6 &&
    (l[rim][0]-a[0])*dir>=190 && Math.abs(l[rim][2]-a[2]-(l[rim][0]-a[0])*grade)<12);
  return step ? {dir,origin:floor.lineId,step} : null;
}

function climb(plan,self,foe,age) {
  const key=direction(plan.dir);
  if (age>11 || self.buffControls?.jumpBlock || self.downForce || self.manaBreak?.active ||
      self.knockdown?.activated || foe.worldStop>0 || !foe.invincible) return null;
  if (age<=3) {
    if (!self.grounded || self.lineId!==plan.origin || !ready(self) || self.canNotJumpTime>0) return null;
    if (age===3) return self.state==='RSI_DASH'?[key,'UP']:null;
    return age===1?[]:[key];
  }
  if (self.grounded || self.lastTouchLineId!==plan.origin ||
      !['RSI_DASH_JUMP','RSI_JUMP_UP'].includes(self.state)) return null;
  // Reverse at takeoff, then carry the jump just inside the upper lip.
  return age<=6 ? [direction(-plan.dir)] : [key];
}

export function createSlopeContest() {
  let plan,still=0;
  function reset(){plan=null;still=0;return null;}
  function keys(self,foe,map,tick,previous,held,wait,cast) {
    if (!['GM','LK'].includes(self.professionId) || !map?.lines || self.worldStop || self.hitStop ||
        self.inputLock || self.manaBreak?.pendingDown || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        held.some(k=>k!=='RIGHT' && k!=='LEFT' && k!=='UP' && k!=='DOWN')) return reset();
    if (!plan && !held.length && !previous.includes(direction(self.facing)) && foe.invincible) {
      const step=outsideStep(self,foe,map);
      if (step) plan={...step,start:tick,foe:foe.id};
    }
    if (!plan) {
      if (unsafeTrade(self) || unsafeTrade(foe)) return reset();
      // Both fighters can still act through a hit here. Use short jabs
      // while there is a funded break and time to finish their recovery.
      if (wait>=4 && self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
          !self.canNotAttackTime && !self.buffControls?.attackBlock && self.hp>=self.hpMax*.4 &&
          self.mp-foe.mp>=self.manaBreak?.minimumCharge && Math.abs(foe.z-self.z)<20 &&
          self.facing!==foe.facing && (foe.x-self.x)*self.facing>0 && Math.abs(foe.x-self.x)<135 &&
          ['RSI_DASH_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ'].includes(foe.state) &&
          protection(self)>=1.5 && protection(self)>=protection(foe)*.6) {
        const slope=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(slope) && foe.y-self.y>5 && !previous.includes('Z')) return ['Z'];
      }
      still=!held.length && self.grounded && (self.state==='RSI_WAIT' || self.state==='ESSI_SWORD_WAIT') &&
        Math.abs(self.vx)<3 && Math.abs(foe.z-self.z)>=75 ? still+1 : 0;
      const route=wait>=5 ? choose(self,foe,map) : still>=6 ? approachBend(self,foe,map) : null;
      if (!route) return null;
      // The defender still has longer armor. At point blank, cover a
      // committed jab with Critical Dive only if a full break remains.
      // A blocked skill slot leaves the downhill exit available.
      if (route.lower && self.professionId==='GM' && self.lineId===foe.lineId &&
          self.facing===-route.dir && self.facing!==foe.facing && self.hp>=self.hpMax*.4 &&
          self.mp>=2*self.manaBreak?.minimumCharge && protection(self)>.7 &&
          !self.buffControls?.attackBlock && !foe.buffControls?.inputBlock) {
        const available=cast?.(28036);
        if (available) return available;
      }
      plan={...route,start:tick,foe:foe.id};
    }
    const {dir,start,lower}=plan,age=tick-start,key=direction(dir);
    if (plan.foe!==foe.id || age>30 || self.skillId!=null || self.hp<=0 || foe.hp<=0) return reset();
    if (plan.step) return climb(plan,self,foe,age) ?? reset();
    if (plan.arc) {
      if (unsafeTrade(self) || unsafeTrade(foe) || !self.grounded || !ready(self) ||
          !plan.arc.lines.has(map.lines.find(l=>l.lineId===self.lineId)) ||
          Math.abs(foe.z-self.z)<42 || (foe.x-self.x)*dir<365 || protection(self)<.55) return reset();
    } else if (lower) {
      if (!self.grounded && ['RSI_JUMP_DOWN','RSI_DASH_JUMP','RSI_JUMP_UP'].includes(self.state)) return [key];
      if (!ready(self) || self.lineId===lower.lineId || (foe.x-self.x)*dir>=0) return reset();
    } else {
      const gap=(foe.x-self.x)*dir;
      if (unsafeTrade(self) || unsafeTrade(foe) || !self.grounded || !ready(self) || !foe.grounded ||
          self.canNotAttackTime>0 || self.buffControls?.attackBlock || gap<25 || gap>440 || age>16) return reset();
      if (self.state==='RSI_DASH' && age>=6 && gap<=300 && !previous.includes('Z')) {
        reset();
        return ['Z'];
      }
    }
    return self.state!=='RSI_DASH' && previous.includes(key)?[]:[key];
  }
  return {keys,reset};
}
