import {retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {STANDUP_INPUT_STATES} from './standup-policy.mjs';

const key=direction=>direction>0?'RIGHT':'LEFT';
// A lone DOWN while dashing only starts braking. By the next press
// the roll may already cover the drop. Use a supported upper arc when
// the opponent rolls in from the far end of a split.
export function bridgeRollJump(self,foe,map,previous,held) {
  if (foe.professionId!=='GM' || !foe.invincible || self.hp<=0 || foe.hp<=0 ||
      !self.grounded || !map?.lines || self.lineId==null || self.hitStop || self.worldStop ||
      self.inputLock || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      self.skillId!=null || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      foe.facing!==self.facing || Math.abs(foe.z-self.z)>30) return null;
  const gap=(self.x-foe.x)*self.facing;
  // Keep climbing while the roll finishes underneath. A second jump
  // here loses horizontal speed on the slope.
  if (!held.length && gap>0 && gap<660 && self.y-foe.y>=275 && self.y-foe.y<580 &&
      ['RSI_DASH_JUMP_LANDING','RSI_DASH','RSI_WALK','RSI_WAIT'].includes(self.state)) {
    const slope=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(slope) && (slope.end[1]-slope.start[1])*self.facing>=130 &&
        room(slope,self.x,self.facing)>80) return [key(self.facing)];
  }
  if (!foe.state.startsWith('ESI_STANDUP_ROLLING_') ||
      !foe.grounded || foe.lineId!==self.lineId ||
      self.state!=='RSI_DASH' ||
      self.vx*self.facing<600 || gap<680 || held.length!==1 || held[0]!=='DOWN' ||
      previous.includes('UP') || self.buffControls?.jumpBlock || self.canNotJumpTime>0) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || room(floor,self.x,self.facing)>290) return null;
  const x=self.x+130*self.facing;
  const ramp=surfaceBelow(map,x,self.y+360,self.z,25);
  if (!normalFloor(ramp) || Math.min(ramp.start[1],ramp.end[1])-self.y<290 ||
      (ramp.end[1]-ramp.start[1])*self.facing<130 || room(ramp,x,self.facing)<400) return null;
  return [key(self.facing),'UP'];
}

// After a launch the next jab must land before the first grounded
// evade. On foot, let the target fall into Z. After a running jump
// at longer range, a dash Z travels too far before its active frames.
export function fallingGmCatch(self,foe,map,previous,weapon) {
  if (foe.professionId!=='GM' || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
      foe.grounded || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
      foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.hitStop>0 || foe.worldStop>0 ||
      (foe.wayOfSword?.state===-2 && foe.manaBreak?.charge>=75) ||
      self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
      self.buffControls?.inputBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      !self.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
      Math.abs(self.z-foe.z)>30 || self.hp<=0 || foe.hp<=0) return null;
  const gap=(foe.x-self.x)*self.facing,height=foe.y-self.y;
  const onFoot=self.state==='RSI_WALK' && self.vx*self.facing>0 && gap>=95 && gap<=170 &&
    height>=120 && height<=225 && foe.vy< -820 && Math.abs(foe.vx)<80 &&
    !(self.canNotAttackTime>0) && !previous.includes('Z');
  const landing=self.state==='RSI_DASH_JUMP_LANDING' && gap>=220 && gap<=270 &&
    height>=180 && height<=245 && foe.vy< -480 && foe.vy> -790 &&
    foe.vx*self.facing>=0 && foe.vx*self.facing<250 && foe.mp<foe.manaBreak?.minimumCharge &&
    (foe.awakening?.orbs>0 || foe.mp>=40);
  if (!onFoot && !landing) return null;
  const deck=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(deck) || Math.abs(deck.end[1]-deck.start[1])>8 ||
      Math.min(foe.x-deck.start[0],deck.end[0]-foe.x)<300) return null;
  if (onFoot) return ['Z'];
  const k=weapon();
  return k && !previous.includes(k)?[k]:null;
}

export function boltWakeupExit(self,opponent,map,elapsed,previous,opponentDown) {
  if (elapsed>=180 || opponent.professionId!=='LK' || self.buffControls?.inputBlock ||
      self.manaBreak?.active || self.manaBreak?.pendingDown) return null;
  const dx=opponent.x-self.x, dz=opponent.z-self.z, height=opponent.y-self.y;
  const distance=Math.abs(dx),direction=Math.sign(dx);
  // Don't run into the knight's get-up attack after Charged Bolt.
  // Retreat before the landing and clear the wake-up reach uphill.
  if (elapsed<110 &&
      opponent.mp>=opponent.manaBreak?.minimumCharge && opponent.awakening?.orbs>0 &&
      self.skillId==null && !self.hitStop && !self.worldStop && !self.inputLock &&
      !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock &&
      self.lastTouchLineId!=null && (self.lastTouchLineId===opponent.lastTouchLineId || !self.grounded) &&
      distance>100 && distance<800 && Math.abs(dz)<230) {
    const away=direction>0?'LEFT':'RIGHT';
    if (elapsed<42 && self.grounded && distance<335 &&
        opponent.state.startsWith('RSI_DAMAGE_AIR_FLY_') && opponent.vy<0 &&
        (self.state==='RSI_WAIT' || self.state==='RSI_WALK') &&
        self.canNotJumpTime<=0 && retreatArc(map,self,-direction)?.reach>=480) return [away,'UP'];
    if (!self.grounded && previous.includes(away) && (self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN') &&
        (opponent.state.startsWith('RSI_DAMAGE_AIR_FLY_') || opponentDown)) return [away];
  }
  if (opponent.invincible &&
      opponent.mp>=2*opponent.manaBreak?.minimumCharge && opponent.awakening?.orbs>0 &&
      self.grounded && self.lineId!=null && self.skillId==null && !self.hitStop &&
      !self.worldStop && !self.inputLock && !self.buffControls?.jumpBlock &&
      distance>355 && distance<775 && Math.abs(dz)<215 && Math.abs(height)<90 &&
      self.canNotJumpTime<=0 && !previous.includes('UP') &&
      (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WALK') &&
      retreatArc(map,self,-direction)?.reach>=420) return ['UP'];
  return null;
}

const level=(line,z)=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<35;
const room=(line,x,dir)=>((dir>0?line.end:line.start)[0]-x)*dir;

// Called only after the normal pressure, roll and counter plans decline
// to move. Pick one supported escape while the defender is still down.
function chooseExit(self,foe,map) {
  const away=Math.sign(self.x-foe.x);
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const other=map.lines.find(l=>l.lineId===foe.lineId);
  if (!away || !level(floor,self.z) || !normalFloor(other)) return null;
  const gap=Math.abs(self.x-foe.x), rise=foe.y-self.y, space=room(floor,self.x,away);
  const same=floor===other, landing=foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING';
  const support=(dir,dy,near,far)=>map.lines.find(l=>level(l,self.z) &&
    Math.abs(l.start[1]-self.y-dy)<25 && room(l,self.x,-dir)>-near && room(l,self.x,dir)>far);
  const dash=(direction,target,short=false)=>target ? {direction,target,floor,short} : null;
  const hop=()=>({floor});
  if (foe.professionId==='LK') {
    // Feint above the lip while a Knight below can still stop the screen.
    if (rise< -140 && rise> -220 && space>420 && room(floor,self.x,-away)<80 &&
        gap>=650 && gap<=860 && !support(away,240,-10,10)) return hop();
    if (gap>600) return null;
    if (same && space<125) {
      if (landing && gap<135) {
        const dir=-away, deck=support(dir,240,520,920);
        if (deck) return dash(dir,deck);
        // With a short first step, keep running across the top. Turning
        // at the near lip can put us right back above the rising Knight.
        const step=support(dir,240,440,680);
        if (!step || foe.mp>=80 || foe.animationTime>.25 ||
            -room(step,self.x,-dir)<320 || step.end[0]-step.start[0]>410 ||
            room(floor,self.x,dir)<room(step,self.x,dir)+360) return null;
        return {...dash(dir,step),cross:true};
      }
      if (gap>150 && space>45 && foe.state==='RSI_DAMAGE_DOWN_FRONT' &&
          !support(away,240,-12,12)) return hop();
    }
    // On the short shelves the next refuge may be one step down.
    if (space<405 && Math.abs(Math.abs(rise)-240)<25 && gap<365) {
      return dash(away,rise<0 ? support(away,240,400,745) : support(away,-240,400,780));
    }
  }
  if (foe.professionId!=='RF' || gap>600) return null;
  if (landing) {
    if (space<155 && Math.abs(rise)<75) return dash(away,support(away,240,145,410));
    if (space>1500 && rise< -230 && rise> -300) return dash(away,floor);
    if (gap<300 && Math.abs(rise-240)<25 && space>265) {
      if (space>850) return hop();
      if (space>330) return dash(away,floor,true);
    }
  }
  if (foe.state==='RSI_DAMAGE_DOWN_FRONT' && Math.abs(rise-240)<25 && gap<400 &&
      self.animationTime>=.23 && space>300 && support(away,240,0,115)) return hop();
  return null;
}

// On diagonal platforms a dash can stay pinned to the opponent at the
// outer stop even at full speed. Use the paid break to take a higher
// shelf. Leave room to reverse on the shelf until the knight can act.
function diagonalExit(self,foe,map) {
  const dir=self.facing;
  if (!self.grounded || self.state!=='RSI_DASH' || self.vx*dir<650 ||
      self.lineId==null || foe.lastTouchLineId!==self.lineId || self.canNotJumpTime>0) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5) return null;
  const lip=dir>0?floor.end:floor.start, back=dir>0?floor.start:floor.end;
  const bound=dir>0?map.bounds?.min:map.bounds?.max;
  if (Math.abs(back[0]-bound?.[0])>1 || Math.hypot(foe.x-back[0],foe.z-back[2])>14 ||
      Math.abs(lip[2]-back[2])<200 || (self.x-lip[0])*dir>0 ||
      Math.hypot(lip[0]-self.x,lip[2]-self.z)>810) return null;
  const top=map.lines.find(l=>{
    const step=dir>0?l.start:l.end;
    return normalFloor(l) && Math.hypot(step[0]-lip[0],step[2]-lip[2])<8 &&
      Math.abs(step[1]-lip[1]-240)<12 && Math.abs(l.start[1]-l.end[1])<5 &&
      l.end[0]-l.start[0]>=245 && (l.end[2]-l.start[2])*(lip[2]-back[2])*dir>0;
  });
  return top?{dir,turn:dir,base:floor.lineId,top}:null;
}

export function createRfCornerExit() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,events) {
    if (foe.professionId!=='LK' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.state.startsWith('RSI_DAMAGE') ||
        foe.state==='RSI_HYPER_MODE' || self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0) return reset();
    if (!plan && events.some(e=>e.actorId===foe.id && e.type==='manaBreakConsumed')) {
      const route=diagonalExit(self,foe,map);
      if (route) plan={...route,map,at:tick};
    }
    if (!plan) return null;
    const {dir,base,top,at}=plan;
    if (plan.map!==map || tick-at>178) return reset();
    if (self.grounded && self.lineId===top.lineId) plan.above=true;
    if (!plan.above) {
      if (tick-at>80 || self.grounded && self.lineId!==base) return reset();
      if (self.grounded && self.state==='RSI_DASH' && self.canNotJumpTime<=0 &&
          !previous.includes('UP')) return [key(dir),'UP'];
      return [key(dir)];
    }
    // Dash momentum can carry the first turn onto the adjoining incline.
    // Keep the return input until the actor is back on the shelf.
    const beyond=dir>0?top.nextLine:top.beforeLine;
    if (!self.grounded || (self.lineId!==top.lineId &&
        (self.lineId!==beyond || room(top,self.x,dir)<-140 || Math.abs(self.y-top.start[1])>75)) ||
        (!foe.invincible && !(foe.forceInvincible>0) && (self.x-foe.x)*dir<=370)) return reset();
    if (room(top,self.x,dir)<50) plan.turn=-dir;
    else if (room(top,self.x,-dir)<75) plan.turn=dir;
    return [key(plan.turn)];
  }
  return {reset,keys};
}

export function createRfRecoveryExit() {
  let plan,used;
  function reset() { plan=null; used=false; }
  function clear() { plan=null; return null; }
  const available=(self,foe,map)=>map?.lines && self.skillId==null && foe.skillId==null &&
    !self.buffControls?.inputBlock && !self.buffControls?.dashBlock && !self.canNotJumpTime &&
    !self.hitStop && !self.worldStop && !self.inputLock && foe.grounded && foe.lineId!=null &&
    foe.invincible && !foe.superArmor && STANDUP_INPUT_STATES.has(foe.state) && Math.abs(foe.z-self.z)<35;
  function start(self,foe,map,tick,previous) {
    if (used || previous.length || !self.grounded || self.lineId==null || self.state!=='RSI_WAIT' ||
        self.animationTime<.165 || !available(self,foe,map)) return null;
    const pick=chooseExit(self,foe,map);
    if (!pick) return null;
    used=true;
    if (!pick.direction) return ['UP'];
    plan={...pick,last:tick,start:tick,other:foe.lineId};
    return [key(pick.direction)];
  }
  function follow(self,foe,map,tick,previous) {
    if (!plan) return null;
    const {floor,target,direction,other,short}=plan, age=tick-plan.start;
    if (age>(plan.cross?55:18) || plan.last+1!==tick || !available(self,foe,map) || foe.lineId!==other ||
        !map.lines.includes(floor) || !map.lines.includes(target)) return clear();
    plan.last=tick;
    const out=key(direction);
    if (age<=3) {
      if (!self.grounded || self.lineId!==floor.lineId) return clear();
      if (age===1) return [];
      if (age===2) return [out];
      if (self.state!=='RSI_DASH' || self.facing!==direction) return clear();
      return [out,'UP'];
    }
    if (plan.cross) {
      if (foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || self.facing!==direction) return clear();
      if (self.grounded) {
        if (self.lineId!==target.lineId || self.state!=='RSI_DASH') return clear();
        plan.crossed=true;
      } else if (self.state!=='RSI_DASH_JUMP' ||
          !plan.crossed && self.vy<0 && self.y<target.start[1]) return clear();
      // Release once clear of the far lip so normal spacing controls the descent.
      return room(target,self.x,direction)<-30 ? clear() : [out];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.grounded) return clear();
    if (short) {
      if (previous.includes('DOWN') && self.downForce) { clear(); return [out,'UP']; }
      return self.y-floor.start[1]>65 && self.vy>0 ? [out,'DOWN'] : [out];
    }
    // Release steering once the rise clears the step. Let the regular
    // controller respond to a roll or a reversal during the descent.
    if (self.vy<=0 || self.y-floor.start[1]>=310) return clear();
    return [out];
  }
  reset();
  return {start,follow,reset};
}
